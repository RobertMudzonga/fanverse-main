# Firebase Setup Instructions

## Step 1: Login to Firebase

Run this command in your terminal:
```bash
cd /home/eddynibbsoft/Documents/Fanverse/fanverse
firebase login
```

When prompted, login with: **eddymnemo45@gmail.com**

## Step 2: Verify Project Access

After logging in, check if the project appears:
```bash
firebase projects:list
```

You should see `fanverse-27944` in the list.

## Step 3: Set Active Project

If the project appears, set it as active:
```bash
firebase use fanverse-27944
```

## Step 4: Deploy Functions

Once the project is set, deploy the functions:
```bash
cd functions
firebase deploy --only functions
```

## If Project Doesn't Appear

If `fanverse-27944` doesn't appear in your projects list, you have two options:

### Option A: Create a New Project
```bash
firebase projects:create fanverse-27944
```

### Option B: Request Access
If the project belongs to someone else, you need to:
1. Ask the project owner to add `eddymnemo45@gmail.com` as a collaborator
2. Or use the Firebase Console to invite yourself

## Setting Environment Variables

After deployment, set your API key:
```bash
firebase functions:config:set api_football.key="YOUR_API_KEY"
```

Or use the newer method:
```bash
firebase functions:secrets:set API_FOOTBALL_KEY
# Then enter your API key when prompted
```

## Verify Deployment

Check that functions are deployed:
```bash
firebase functions:list
```

You should see:
- `apiProxy` (HTTP function)
- `updateLiveScores` (Scheduled function)
- `cleanupCache` (Scheduled function)

