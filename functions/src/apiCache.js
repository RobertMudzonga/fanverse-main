// Firebase Functions for API Response Caching
// This reduces API calls by caching responses in Firestore

const admin = require('firebase-admin');
const axios = require('axios');
const functions = require('firebase-functions');

const CACHE_COLLECTION = 'apiCache';
const CACHE_DURATION = {
  LIVE_MATCHES: 60 * 1000, // 1 minute for live matches
  UPCOMING_MATCHES: 5 * 60 * 1000, // 5 minutes for upcoming matches
  FIXTURES: 5 * 60 * 1000, // 5 minutes for fixtures
  LEAGUES: 30 * 60 * 1000, // 30 minutes for leagues
  TEAMS: 30 * 60 * 1000, // 30 minutes for teams
  STATISTICS: 10 * 60 * 1000, // 10 minutes for statistics
};

/**
 * Get cached data if still valid
 */
async function getCachedData(cacheKey) {
  try {
    const cacheDoc = await admin.firestore()
      .collection(CACHE_COLLECTION)
      .doc(cacheKey)
      .get();

    if (!cacheDoc.exists) {
      return null;
    }

    const cacheData = cacheDoc.data();
    const now = Date.now();
    const cacheAge = now - cacheData.timestamp;

    // Check if cache is still valid
    if (cacheAge < cacheData.ttl) {
      return cacheData.data;
    }

    // Cache expired, delete it
    await cacheDoc.ref.delete();
    return null;
  } catch (error) {
    console.error('Error getting cache:', error);
    return null;
  }
}

/**
 * Set cache data
 */
async function setCacheData(cacheKey, data, ttl) {
  try {
    await admin.firestore()
      .collection(CACHE_COLLECTION)
      .doc(cacheKey)
      .set({
        data,
        timestamp: Date.now(),
        ttl,
      });
  } catch (error) {
    console.error('Error setting cache:', error);
  }
}

/**
 * Generate cache key from parameters
 */
function generateCacheKey(prefix, params) {
  const sortedParams = Object.keys(params)
    .sort()
    .map(key => `${key}:${params[key]}`)
    .join('|');
  return `${prefix}_${sortedParams}`;
}

/**
 * HTTP Cloud Function to proxy and cache API requests
 */
exports.apiProxy = async (req, res) => {
  // Enable CORS
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).send('');
    return;
  }

  try {
    const { endpoint, params = {}, cacheType = 'FIXTURES' } = req.body;

    if (!endpoint) {
      res.status(400).json({ error: 'Endpoint is required' });
      return;
    }

    // Generate cache key
    const cacheKey = generateCacheKey(endpoint, params);

    // Try to get from cache first
    const cachedData = await getCachedData(cacheKey);
    if (cachedData) {
      res.json({ data: cachedData, cached: true });
      return;
    }

    // Cache miss - fetch from API
    // Try to get API key from environment or secrets
    let apiKey = process.env.API_FOOTBALL_KEY || process.env.SPORTS_API_KEY;
    
    // If not in env, try to get from Firebase Functions config (for backward compatibility)
    try {
      if (!apiKey && functions.config && functions.config().api_football) {
        apiKey = functions.config().api_football.key;
      }
    } catch (_e) {
      // Config might not be available
    }
    
    if (!apiKey) {
      res.status(500).json({ error: 'API key not configured. Please set API_FOOTBALL_KEY or SPORTS_API_KEY environment variable.' });
      return;
    }

    const response = await axios.get(endpoint, {
      params: {
        ...params,
        APIkey: apiKey,
      },
      timeout: 10000,
    });

    const data = response.data;

    // Cache the response
    const ttl = CACHE_DURATION[cacheType] || CACHE_DURATION.FIXTURES;
    await setCacheData(cacheKey, data, ttl);

    res.json({ data, cached: false });
  } catch (error) {
    console.error('API proxy error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch data',
      message: error.message 
    });
  }
};

/**
 * Scheduled function to update live match scores
 * Can be called by Cloud Scheduler or HTTP request
 */
exports.updateLiveScores = async () => {
  try {
    // Try to get API key from environment or secrets
    let apiKey = process.env.API_FOOTBALL_KEY || process.env.SPORTS_API_KEY;
    
    // If not in env, try to get from Firebase Functions config (for backward compatibility)
    try {
      if (!apiKey && functions.config && functions.config().api_football) {
        apiKey = functions.config().api_football.key;
      }
    } catch (_e) {
      // Config might not be available
    }
    
    if (!apiKey) {
      console.error('API key not configured. Please set API_FOOTBALL_KEY or SPORTS_API_KEY environment variable.');
      return;
    }

    // Fetch live matches
    const response = await axios.get('https://api-football-v1.p.rapidapi.com/v3/fixtures', {
      params: {
        live: 'all',
      },
      headers: {
        'X-RapidAPI-Key': apiKey,
        'X-RapidAPI-Host': 'api-football-v1.p.rapidapi.com',
      },
      timeout: 10000,
    });

    const liveMatches = response.data.response || [];

    // Update Firestore with live scores
    const batch = admin.firestore().batch();
    const liveScoresRef = admin.firestore().collection('liveScores');

    for (const match of liveMatches) {
      const matchId = match.fixture?.id?.toString();
      if (matchId) {
        const matchRef = liveScoresRef.doc(matchId);
        batch.set(matchRef, {
          ...match,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        }, { merge: true });
      }
    }

    await batch.commit();
    console.log(`Updated ${liveMatches.length} live matches`);
  } catch (error) {
    console.error('Error updating live scores:', error);
  }
};

