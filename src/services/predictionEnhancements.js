/**
 * Enhanced Prediction Service
 * Implements API-Football Predictions API and additional features
 * Reference: https://www.api-football.com/documentation-v3#tag/Predictions
 */

import { collection, query, where, getDocs, orderBy, limit, doc, updateDoc, serverTimestamp, increment, writeBatch } from 'firebase/firestore';
import { db } from '../config/_firebaseConfig';
import { getPredictions } from './apiFootball';

/**
 * Enhanced prediction data from API-Football
 * Includes winner, goals, advice, percent, and comparison
 */
export const getEnhancedPredictions = async (fixtureId) => {
  try {
    const predictions = await getPredictions(fixtureId);
    if (!predictions || predictions.length === 0) {
      return null;
    }

    const prediction = predictions[0];
    const pred = prediction.predictions || {};
    
    return {
      // Winner prediction
      winner: {
        id: pred.winner?.id || null,
        name: pred.winner?.name || 'Draw',
        comment: pred.winner?.comment || null,
      },
      
      // Score prediction - ensure no negative values
      goals: {
        home: Math.max(0, pred.goals?.home ?? 0),
        away: Math.max(0, pred.goals?.away ?? 0),
      },
      
      // Match prediction details
      matchWinner: pred.match_winner || null,
      underOver: pred.under_over || null,
      bothTeamsScore: pred.both_teams_score || {
        home: null,
        away: null,
      },
      
      // Percentages
      percent: {
        home: pred.percent?.home || null,
        draw: pred.percent?.draw || null,
        away: pred.percent?.away || null,
      },
      
      // Advice
      advice: pred.advice || null,
      
      // Comparison
      comparison: pred.comparison || null,
      
      // Teams
      teams: prediction.teams || {},
      
      // League
      league: prediction.league || {},
      
      // Fixture
      fixture: prediction.fixture || {},
    };
  } catch (error) {
    console.error('Error fetching enhanced predictions:', error);
    return null;
  }
};

/**
 * Get community predictions for a match
 * Shows what other users predicted
 */
export const getCommunityPredictions = async (matchId, limitCount = 20) => {
  try {
    // Try query with index first
    let snapshot;
    try {
      const predictionsQuery = query(
        collection(db, 'predictions'),
        where('matchId', '==', matchId),
        orderBy('createdAt', 'desc'),
        limit(limitCount)
      );
      snapshot = await getDocs(predictionsQuery);
    } catch (indexError) {
      // If index is missing, use a simpler query and sort client-side
      if (indexError.code === 'failed-precondition' || indexError.message?.includes('index')) {
        console.warn('Index not available, using fallback query:', indexError.message);
        const fallbackQuery = query(
          collection(db, 'predictions'),
          where('matchId', '==', matchId),
          limit(limitCount * 3) // Get more to sort client-side
        );
        snapshot = await getDocs(fallbackQuery);
      } else {
        throw indexError;
      }
    }

    const predictions = [];

    snapshot.forEach((doc) => {
      const data = doc.data();
      predictions.push({
        id: doc.id,
        userId: data.userId,
        userName: data.userName || 'Anonymous',
        userAvatar: data.userAvatar || null,
        homeScore: data.homeScore,
        awayScore: data.awayScore,
        createdAt: data.createdAt?.toDate() || new Date(),
        points: data.points || null,
        isCorrect: data.isCorrect || null,
      });
    });

    // Always sort by createdAt descending (most recent first)
    predictions.sort((a, b) => {
      const timeA = a.createdAt?.getTime() || 0;
      const timeB = b.createdAt?.getTime() || 0;
      return timeB - timeA; // Descending order (newest first)
    });

    // Take only the requested limit
    const limitedPredictions = predictions.slice(0, limitCount);

    // Group by score prediction
    const scoreGroups = {};
    limitedPredictions.forEach(pred => {
      const key = `${pred.homeScore}-${pred.awayScore}`;
      if (!scoreGroups[key]) {
        scoreGroups[key] = {
          score: `${pred.homeScore}-${pred.awayScore}`,
          count: 0,
          predictions: [],
        };
      }
      scoreGroups[key].count++;
      scoreGroups[key].predictions.push(pred);
    });

    return {
      success: true,
      predictions: limitedPredictions,
      scoreGroups: Object.values(scoreGroups).sort((a, b) => b.count - a.count),
      total: limitedPredictions.length,
    };
  } catch (error) {
    console.error('Error getting community predictions:', error);
    // Return empty result instead of throwing
    return { success: false, predictions: [], scoreGroups: [], total: 0, error: error.message };
  }
};

/**
 * Get user prediction statistics
 */
export const getUserPredictionStats = async (userId) => {
  try {
    const predictionsQuery = query(
      collection(db, 'predictions'),
      where('userId', '==', userId)
    );

    const snapshot = await getDocs(predictionsQuery);
    let total = 0;
    let correct = 0;
    let totalPoints = 0;
    let exactScore = 0;
    let correctResult = 0;
    const byLeague = {};
    const recent = [];

    snapshot.forEach((doc) => {
      const data = doc.data();
      total++;
      
      if (data.isCorrect !== null) {
        if (data.isCorrect) {
          correct++;
          if (data.points === 3) exactScore++;
          if (data.points >= 1) correctResult++;
        }
        if (data.points) totalPoints += data.points;
      }

      // Group by league
      const league = data.leagueName || 'Unknown';
      if (!byLeague[league]) {
        byLeague[league] = { total: 0, correct: 0, points: 0 };
      }
      byLeague[league].total++;
      if (data.isCorrect) byLeague[league].correct++;
      if (data.points) byLeague[league].points += data.points;

      // Recent predictions
      if (recent.length < 10) {
        recent.push({
          id: doc.id,
          match: `${data.homeTeam} vs ${data.awayTeam}`,
          prediction: `${data.homeScore}-${data.awayScore}`,
          points: data.points || null,
          isCorrect: data.isCorrect,
          createdAt: data.createdAt?.toDate() || new Date(),
        });
      }
    });

    const accuracy = total > 0 ? (correct / total) * 100 : 0;

    return {
      success: true,
      stats: {
        total,
        correct,
        accuracy: Math.round(accuracy * 10) / 10,
        totalPoints,
        exactScore,
        correctResult,
        byLeague: Object.entries(byLeague).map(([name, data]) => ({
          name,
          ...data,
          accuracy: data.total > 0 ? Math.round((data.correct / data.total) * 100 * 10) / 10 : 0,
        })),
        recent: recent.sort((a, b) => b.createdAt - a.createdAt),
      },
    };
  } catch (error) {
    console.error('Error getting user prediction stats:', error);
    return { success: false, stats: null };
  }
};

/**
 * Auto-calculate prediction points when match ends
 * Should be called by Cloud Function or after match status changes to FT
 */
export const calculateAllMatchPredictions = async (matchId, actualHomeScore, actualAwayScore) => {
  try {
    const predictionsQuery = query(
      collection(db, 'predictions'),
      where('matchId', '==', matchId)
    );

    const snapshot = await getDocs(predictionsQuery);
    const updates = [];

    snapshot.forEach((doc) => {
      const data = doc.data();
      const { homeScore: predictedHome, awayScore: predictedAway } = data;

      // Calculate points
      let points = 0;
      let isCorrect = false;

      // Exact score match = 3 points
      if (predictedHome === actualHomeScore && predictedAway === actualAwayScore) {
        points = 3;
        isCorrect = true;
      }
      // Correct result (win/draw) = 1 point
      else {
        const predictedResult = predictedHome > predictedAway ? 'home' : 
                               predictedAway > predictedHome ? 'away' : 'draw';
        const actualResult = actualHomeScore > actualAwayScore ? 'home' :
                            actualAwayScore > actualHomeScore ? 'away' : 'draw';
        
        if (predictedResult === actualResult) {
          points = 1;
          isCorrect = true;
        }
      }

      // Update prediction
      updates.push({
        ref: doc.ref,
        data: {
          points,
          isCorrect,
          actualHomeScore,
          actualAwayScore,
          calculatedAt: serverTimestamp(),
        },
      });
    });

    // Batch update all predictions
    const updateBatch = writeBatch(db);

    updates.forEach(({ ref, data }) => {
      updateBatch.update(ref, data);
    });

    await updateBatch.commit();

    // Update leaderboard for all affected users
    const userIds = [...new Set(snapshot.docs.map(doc => doc.data().userId))];
    for (const userId of userIds) {
      await updateUserLeaderboard(userId);
    }

    return {
      success: true,
      updated: updates.length,
    };
  } catch (error) {
    console.error('Error calculating match predictions:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Update user leaderboard entry
 */
const updateUserLeaderboard = async (userId) => {
  try {
    const predictionsQuery = query(
      collection(db, 'predictions'),
      where('userId', '==', userId)
    );

    const snapshot = await getDocs(predictionsQuery);
    let totalPoints = 0;
    let correctPredictions = 0;
    let totalPredictions = 0;

    snapshot.forEach((doc) => {
      const data = doc.data();
      totalPredictions++;
      if (data.points) totalPoints += data.points;
      if (data.isCorrect) correctPredictions++;
    });

    const leaderboardRef = doc(db, 'leaderboard', userId);
    await updateDoc(leaderboardRef, {
      totalPoints,
      correctPredictions,
      totalPredictions,
      accuracy: totalPredictions > 0 ? Math.round((correctPredictions / totalPredictions) * 100 * 10) / 10 : 0,
      lastUpdated: serverTimestamp(),
    }, { merge: true });

    return { success: true };
  } catch (error) {
    console.error('Error updating leaderboard:', error);
    return { success: false };
  }
};

/**
 * Get prediction trends for a match
 * Shows most popular predictions
 */
export const getPredictionTrends = async (matchId) => {
  try {
    const result = await getCommunityPredictions(matchId, 100);
    if (!result.success) {
      return { trends: [], mostPopular: null };
    }

    const { scoreGroups } = result;
    const mostPopular = scoreGroups.length > 0 ? scoreGroups[0] : null;

    return {
      trends: scoreGroups.slice(0, 5), // Top 5 predictions
      mostPopular,
      totalPredictions: result.total,
    };
  } catch (error) {
    console.error('Error getting prediction trends:', error);
    return { trends: [], mostPopular: null, totalPredictions: 0 };
  }
};

