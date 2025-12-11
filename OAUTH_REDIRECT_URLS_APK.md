# How to Add OAuth Redirect URLs for Android APK

## 📋 Summary

For OAuth to work in your Android APK, you need to:
1. Get your app's SHA-1 certificate fingerprint
2. Create an Android OAuth client in Google Cloud Console
3. Add redirect URIs to your Web OAuth client
4. Configure the Android client ID in your app

## 🔧 Step-by-Step Instructions

### Step 1: Get SHA-1 Certificate Fingerprint

**For EAS Build:**
```bash
eas credentials
```
Look for the SHA-1 value in the Android credentials section.

**For Local/Debug Keystore:**
```bash
keytool -list -v -keystore ~/.android/debug.keystore -alias androiddebugkey -storepass android -keypass android
```

**For Production Keystore:**
```bash
keytool -list -v -keystore /path/to/your/keystore.jks -alias your-key-alias
```

Copy the **SHA-1** value (looks like: `AA:BB:CC:DD:EE:FF:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE`)

### Step 2: Create Android OAuth Client

1. **Go to Google Cloud Console:**
   - https://console.cloud.google.com/apis/credentials?project=fanverse-27944

2. **Click "+ CREATE CREDENTIALS"** → **"OAuth client ID"**

3. **Select "Android"** as application type

4. **Fill in the form:**
   - **Name**: `Fanverse Sports Android APK`
   - **Package name**: `com.fanverse.sportshub` (from your app.json)
   - **SHA-1 certificate fingerprint**: Paste your SHA-1 (with or without colons, both work)

5. **Click "Create"**

6. **Copy the Android Client ID** (save it - you'll need it!)
   - Format: `123456789-abcdefghijklmnop.apps.googleusercontent.com`

### Step 3: Add Redirect URIs to Web OAuth Client

1. **In the same Credentials page**, find your **Web client ID**
   - It should be: `118677372865-hqpj4usb4rfk6t2o2rpbs8l38voocm9s.apps.googleusercontent.com`

2. **Click the Edit icon** (pencil) next to it

3. **Scroll to "Authorized redirect URIs"**118677372865-rv3p88uou92ta6ctvfhv3cebbj60re37.apps.googleusercontent.com

4. **Click "+ ADD URI"** and add each of these (one at a time):
   ```
   sportshubapp://
   sportshubapp:///
   com.fanverse.sportshub://
   exp://localhost:8081/
   ```

5. **Click "Save"**

### Step 4: Configure Android Client ID in Your App

**Option A: Using Environment Variables (Recommended)**

1. Create or edit your `.env` file in the project root:
   ```bash
   # Web Client ID (already set)
   EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=118677372865-hqpj4usb4rfk6t2o2rpbs8l38voocm9s.apps.googleusercontent.com
   
   # Android Client ID (add this)
   EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=YOUR_ANDROID_CLIENT_ID_HERE.apps.googleusercontent.com
   ```

2. Replace `YOUR_ANDROID_CLIENT_ID_HERE` with the Android Client ID you copied in Step 2

**Option B: Update authService.js Directly**

1. Open `src/services/authService.js`
2. Find the `GOOGLE_OAUTH_CONFIG` object (around line 25)
3. Update it:
   ```javascript
   const GOOGLE_OAUTH_CONFIG = {
     webClientId: '118677372865-hqpj4usb4rfk6t2o2rpbs8l38voocm9s.apps.googleusercontent.com',
     androidClientId: 'YOUR_ANDROID_CLIENT_ID_HERE.apps.googleusercontent.com', // Add your Android client ID
     iosClientId: '', // Leave empty if not using iOS
   };
   ```

### Step 5: Rebuild Your APK

After making these changes, rebuild your APK:

```bash
eas build --platform android --profile production
```

Or if using local build:
```bash
eas build --platform android --profile production --local
```

## ✅ Verification

1. **Install the new APK** on a device
2. **Try signing in with Google**
3. **Check console logs** - you should see:
   ```
   === Google OAuth Configuration ===
   Web Client ID: 118677372865-hqpj4usb4rfk6t2o2rpbs8l38voocm9s.apps.googleusercontent.com
   Redirect URI: sportshubapp://
   ```

## 🔍 Troubleshooting

### Error: "redirect_uri_mismatch"

**Problem**: The redirect URI used by the app doesn't match what's in Google Cloud Console.

**Solution**:
1. Check the console logs to see the exact redirect URI being used
2. Make sure that exact URI is added to your **Web OAuth Client** (not Android client)
3. Common redirect URIs:
   - `sportshubapp://`
   - `sportshubapp:///`
   - `com.fanverse.sportshub://`

### Error: "invalid_client"

**Problem**: The Android Client ID is incorrect or the package name/SHA-1 doesn't match.

**Solution**:
1. Verify the Android Client ID is correct
2. Check that package name matches: `com.fanverse.sportshub`
3. Verify SHA-1 fingerprint matches your APK's certificate
4. Make sure you're using the Android Client ID (not Web Client ID) for Android builds

### OAuth Works in Development but Not in APK

**Problem**: Development uses Expo Go which has different redirect URIs.

**Solution**:
1. Make sure you created an **Android OAuth client** (not just Web)
2. Verify SHA-1 matches your production keystore (not debug keystore)
3. Check that `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` is set in `.env`
4. Rebuild APK after updating environment variables

### Still Not Working?

1. **Check the exact redirect URI** in console logs
2. **Add that exact URI** to Web OAuth Client's authorized redirect URIs
3. **Wait 5-10 minutes** after making changes (Google may cache)
4. **Rebuild APK** after any changes
5. **Clear app data** on device and try again

## 📝 Quick Checklist

- [ ] Got SHA-1 fingerprint from keystore/EAS
- [ ] Created Android OAuth client in Google Cloud Console
- [ ] Added package name: `com.fanverse.sportshub`
- [ ] Added SHA-1 fingerprint to Android OAuth client
- [ ] Copied Android Client ID
- [ ] Added redirect URIs to Web OAuth client:
  - [ ] `sportshubapp://`
  - [ ] `sportshubapp:///`
  - [ ] `com.fanverse.sportshub://`
  - [ ] `exp://localhost:8081/`
- [ ] Set `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` in `.env`
- [ ] Rebuilt APK
- [ ] Tested Google Sign-In on device

## 🔗 Important Links

- **Google Cloud Console**: https://console.cloud.google.com/apis/credentials?project=fanverse-27944
- **Firebase Console**: https://console.firebase.google.com/project/fanverse-27944/authentication/providers
- **EAS Build**: https://expo.dev/accounts/eddynibbsoft/projects/fanverse-sports/builds

## 💡 Key Points

1. **Two OAuth Clients Needed**:
   - **Web Client**: For Firebase authentication (already exists)
   - **Android Client**: For Android APK builds (you need to create this)

2. **Redirect URIs go in Web Client**:
   - Even though you're building an Android APK, redirect URIs are added to the **Web OAuth Client**
   - The Android OAuth Client uses package name + SHA-1 for verification

3. **Environment Variables**:
   - The app automatically uses Android Client ID when running on Android
   - Make sure `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` is set

4. **Rebuild Required**:
   - After changing environment variables or OAuth config, you must rebuild the APK

## 🎯 Expected Redirect URIs

Your app will use one of these redirect URIs (check console logs to see which):
- `sportshubapp://` (most common)
- `sportshubapp:///` (with trailing slash)
- `com.fanverse.sportshub://` (Android deep link format)

Add all of them to be safe!

