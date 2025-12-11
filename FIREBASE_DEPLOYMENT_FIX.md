# Firebase Functions Deployment - Permission Fix

## Issue
You're missing the `cloudfunctions.functions.setIamPolicy` permission needed to deploy functions.

## Solution

### Option 1: Grant Yourself Permissions (If you're the project owner)

1. Go to Google Cloud Console IAM:
   https://console.cloud.google.com/iam-admin/iam?project=fanverse-27944

2. Find your email: **eddymnemo45@gmail.com**

3. Click "Edit" (pencil icon) next to your email

4. Add the role: **Cloud Functions Admin**

5. Click "Save"

6. Wait 1-2 minutes for permissions to propagate

7. Try deploying again:
   ```bash
   cd functions
   firebase deploy --only functions
   ```

### Option 2: Ask Project Owner

If you're not the project owner, ask them to:
1. Go to: https://console.cloud.google.com/iam-admin/iam?project=fanverse-27944
2. Add your email (eddymnemo45@gmail.com) as a member
3. Assign the role: **Cloud Functions Admin**

## Alternative: Deploy Without Scheduled Functions

If you can't get permissions immediately, you can deploy just the API proxy function:

```bash
firebase deploy --only functions:apiProxy
```

The scheduled functions (`updateLiveScores` and `cleanupCache`) can be set up later using:
- Google Cloud Scheduler (to call the HTTP endpoints)
- External cron services
- Or manually trigger them via HTTP requests

## After Getting Permissions

Once you have the Cloud Functions Admin role:

1. Deploy all functions:
   ```bash
   cd functions
   firebase deploy --only functions
   ```

2. Set up Cloud Scheduler for scheduled functions:
   - Go to: https://console.cloud.google.com/cloudscheduler?project=fanverse-27944
   - Create a job to call `updateLiveScores` every minute
   - Create a job to call `cleanupCache` daily

3. Set environment variables (API key):
   ```bash
   firebase functions:secrets:set API_FOOTBALL_KEY
   # Enter your API key when prompted
   ```

## Current Function Status

✅ **apiProxy** - HTTP function for API caching (ready to deploy)
✅ **updateLiveScores** - HTTP function for updating live scores (can be scheduled externally)
✅ **cleanupCache** - HTTP function for cache cleanup (can be scheduled externally)

All functions are now HTTP-based, which means:
- They can be called directly via HTTP
- They can be scheduled using Google Cloud Scheduler
- They're easier to test and debug

