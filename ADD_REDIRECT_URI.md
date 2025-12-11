# Add Redirect URI to Google Cloud Console

## Your Current Redirect URI

Based on your console logs, your Expo app is using this redirect URI:

```
exp://ufqborm-eddynibbsoft-8081.exp.direct/--/
```

## Steps to Add It

1. **Go to Google Cloud Console**
   - Visit: https://console.cloud.google.com/
   - Select project: `fanverse-27944`

2. **Navigate to OAuth Credentials**
   - Go to **APIs & Services** > **Credentials**
   - Find your **Web client** OAuth 2.0 Client ID
   - Click on it to edit

3. **Add Redirect URI**
   - Scroll to **"Authorized redirect URIs"** section
   - Click **"+ ADD URI"**
   - Paste this EXACT URI:
     ```
     exp://ufqborm-eddynibbsoft-8081.exp.direct/--/
     ```
   - Click **Save**

## Important Notes

⚠️ **This URI changes when you restart Expo!**

The Expo tunnel URL (`ufqborm-eddynibbsoft-8081.exp.direct`) is dynamic and changes each time you:
- Restart Expo server
- Connect from a different network
- Use a different device

## Better Solution: Add Multiple URIs

Add ALL of these redirect URIs to cover different scenarios:

### For Development (Expo)
```
exp://localhost:8081
exp://localhost:8081/--/
exp://ufqborm-eddynibbsoft-8081.exp.direct/--/
```

### For Production (Custom Scheme)
```
sportshubapp://
sportshubapp:///
```

### Pattern Matching (if supported)
Some OAuth providers support wildcards, but Google doesn't. You'll need to add each URI individually.

## Alternative: Use Stable Redirect URI

For a more stable solution, you can:

1. **Use your custom scheme** (recommended for production):
   - The app already has `scheme: "sportshubapp"` in `app.json`
   - Add `sportshubapp://` to redirect URIs
   - This works consistently across sessions

2. **Use localhost for development**:
   - Add `exp://localhost:8081` and `exp://localhost:8081/--/`
   - Works when using Expo Go on same network

## Quick Fix Right Now

1. Copy this URI from your console: `exp://ufqborm-eddynibbsoft-8081.exp.direct/--/`
2. Add it to Google Cloud Console > OAuth 2.0 Client > Authorized redirect URIs
3. Save
4. Try signing in again

## If URI Changes

If you restart Expo and get a new URI:
1. Check console logs for the new redirect URI
2. Add it to Google Cloud Console
3. Or use the custom scheme (`sportshubapp://`) which is stable


