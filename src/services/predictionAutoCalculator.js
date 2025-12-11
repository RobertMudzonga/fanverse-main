/**
 * Auto-Calculate Prediction Points Service
 * Automatically calculates points when matches end
 * Should be triggered by Cloud Function or match status change
 */

import { collection, query, where, getDocs, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/_firebaseConfig';
import { calculateAllMatchPredictions } from './predictionEnhancements';

/**
 * Monitor match status and auto-calculate predictions when match ends
 * This should be called periodically or triggered by match status updates
 */
export const checkAndCalculateFinishedMatches = async () => {
  try {
    // Get all predictions for matches that might have finished
    // This is a simplified version - in production, use Cloud Functions
    const predictionsQuery = query(
      collection(db, 'predictions'),
      where('calculated', '==', false)
    );

    const snapshot = await getDocs(predictionsQuery);
    const matchIds = new Set();
    
    snapshot.forEach((doc) => {
      const data = doc.data();
      if (data.matchId) {
        matchIds.add(data.matchId);
      }
    });

    // For each match, check if it's finished and calculate points
    // In production, this would be done by Cloud Functions triggered by match status changes
    console.log(`Found ${matchIds.size} matches with pending predictions`);
    
    return {
      success: true,
      matchesToCheck: Array.from(matchIds),
    };
  } catch (error) {
    console.error('Error checking finished matches:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Calculate points for a specific match
 * Call this when a match status changes to FT, AET, or PEN
 */
export const calculateMatchPredictions = async (matchId, actualHomeScore, actualAwayScore) => {
  try {
    const result = await calculateAllMatchPredictions(matchId, actualHomeScore, actualAwayScore);
    return result;
  } catch (error) {
    console.error('Error calculating match predictions:', error);
    return { success: false, error: error.message };
  }
};

