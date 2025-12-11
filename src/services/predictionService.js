// src/services/predictionService.js
// Service for managing user predictions

import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  query, 
  where, 
  orderBy, 
  limit,
  serverTimestamp,
  Timestamp,
  updateDoc,
  increment,
} from 'firebase/firestore';
import { auth } from '../config/_firebaseConfig';
import { db } from '../config/_firebaseConfig';

const PREDICTIONS_COLLECTION = 'predictions';
const LEADERBOARD_COLLECTION = 'leaderboard';

/**
 * Submit a prediction for a match
 */
export const submitPrediction = async (userId, matchId, homeScore, awayScore, matchInfo = {}) => {
  try {
    if (!userId || !matchId) {
      return { success: false, error: 'User ID and Match ID are required' };
    }

    if (typeof homeScore !== 'number' || typeof awayScore !== 'number') {
      return { success: false, error: 'Scores must be numbers' };
    }

    if (homeScore < 0 || awayScore < 0) {
      return { success: false, error: 'Scores cannot be negative' };
    }

    // Check if prediction already exists for this user and match
    const existingPredictionQuery = query(
      collection(db, PREDICTIONS_COLLECTION),
      where('userId', '==', userId),
      where('matchId', '==', String(matchId))
    );
    
    const existingSnapshot = await getDocs(existingPredictionQuery);
    
    if (!existingSnapshot.empty) {
      // Update existing prediction
      const existingDoc = existingSnapshot.docs[0];
      await updateDoc(doc(db, PREDICTIONS_COLLECTION, existingDoc.id), {
        homeScore,
        awayScore,
        updatedAt: serverTimestamp(),
      });
      return { success: true, id: existingDoc.id, isUpdate: true };
    }

    // Get user info for prediction display
    let userName = null;
    let userAvatar = null;
    try {
      const userDoc = await getDoc(doc(db, 'users', userId));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        userName = userData.username || userData.displayName || auth.currentUser?.displayName || null;
        userAvatar = userData.avatar || auth.currentUser?.photoURL || null;
      } else {
        // Fallback to auth user data
        userName = auth.currentUser?.displayName || null;
        userAvatar = auth.currentUser?.photoURL || null;
      }
    } catch (userError) {
      console.warn('Error fetching user data for prediction:', userError);
      // Use auth fallback
      userName = auth.currentUser?.displayName || null;
      userAvatar = auth.currentUser?.photoURL || null;
    }

    // Create new prediction with user info
    const predictionRef = doc(collection(db, PREDICTIONS_COLLECTION));
    const predictionData = {
      id: predictionRef.id,
      userId,
      userName: userName || 'Anonymous',
      userAvatar: userAvatar || null,
      matchId: String(matchId),
      homeScore,
      awayScore,
      points: 0, // Will be calculated after match ends
      isCorrect: false,
      calculated: false,
      matchInfo: {
        homeTeam: matchInfo.homeTeam || 'Home',
        awayTeam: matchInfo.awayTeam || 'Away',
        leagueName: matchInfo.leagueName || 'Unknown',
        fixtureDate: matchInfo.fixtureDate || null,
      },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(predictionRef, predictionData);
    
    // Check for badges after prediction submission
    try {
      const { checkAndAwardBadges } = require('./predictionBadges');
      await checkAndAwardBadges(userId);
    } catch (badgeError) {
      console.warn('Error checking badges:', badgeError);
      // Non-critical, continue
    }
    
    return { success: true, id: predictionRef.id, isUpdate: false };
  } catch (error) {
    console.error('Error submitting prediction:', error);
    return { success: false, error: error.message || 'Failed to submit prediction' };
  }
};

/**
 * Get user's prediction for a specific match
 */
export const getUserPrediction = async (userId, matchId) => {
  try {
    const predictionQuery = query(
      collection(db, PREDICTIONS_COLLECTION),
      where('userId', '==', userId),
      where('matchId', '==', String(matchId))
    );
    
    const snapshot = await getDocs(predictionQuery);
    
    if (snapshot.empty) {
      return { success: true, prediction: null };
    }

    const predictionDoc = snapshot.docs[0];
    const data = predictionDoc.data();
    
    return {
      success: true,
      prediction: {
        id: predictionDoc.id,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || null,
      },
    };
  } catch (error) {
    console.error('Error getting user prediction:', error);
    return { success: false, prediction: null, error: error.message };
  }
};

/**
 * Get all predictions for a user
 */
export const getUserPredictions = async (userId, limitCount = 50) => {
  try {
    const predictionsQuery = query(
      collection(db, PREDICTIONS_COLLECTION),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );
    
    const snapshot = await getDocs(predictionsQuery);
    const predictions = [];
    
    snapshot.forEach((doc) => {
      const data = doc.data();
      predictions.push({
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || null,
      });
    });
    
    return { success: true, predictions };
  } catch (error) {
    console.error('Error getting user predictions:', error);
    return { success: false, predictions: [], error: error.message };
  }
};

/**
 * Get top predictors (leaderboard)
 */
export const getTopPredictors = async (limitCount = 10) => {
  try {
    // Get more records to filter out invalid entries
    const leaderboardQuery = query(
      collection(db, LEADERBOARD_COLLECTION),
      orderBy('totalPoints', 'desc'),
      limit(limitCount * 3) // Get more to filter
    );
    
    const snapshot = await getDocs(leaderboardQuery);
    const predictors = [];
    
    snapshot.forEach((doc) => {
      const data = doc.data();
      
      // Filter out invalid entries:
      // - Negative points
      // - AI or system users (case insensitive)
      // - Missing userId
      const totalPoints = data.totalPoints || 0;
      const name = (data.name || '').trim();
      const userId = data.userId;
      
      // Skip if negative points
      if (totalPoints < 0) {
        return;
      }
      
      // Skip if missing userId (invalid entry)
      if (!userId || typeof userId !== 'string') {
        return;
      }
      
      // Skip AI/system users (case insensitive check)
      const nameLower = name.toLowerCase();
      if (nameLower.includes('ai') || 
          nameLower.includes('artificial') ||
          nameLower === 'system' ||
          nameLower === 'bot') {
        return;
      }
      
      predictors.push({
        id: doc.id,
        userId: userId,
        name: name || 'Anonymous',
        avatar: data.avatar || 'https://cdn-icons-png.flaticon.com/512/149/149071.png',
        totalPoints: Math.max(0, totalPoints), // Ensure non-negative
        correctPredictions: Math.max(0, data.correctPredictions || 0),
        totalPredictions: Math.max(0, data.totalPredictions || 0),
        rank: predictors.length + 1,
      });
    });
    
    // Sort by points descending (in case orderBy didn't work properly)
    predictors.sort((a, b) => b.totalPoints - a.totalPoints);
    
    // Take only the requested limit
    const filteredPredictors = predictors.slice(0, limitCount);
    
    // Update ranks
    filteredPredictors.forEach((p, index) => {
      p.rank = index + 1;
    });
    
    return { success: true, predictors: filteredPredictors };
  } catch (error) {
    console.error('Error getting top predictors:', error);
    return { success: false, predictors: [], error: error.message };
  }
};

/**
 * Calculate points for a prediction after match ends
 * Points system:
 * - Exact score: 10 points
 * - Correct result (win/draw): 5 points
 * - Correct goal difference: 3 points
 * - Correct total goals: 2 points
 */
export const calculatePredictionPoints = async (predictionId, actualHomeScore, actualAwayScore) => {
  try {
    const predictionRef = doc(db, PREDICTIONS_COLLECTION, predictionId);
    const predictionSnap = await getDoc(predictionRef);
    
    if (!predictionSnap.exists()) {
      return { success: false, error: 'Prediction not found' };
    }
    
    const prediction = predictionSnap.data();
    const { homeScore: predictedHome, awayScore: predictedAway } = prediction;
    
    let points = 0;
    let isCorrect = false;
    
    // Exact score match
    if (predictedHome === actualHomeScore && predictedAway === actualAwayScore) {
      points = 10;
      isCorrect = true;
    } else {
      const predictedResult = predictedHome > predictedAway ? 'home' : 
                              predictedHome < predictedAway ? 'away' : 'draw';
      const actualResult = actualHomeScore > actualAwayScore ? 'home' : 
                          actualHomeScore < actualAwayScore ? 'away' : 'draw';
      
      // Correct result (win/draw)
      if (predictedResult === actualResult) {
        points = 5;
      }
      
      // Correct goal difference
      const predictedDiff = predictedHome - predictedAway;
      const actualDiff = actualHomeScore - actualAwayScore;
      if (predictedDiff === actualDiff) {
        points = Math.max(points, 3);
      }
      
      // Correct total goals
      const predictedTotal = predictedHome + predictedAway;
      const actualTotal = actualHomeScore + actualAwayScore;
      if (predictedTotal === actualTotal) {
        points = Math.max(points, 2);
      }
    }
    
    // Update prediction
    await updateDoc(predictionRef, {
      points,
      isCorrect,
      calculated: true,
      actualHomeScore,
      actualAwayScore,
      calculatedAt: serverTimestamp(),
    });
    
    // Update leaderboard
    await updateLeaderboard(prediction.userId, points, isCorrect);
    
    return { success: true, points, isCorrect };
  } catch (error) {
    console.error('Error calculating prediction points:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Update leaderboard for a user
 */
const updateLeaderboard = async (userId, points, isCorrect) => {
  try {
    const leaderboardRef = doc(db, LEADERBOARD_COLLECTION, userId);
    const leaderboardSnap = await getDoc(leaderboardRef);
    
    // Ensure points are non-negative
    const validPoints = Math.max(0, points);
    
    const updateData = {
      totalPoints: increment(validPoints),
      totalPredictions: increment(1),
    };
    
    if (isCorrect) {
      updateData.correctPredictions = increment(1);
    }
    
    // Update user name and avatar if they exist in user document (in case user changed them)
    try {
      const userRef = doc(db, 'users', userId);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const userData = userSnap.data();
        let userName = userData.username || userData.displayName || auth.currentUser?.displayName || null;
        const userAvatar = userData.avatar || auth.currentUser?.photoURL || null;
        
        // Filter out invalid names
        if (userName) {
          const nameLower = userName.toLowerCase();
          if (!nameLower.includes('ai') && !nameLower.includes('artificial') && 
              nameLower !== 'system' && nameLower !== 'bot') {
            updateData.name = userName;
          }
        }
        if (userAvatar) {
          updateData.avatar = userAvatar;
        }
      }
    } catch (userUpdateError) {
      console.warn('Error updating user info in leaderboard:', userUpdateError);
      // Non-critical, continue
    }
    
    if (!leaderboardSnap.exists()) {
      // Get user info for first-time leaderboard entry
      const userRef = doc(db, 'users', userId);
      const userSnap = await getDoc(userRef);
      const userData = userSnap.exists() ? userSnap.data() : {};
      
      // Filter out invalid names (no AI, no negative values)
      let userName = userData.username || userData.displayName || auth.currentUser?.displayName || 'Anonymous';
      const nameLower = (userName || '').toLowerCase();
      if (nameLower.includes('ai') || nameLower.includes('artificial') || 
          nameLower === 'system' || nameLower === 'bot') {
        userName = 'Anonymous';
      }
      
      await setDoc(leaderboardRef, {
        userId,
        name: userName,
        avatar: userData.avatar || auth.currentUser?.photoURL || 'https://cdn-icons-png.flaticon.com/512/149/149071.png',
        totalPoints: Math.max(0, points), // Ensure non-negative
        correctPredictions: isCorrect ? 1 : 0,
        totalPredictions: 1,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(leaderboardRef, {
        ...updateData,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    console.error('Error updating leaderboard:', error);
  }
};

/**
 * Get predictions for a specific match (all users)
 */
export const getMatchPredictions = async (matchId, limitCount = 20) => {
  try {
    const predictionsQuery = query(
      collection(db, PREDICTIONS_COLLECTION),
      where('matchId', '==', String(matchId)),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );
    
    const snapshot = await getDocs(predictionsQuery);
    const predictions = [];
    
    snapshot.forEach((doc) => {
      const data = doc.data();
      predictions.push({
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date(),
      });
    });
    
    return { success: true, predictions };
  } catch (error) {
    console.error('Error getting match predictions:', error);
    return { success: false, predictions: [], error: error.message };
  }
};

