# 🚀 Quick OAuth Setup - Your Credentials

## Your SHA-1 Fingerprint (Default Keystore)
```
F0:46:BF:E4:C3:68:02:92:09:95:31:9F:31:3B:9E:A1:4B:0F:58:B9
```

## Quick Steps

### 1. Create Android OAuth Client
Go to: https://console.cloud.google.com/apis/credentials?project=fanverse-27944

- Click **"+ CREATE CREDENTIALS"** → **"OAuth client ID"**
- Select **"Android"**
- **Package name**: `com.fanverse.sportshub`
- **SHA-1**: `F0:46:BF:E4:C3:68:02:92:09:95:31:9F:31:3B:9E:A1:4B:0F:58:B9`
- **Copy the Android Client ID**

### 2. Add Redirect URIs
Edit your **Web OAuth Client** (`118677372865-hqpj4usb4rfk6t2o2rpbs8l38voocm9s.apps.googleusercontent.com`)

Add these redirect URIs:
- `sportshubapp://`
- `sportshubapp:///`
- `com.fanverse.sportshub://`
- `exp://localhost:8081/`

### 3. Update .env
```bash
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=YOUR_NEW_ANDROID_CLIENT_ID_HERE.apps.googleusercontent.com
```

### 4. Rebuild APK
```bash
eas build --platform android --profile production
```

## ✅ Done!

Your OAuth should now work in the APK!

