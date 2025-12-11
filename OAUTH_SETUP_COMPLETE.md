# OAuth Setup Guide - Using Your SHA-1 Fingerprint

## ✅ Your Credentials

Based on your `eas credentials` output:

### Default Keystore (LNSQfM8gyN - Recommended)
- **SHA-1 Fingerprint**: `F0:46:BF:E4:C3:68:02:92:09:95:31:9F:31:3B:9E:A1:4B:0F:58:B9`
- **SHA-256 Fingerprint**: `42:A0:EC:3D:3F:D6:C8:0E:6D:67:E0:F9:8E:AA:95:E3:13:86:5F:FB:7C:07:E5:24:FD:DB:86:62:7B:A7:7C:7C`
- **Package Name**: `com.fanverse.sportshub`

### Alternative Keystore (UJLEhUDRx6)
- **SHA-1 Fingerprint**: `E4:9D:84:34:1B:97:60:09:DA:ED:9F:1A:10:32:4B:72:54:9A:40:CA`
- **SHA-256 Fingerprint**: `A7:56:F8:42:18:06:DD:4C:7F:FA:A5:86:DD:2C:BE:A2:F8:15:BB:BA:CD:D3:82:63:82:03:58:5A:9F:1B:04:82`

## 🚀 Step-by-Step Setup

### Step 1: Create Android OAuth Client

1. **Go to Google Cloud Console**:
   https://console.cloud.google.com/apis/credentials?project=fanverse-27944

2. **Click "+ CREATE CREDENTIALS"** → **"OAuth client ID"**

3. **Select "Android"** as application type

4. **Fill in the form**:
   - **Name**: `Fanverse Sports Android APK (Default)`
   - **Package name**: `com.fanverse.sportshub`
   - **SHA-1 certificate fingerprint**: 
     ```
     F0:46:BF:E4:C3:68:02:92:09:95:31:9F:31:3B:9E:A1:4B:0F:58:B9
     ```
     (Copy exactly as shown - with colons)

5. **Click "Create"**

6. **Copy the Android Client ID** (it will look like: `123456789-abcdefg.apps.googleusercontent.com`)

### Step 2: Add Redirect URIs to Web OAuth Client

1. **In the same Credentials page**, find your **Web client ID**:
   - Current: `118677372865-hqpj4usb4rfk6t2o2rpbs8l38voocm9s.apps.googleusercontent.com`

2. **Click the Edit icon** (pencil) next to it

3. **Scroll to "Authorized redirect URIs"**

4. **Click "+ ADD URI"** and add each of these (one at a time):
   ```
   sportshubapp://
   sportshubapp:///
   com.fanverse.sportshub://
   exp://localhost:8081/
   ```

5. **Click "Save"**

### Step 3: Update Your .env File

1. **Open or create** `.env` file in your project root

2. **Add/Update** the Android Client ID:
   ```bash
   # Web Client ID (already set)
   EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=118677372865-hqpj4usb4rfk6t2o2rpbs8l38voocm9s.apps.googleusercontent.com
   
   # Android Client ID (UPDATE THIS with the new one from Step 1)
   EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=YOUR_NEW_ANDROID_CLIENT_ID_HERE.apps.googleusercontent.com
   ```

3. **Replace** `YOUR_NEW_ANDROID_CLIENT_ID_HERE` with the Android Client ID you copied in Step 1

### Step 4: Rebuild Your APK

After updating the `.env` file:

```bash
# Make sure .env is loaded
eas build --platform android --profile production
```

Or if using local build:
```bash
eas build --platform android --profile production --local
```

## 🔍 Verification

1. **Install the new APK** on a device
2. **Try signing in with Google**
3. **Check console logs** - you should see:
   ```
   === Google OAuth Configuration ===
   Web Client ID: 118677372865-hqpj4usb4rfk6t2o2rpbs8l38voocm9s.apps.googleusercontent.com
   Redirect URI: sportshubapp://
   ```

## ❌ Troubleshooting

### Error: "redirect_uri_mismatch"

**Solution**:
1. Check console logs for the exact redirect URI being used
2. Make sure that exact URI is added to your **Web OAuth Client** (not Android client)
3. Common redirect URIs:
   - `sportshubapp://`
   - `sportshubapp:///`
   - `com.fanverse.sportshub://`

### Error: "invalid_client"

**Solution**:
1. Verify the Android Client ID is correct in `.env`
2. Check that package name matches: `com.fanverse.sportshub`
3. Verify SHA-1 fingerprint matches your default keystore:
   - `F0:46:BF:E4:C3:68:02:92:09:95:31:9F:31:3B:9E:A1:4B:0F:58:B9`

### OAuth Works in Development but Not in APK

**Solution**:
1. Make sure you created an **Android OAuth client** (not just Web)
2. Verify SHA-1 matches your **production keystore** (the default one)
3. Check that `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` is set in `.env`
4. Rebuild APK after updating environment variables

## 📝 Quick Checklist

- [ ] Got SHA-1 fingerprint: `F0:46:BF:E4:C3:68:02:92:09:95:31:9F:31:3B:9E:A1:4B:0F:58:B9`
- [ ] Created Android OAuth client in Google Cloud Console
- [ ] Added package name: `com.fanverse.sportshub`
- [ ] Added SHA-1 fingerprint to Android OAuth client
- [ ] Copied Android Client ID
- [ ] Added redirect URIs to Web OAuth client:
  - [ ] `sportshubapp://`
  - [ ] `sportshubapp:///`
  - [ ] `com.fanverse.sportshub://`
  - [ ] `exp://localhost:8081/`
- [ ] Updated `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` in `.env`
- [ ] Rebuilt APK
- [ ] Tested Google Sign-In on device

## 🔗 Important Links

- **Google Cloud Console**: https://console.cloud.google.com/apis/credentials?project=fanverse-27944
- **Firebase Console**: https://console.firebase.google.com/project/fanverse-27944/authentication/providers
- **EAS Build**: https://expo.dev/accounts/eddynibbsoft/projects/fanverse-sports/builds

## 💡 Important Notes

1. **Use the Default Keystore SHA-1**: The default keystore (`LNSQfM8gyN`) is what EAS uses for production builds, so use that SHA-1 fingerprint.

2. **Multiple Keystores**: If you have multiple keystores, you can create multiple Android OAuth clients - one for each SHA-1 fingerprint.

3. **Environment Variables**: Make sure your `.env` file is in the project root and is loaded when building.

4. **Rebuild Required**: After changing OAuth configuration, you must rebuild the APK.

## 🎯 Expected Result

After completing these steps:
- ✅ Google Sign-In should work in your APK
- ✅ Users can authenticate with their Google account
- ✅ No more "redirect_uri_mismatch" errors
- ✅ No more "invalid_client" errors

---

**Your SHA-1 Fingerprint**: `F0:46:BF:E4:C3:68:02:92:09:95:31:9F:31:3B:9E:A1:4B:0F:58:B9`
**Package Name**: `com.fanverse.sportshub`
**Current Android Client ID**: `118677372865-rv3p88uou92ta6ctvfhv3cebbj60re37.apps.googleusercontent.com`

If the current Android Client ID doesn't match the SHA-1 above, create a new one with the correct SHA-1!

