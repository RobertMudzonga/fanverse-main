# Firebase Functions Usage Guide

## Function URLs

All functions are deployed and accessible at:
- **apiProxy**: https://us-central1-fanverse-27944.cloudfunctions.net/apiProxy
- **updateLiveScores**: https://us-central1-fanverse-27944.cloudfunctions.net/updateLiveScores
- **cleanupCache**: https://us-central1-fanverse-27944.cloudfunctions.net/cleanupCache

## How to Use apiProxy

The `apiProxy` function caches API responses to reduce API calls. Here's how to use it:

### Example: Fetch Live Matches

```javascript
const response = await fetch('https://us-central1-fanverse-27944.cloudfunctions.net/apiProxy', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    endpoint: 'https://api-football-v1.p.rapidapi.com/v3/fixtures',
    params: {
      live: 'all'
    },
    cacheType: 'LIVE_MATCHES' // Cache for 1 minute
  })
});

const { data, cached } = await response.json();
// data: The API response
// cached: true if from cache, false if fresh
```

### Example: Fetch Upcoming Matches

```javascript
const response = await fetch('https://us-central1-fanverse-27944.cloudfunctions.net/apiProxy', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    endpoint: 'https://api-football-v1.p.rapidapi.com/v3/fixtures',
    params: {
      date: '2025-11-28',
      status: 'NS'
    },
    cacheType: 'UPCOMING_MATCHES' // Cache for 5 minutes
  })
});

const { data, cached } = await response.json();
```

### Cache Types Available:
- `LIVE_MATCHES` - 1 minute cache
- `UPCOMING_MATCHES` - 5 minutes cache
- `FIXTURES` - 5 minutes cache
- `LEAGUES` - 30 minutes cache
- `TEAMS` - 30 minutes cache
- `STATISTICS` - 10 minutes cache

## How to Use updateLiveScores

This function fetches live matches and updates Firestore. Clients can listen to Firestore for real-time updates.

### Manual Trigger:
```bash
curl https://us-central1-fanverse-27944.cloudfunctions.net/updateLiveScores
```

### In Your App:
Listen to Firestore `liveScores` collection for real-time updates:
```javascript
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from './config/_firebaseConfig';

// Listen to live scores
const liveScoresRef = collection(db, 'liveScores');
onSnapshot(liveScoresRef, (snapshot) => {
  snapshot.docChanges().forEach((change) => {
    if (change.type === 'modified' || change.type === 'added') {
      const match = change.doc.data();
      // Update your UI with the latest match data
      console.log('Live score updated:', match);
    }
  });
});
```

## How to Use cleanupCache

This function removes cache entries older than 24 hours.

### Manual Trigger:
```bash
curl https://us-central1-fanverse-27944.cloudfunctions.net/cleanupCache
```

### Response:
```json
{
  "success": true,
  "cleaned": 150,
  "timestamp": "2025-11-28T10:30:00.000Z"
}
```

## Setting Up Cloud Scheduler

### For updateLiveScores (Every Minute):

1. Go to: https://console.cloud.google.com/cloudscheduler?project=fanverse-27944
2. Click "Create Job"
3. Configure:
   - **Name**: `update-live-scores`
   - **Region**: `us-central1`
   - **Frequency**: `* * * * *` (cron: every minute)
   - **Target**: HTTP
   - **URL**: `https://us-central1-fanverse-27944.cloudfunctions.net/updateLiveScores`
   - **HTTP method**: GET
   - **Auth header**: Add OIDC token (for security)

### For cleanupCache (Daily):

1. Go to: https://console.cloud.google.com/cloudscheduler?project=fanverse-27944
2. Click "Create Job"
3. Configure:
   - **Name**: `cleanup-cache-daily`
   - **Region**: `us-central1`
   - **Frequency**: `0 2 * * *` (cron: daily at 2 AM)
   - **Target**: HTTP
   - **URL**: `https://us-central1-fanverse-27944.cloudfunctions.net/cleanupCache`
   - **HTTP method**: GET
   - **Auth header**: Add OIDC token (for security)

## Security Note

For production, you should:
1. Add authentication to function calls
2. Use OIDC tokens in Cloud Scheduler
3. Restrict function access to authorized users only

## Monitoring

View function logs:
```bash
firebase functions:log
```

Or in the console:
https://console.firebase.google.com/project/fanverse-27944/functions/logs

## Troubleshooting

### Function returns 500 error:
- Check that API key is configured: `firebase functions:config:get`
- Check function logs: `firebase functions:log`

### Function times out:
- Increase timeout in function configuration
- Check API response times

### Cache not working:
- Check Firestore `apiCache` collection
- Verify cache keys are being generated correctly
- Check cache TTL values

