# Quick OAuth Setup for Android APK

## 🚀 Quick Steps

### 1. Get SHA-1 Fingerprint

**Option A: From EAS Build**
```bash
eas credentials
```
Look for SHA-1 in the output.

**Option B: From Keystore**
```bash
# Debug keystore
keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey -storepass android -keypass android

# Or your release keystore
keytool -list -v -keystore /path/to/your/keystore.jks -alias your-alias
```

Copy the **SHA-1** value (format: `AA:BB:CC:DD:EE:FF:...`)

### 2. Create Android OAuth Client

1. Go to: https://console.cloud.google.com/apis/credentials?project=fanverse-27944
2. Click **+ CREATE CREDENTIALS** > **OAuth client ID**
3. Select **Android**
4. Fill in:
   - **Name**: `Fanverse Android APK`
   - **Package name**: `com.fanverse.sportshub`
   - **SHA-1 certificate fingerprint**: Paste your SHA-1
5. Click **Create**
6. **Copy the Android Client ID** (save it!)

### 3. Add Redirect URIs to Web OAuth Client

1. In the same page, find your **Web client ID** (the one you're already using)
2. Click **Edit** (pencil icon)
3. Under **Authorized redirect URIs**, click **+ ADD URI** and add:
   ```
   sportshubapp://
   sportshubapp:///
   com.fanverse.sportshub://
   exp://localhost:8081/
   ```
4. Click **Save**

### 4. Update Your App

Add to your `.env` file:
```bash
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=YOUR_ANDROID_CLIENT_ID_HERE.apps.googleusercontent.com
```

### 5. Rebuild APK

```bash
eas build --platform android --profile production
```

## ✅ That's It!

After rebuilding, Google Sign-In should work in your APK.

## 🔍 Verify Redirect URI

When testing, check the console logs. You should see:
```
Google OAuth redirect URI: sportshubapp://
```

If you see a different URI, add it to the Web OAuth Client's authorized redirect URIs.

## ❌ Common Issues

**"redirect_uri_mismatch"**
- Make sure you added the redirect URI to the **Web OAuth Client** (not Android client)
- The URI must match exactly (including trailing slash)

**"invalid_client"**
- Verify Android Client ID is correct
- Check package name matches: `com.fanverse.sportshub`
- Verify SHA-1 matches your APK certificate

**Still not working?**
- Check console logs for the exact redirect URI being used
- Add that exact URI to Web OAuth Client
- Rebuild APK after changes

