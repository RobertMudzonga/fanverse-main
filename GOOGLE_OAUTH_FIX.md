# Google OAuth Error 400: invalid_request - Fix Guide

## Problem
You're seeing "Access blocked: Authorization Error" with error 400: invalid_request when trying to sign in with Google.

## Root Cause
This error occurs when:
1. The redirect URI is not authorized in Google Cloud Console
2. The OAuth consent screen is not properly configured
3. The app is not verified (for production apps)

## Solution Steps

### Step 1: Configure OAuth Consent Screen

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select your project (`fanverse-27944`)
3. Navigate to **APIs & Services** > **OAuth consent screen**
4. Fill in the required information:
   - **User Type**: Choose "External" (unless you have a Google Workspace)
   - **App name**: Fanverse Sports
   - **User support email**: Your email
   - **Developer contact information**: Your email
5. Click **Save and Continue**
6. **Scopes**: Add `openid`, `profile`, `email` (usually already added)
7. Click **Save and Continue**
8. **Test users** (for development): Add your email address(es) that will test the app
9. Click **Save and Continue**

### Step 2: Configure Authorized Redirect URIs

1. In Google Cloud Console, go to **APIs & Services** > **Credentials**
2. Find your **Web client** OAuth 2.0 Client ID (the one ending in `.apps.googleusercontent.com`)
3. Click on it to edit
4. Under **Authorized redirect URIs**, add these URIs:
   ```
   exp://localhost:8081/
   sportshubapp://
   sportshubapp:///
   ```
5. Click **Save**

### Step 3: Verify App Configuration

Check your `app.json`:
- `scheme`: Should be `sportshubapp` (already configured ✓)

Check your `src/services/authService.js`:
- `GOOGLE_OAUTH_CONFIG.webClientId`: Should be your Web Client ID from Firebase Console

### Step 4: For Production Apps

If your app is in production:
1. You need to **verify your app** with Google
2. Submit your app for verification in OAuth consent screen
3. This can take several days

**For development/testing**: Use test users instead (Step 1, point 8)

## Quick Fix for Development

1. Add your email as a **test user** in OAuth consent screen
2. Add the redirect URIs listed above
3. Make sure you're using the correct Web Client ID
4. Restart your Expo app

## Testing

After making these changes:
1. Stop your Expo server (`Ctrl+C`)
2. Clear cache: `npx expo start -c`
3. Try signing in with Google again
4. Use a test user email (if you added test users)

## Common Issues

### Still getting error 400?
- Double-check the redirect URIs match exactly (including trailing slashes)
- Make sure you're using the Web Client ID (not Android/iOS)
- Verify OAuth consent screen is published (or you're using a test user)

### "redirect_uri_mismatch" error?
- The redirect URI in your code doesn't match what's in Google Cloud Console
- Check `Linking.createURL('/')` output in console logs
- Add that exact URI to Google Cloud Console

### App verification required?
- For production apps, Google requires verification
- For development, use test users instead
- Verification can take 1-7 days

## Need Help?

If you're still having issues:
1. Check the console logs for the exact redirect URI being used
2. Verify all URIs are added to Google Cloud Console
3. Make sure OAuth consent screen is configured
4. Ensure you're using a test user (for development)



