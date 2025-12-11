/**
 * Prediction Badges and Achievements System
 * Awards badges based on prediction performance
 */

import { doc, updateDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { db } from '../config/_firebaseConfig';

/**
 * Badge definitions
 */
export const PREDICTION_BADGES = {
  FIRST_PREDICTION: {
    id: 'first_prediction',
    name: 'First Prediction',
    description: 'Made your first prediction',
    icon: '🎯',
    condition: (stats) => stats.totalPredictions >= 1,
  },
  PERFECT_START: {
    id: 'perfect_start',
    name: 'Perfect Start',
    description: 'Got your first 3 predictions correct',
    icon: '⭐',
    condition: (stats) => stats.correctPredictions >= 3 && stats.accuracy === 100,
  },
  EXACT_SCORER: {
    id: 'exact_scorer',
    name: 'Exact Scorer',
    description: 'Predicted exact score 5 times',
    icon: '🎯',
    condition: (stats) => stats.exactScore >= 5,
  },
  PREDICTION_MASTER: {
    id: 'prediction_master',
    name: 'Prediction Master',
    description: '100+ correct predictions',
    icon: '👑',
    condition: (stats) => stats.correctPredictions >= 100,
  },
  LEAGUE_EXPERT: {
    id: 'league_expert',
    name: 'League Expert',
    description: '80%+ accuracy in a specific league',
    icon: '🏆',
    condition: (stats) => {
      return stats.byLeague?.some(league => league.accuracy >= 80 && league.total >= 10);
    },
  },
  POINTS_CHAMPION: {
    id: 'points_champion',
    name: 'Points Champion',
    description: 'Earned 500+ points',
    icon: '💎',
    condition: (stats) => stats.totalPoints >= 500,
  },
  CONSISTENCY_KING: {
    id: 'consistency_king',
    name: 'Consistency King',
    description: '70%+ accuracy with 50+ predictions',
    icon: '📈',
    condition: (stats) => stats.accuracy >= 70 && stats.totalPredictions >= 50,
  },
};

/**
 * Check and award badges for a user
 */
export const checkAndAwardBadges = async (userId) => {
  try {
    const { getUserPredictionStats } = require('./predictionEnhancements');
    const statsResult = await getUserPredictionStats(userId);
    
    if (!statsResult.success || !statsResult.stats) {
      return { badges: [] };
    }

    const stats = statsResult.stats;
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);
    const userData = userSnap.exists() ? userSnap.data() : {};
    const existingBadges = userData.badges || [];
    const newBadges = [];

    // Check each badge condition
    Object.values(PREDICTION_BADGES).forEach(badge => {
      const hasBadge = existingBadges.includes(badge.id);
      if (!hasBadge && badge.condition(stats)) {
        newBadges.push(badge);
      }
    });

    // Update user badges if new ones earned
    if (newBadges.length > 0) {
      const updatedBadges = [...existingBadges, ...newBadges.map(b => b.id)];
      await updateDoc(userRef, {
        badges: updatedBadges,
        badgesUpdatedAt: serverTimestamp(),
      });
    }

    return {
      success: true,
      newBadges,
      allBadges: existingBadges.concat(newBadges.map(b => b.id)),
    };
  } catch (error) {
    console.error('Error checking badges:', error);
    return { success: false, badges: [] };
  }
};

/**
 * Get user badges
 */
export const getUserBadges = async (userId) => {
  try {
    const userRef = doc(db, 'users', userId);
    const userSnap = await getDoc(userRef);
    
    if (!userSnap.exists()) {
      return { badges: [] };
    }

    const userData = userSnap.data();
    const badgeIds = userData.badges || [];
    
    const badges = badgeIds.map(id => {
      return Object.values(PREDICTION_BADGES).find(badge => badge.id === id);
    }).filter(Boolean);

    return {
      success: true,
      badges,
    };
  } catch (error) {
    console.error('Error getting user badges:', error);
    return { success: false, badges: [] };
  }
};

