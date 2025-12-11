# OAuth Redirect URL Setup for Android APK

This guide explains how to configure OAuth redirect URLs for your Android APK build.

## Overview

For Android APK builds, you need to:
1. Get your app's SHA-1 certificate fingerprint
2. Create an Android OAuth client in Google Cloud Console
3. Add authorized redirect URIs
4. Configure the app to use the Android client ID

## Step 1: Get Your SHA-1 Certificate Fingerprint

### For EAS Build (Recommended)

If you're using EAS Build, get the SHA-1 from your build credentials:

```bash
# List your credentials
eas credentials

# Or get SHA-1 from a specific build
eas build:configure
```

The SHA-1 will be shown in the credentials output.

### For Local/Manual Build

If you built the APK manually or have a keystore:

```bash
# For debug keystore (default location)
keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey -storepass android -keypass android

# For release keystore (if you have one)
keytool -list -v -keystore /path/to/your/keystore.jks -alias your-key-alias
```

Look for the **SHA-1** value in the output (it looks like: `AA:BB:CC:DD:EE:FF:...`)

### Alternative: Get SHA-1 from Installed APK

If you already have the APK installed:

```bash
# Get package name from app.json (com.fanverse.sportshub)
# Then get SHA-1 from installed app
adb shell pm list packages | grep fanverse
adb shell dumpsys package com.fanverse.sportshub | grep SHA-1
```

## Step 2: Create Android OAuth Client in Google Cloud Console

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select your project: **fanverse-27944**
3. Navigate to **APIs & Services** > **Credentials**
4. Click **+ CREATE CREDENTIALS** > **OAuth client ID**
5. Select **Android** as the application type
6. Fill in:
   - **Name**: `Fanverse Sports Android` (or any name you prefer)
   - **Package name**: `com.fanverse.sportshub` (from your app.json)
   - **SHA-1 certificate fingerprint**: Paste your SHA-1 (without spaces or colons, or with colons - both work)
7. Click **Create**
8. **Copy the Android Client ID** (it looks like: `123456789-abcdefg.apps.googleusercontent.com`)

## Step 3: Add Authorized Redirect URIs

### For the Web OAuth Client (Used by Firebase)

1. In Google Cloud Console > **Credentials**
2. Find your **Web client ID** (the one ending in `.apps.googleusercontent.com`)
3. Click **Edit** (pencil icon)
4. Under **Authorized redirect URIs**, click **+ ADD URI** and add:
   - `sportshubapp://` (your app scheme)
   - `sportshubapp:///` (with trailing slash)
   - `exp://localhost:8081/` (for development)
   - `https://auth.expo.io/@eddynibbsoft/fanverse-sports` (if using Expo Auth)
   - `com.fanverse.sportshub://` (Android deep link format)

5. Click **Save**

### For the Android OAuth Client

Android OAuth clients don't use redirect URIs in the same way. The redirect is handled automatically based on:
- Package name: `com.fanverse.sportshub`
- SHA-1 fingerprint

However, if you're using a custom redirect scheme, you may need to add it to the Web client.

## Step 4: Update Your App Configuration

### Option A: Use Environment Variables (Recommended)

1. Create or update your `.env` file:

```bash
# Web Client ID (from Firebase Console)
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=118677372865-hqpj4usb4rfk6t2o2rpbs8l38voocm9s.apps.googleusercontent.com

# Android Client ID (from Google Cloud Console - Android OAuth client)
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=YOUR_ANDROID_CLIENT_ID.apps.googleusercontent.com
```

2. The app will automatically use the Android client ID when running on Android.

### Option B: Update authService.js Directly

If you prefer to hardcode (not recommended for production):

1. Open `src/services/authService.js`
2. Find the `GOOGLE_OAUTH_CONFIG` object (around line 25)
3. Update it:

```javascript
const GOOGLE_OAUTH_CONFIG = {
  webClientId: '118677372865-hqpj4usb4rfk6t2o2rpbs8l38voocm9s.apps.googleusercontent.com',
  androidClientId: 'YOUR_ANDROID_CLIENT_ID.apps.googleusercontent.com', // Add your Android client ID here
  iosClientId: '', // Leave empty if not using iOS
};
```

## Step 5: Verify app.json Configuration

Make sure your `app.json` has the correct scheme:

```json
{
  "expo": {
    "scheme": "sportshubapp",
    "android": {
      "package": "com.fanverse.sportshub"
    }
  }
}
```

## Step 6: Test the Configuration

1. Build your APK:
   ```bash
   eas build --platform android --profile production
   ```

2. Install the APK on a device

3. Try signing in with Google

4. Check the console logs - you should see:
   ```
   === Google OAuth Configuration ===
   Web Client ID: ...
   Redirect URI: sportshubapp://
   ```

## Common Redirect URIs to Add

Add these to your **Web OAuth Client** in Google Cloud Console:

- `sportshubapp://`
- `sportshubapp:///`
- `exp://localhost:8081/`
- `com.fanverse.sportshub://`
- `https://auth.expo.io/@eddynibbsoft/fanverse-sports`

## Troubleshooting

### Error: "redirect_uri_mismatch"

**Solution**: 
- Make sure you added the redirect URI to the **Web OAuth Client** (not Android client)
- The redirect URI must match exactly what the app generates
- Check the console logs to see what redirect URI is being used
- Common formats:
  - `sportshubapp://`
  - `sportshubapp:///`
  - `com.fanverse.sportshub://`

### Error: "invalid_client"

**Solution**:
- Verify the Android Client ID is correct
- Make sure the package name matches: `com.fanverse.sportshub`
- Verify the SHA-1 fingerprint matches your APK's certificate

### Error: "OAuth not configured"

**Solution**:
- Check that `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` is set in `.env`
- Verify the environment variable is loaded (restart Expo/Metro bundler)
- Check that the client ID format is correct

### OAuth works in development but not in APK

**Solution**:
- Make sure you created an **Android OAuth client** (not just Web)
- Verify the SHA-1 fingerprint matches your production keystore
- Check that `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` is set
- Rebuild the APK after updating environment variables

## Quick Checklist

- [ ] Got SHA-1 fingerprint from your APK/keystore
- [ ] Created Android OAuth client in Google Cloud Console
- [ ] Added package name: `com.fanverse.sportshub`
- [ ] Added SHA-1 fingerprint to Android OAuth client
- [ ] Copied Android Client ID
- [ ] Added redirect URIs to Web OAuth client:
  - [ ] `sportshubapp://`
  - [ ] `sportshubapp:///`
  - [ ] `exp://localhost:8081/`
- [ ] Set `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` in `.env`
- [ ] Rebuilt APK with new configuration
- [ ] Tested Google Sign-In on device

## Additional Resources

- [Expo AuthSession Documentation](https://docs.expo.dev/guides/authentication/#google)
- [Firebase Google Sign-In](https://firebase.google.com/docs/auth/web/google-signin)
- [Google OAuth 2.0 Setup](https://developers.google.com/identity/protocols/oauth2)

## Need Help?

If you're still having issues:
1. Check the console logs for the exact redirect URI being used
2. Verify all client IDs are correct
3. Make sure the SHA-1 matches your APK's certificate
4. Try adding multiple redirect URI variations

