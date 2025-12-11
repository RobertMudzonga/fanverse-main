# Google OAuth Fix - Final Solution

## The Problem

Google's **Web OAuth Client** only accepts HTTP/HTTPS URLs in "Authorised redirect URIs". It does NOT accept:
- ❌ `exp://` URLs (Expo tunnel URLs)
- ❌ Custom schemes like `sportshubapp://`
- ❌ Any non-HTTP/HTTPS URLs

## The Solution

### Step 1: Remove Invalid URIs

In Google Cloud Console > OAuth 2.0 Client > **Authorised redirect URIs**, remove:
- ❌ `exp://ufqborm-eddynibbsoft-8081.exp.direct/--/` (invalid)
- ❌ `sportshubapp://` (invalid)

### Step 2: Add Valid Redirect URIs

Add these HTTP/HTTPS URLs to **Authorised redirect URIs**:

```
http://localhost:8081
http://localhost:8081/
https://fanverse-27944.firebaseapp.com/_/auth/handler
```

**Note:** `http://localhost:8081` should already be in your "URIs" section (Authorised JavaScript origins), but you also need it in "Authorised redirect URIs".

### Step 3: Update Code

I've updated the code to use `expo-auth-session` which handles redirects better for Expo apps. The code will now:
1. Try `expo-auth-session` first (better for mobile)
2. Fallback to WebBrowser with `http://localhost:8081` for web

### Step 4: Test

1. Save the changes in Google Cloud Console
2. Wait 1-2 minutes for changes to propagate
3. Restart your Expo app: `npx expo start -c`
4. Try signing in with Google

## Why This Works

- `http://localhost:8081` is a valid HTTP URL that Google accepts
- Expo can handle this redirect properly
- `expo-auth-session` manages the OAuth flow better for mobile apps
- Firebase Auth will receive the token and complete authentication

## If Still Not Working

1. Make sure `http://localhost:8081` is in **BOTH**:
   - "URIs" (Authorised JavaScript origins) ✓ (already there)
   - "Authorised redirect URIs" ← **Add it here too**

2. Check console logs for the actual redirect URI being used

3. Ensure OAuth consent screen is configured with test users (for development)

