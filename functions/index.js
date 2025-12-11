// Firebase Functions Entry Point
const functions = require('firebase-functions');
const admin = require('firebase-admin');

admin.initializeApp();

// Import API cache functions
const apiCache = require('./src/apiCache');

// HTTP Cloud Function for API proxy with caching
exports.apiProxy = functions.https.onRequest(apiCache.apiProxy);

// Scheduled function to update live scores every minute
// Using HTTP function that can be called by Cloud Scheduler or external cron
exports.updateLiveScores = functions.https.onRequest(async (req, res) => {
  // Allow CORS
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).send('');
    return;
  }

  try {
    await apiCache.updateLiveScores();
    res.json({ success: true, message: 'Live scores updated', timestamp: new Date().toISOString() });
  } catch (error) {
    console.error('Error updating live scores:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Cleanup old cache entries (runs daily)
// Using HTTP function that can be called by Cloud Scheduler or external cron
exports.cleanupCache = functions.https.onRequest(async (req, res) => {
  // Allow CORS
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).send('');
    return;
  }

  try {
    const cacheRef = admin.firestore().collection('apiCache');
    const now = Date.now();
    const oneDayAgo = now - (24 * 60 * 60 * 1000);

    const snapshot = await cacheRef
      .where('timestamp', '<', oneDayAgo)
      .get();

    const batch = admin.firestore().batch();
    snapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
    });

    await batch.commit();
    console.log(`Cleaned up ${snapshot.docs.length} old cache entries`);
    res.json({ success: true, cleaned: snapshot.docs.length, timestamp: new Date().toISOString() });
  } catch (error) {
    console.error('Error cleaning up cache:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});