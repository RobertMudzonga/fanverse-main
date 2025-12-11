# Google Authentication Setup Guide

## Prerequisites

1. Firebase project set up
2. Google Cloud Console access
3. Expo app configured

## Step 1: Enable Google Sign-In in Firebase

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project (`fanverse-27944`)
3. Navigate to **Authentication** > **Sign-in method**
4. Click on **Google** provider
5. Enable it and save the **Web client ID** (you'll need this)
6. Click **Save**
118677372865-hqpj4usb4rfk6t2o2rpbs8l38voocm9s.apps.googleusercontent.com
## Step 2: Get OAuth Client IDs
118677372865-hqpj4usb4rfk6t2o2rpbs8l38voocm9s.apps.googleusercontent.com

### For Web (Required for Firebase)

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select your Firebase project
3. Navigate to **APIs & Services** > **Credentials**
4. Find or create **OAuth 2.0 Client IDs**
5. You need:
   - **Web client ID** (for Firebase) - This is the one you'll use in the app

### For Android (Optional - for native builds)

1. In Google Cloud Console > Credentials
2. Create an **Android** OAuth client
3. Add your app's package name and SHA-1 certificate fingerprint
4. Get the **Android client ID**

### For iOS (Optional - for native builds)

1. In Google Cloud Console > Credentials
2. Create an **iOS** OAuth client
3. Add your app's bundle ID
4. Get the **iOS client ID**

## Step 3: Configure the App

1. Open `src/services/authService.js`
2. Find the `GOOGLE_OAUTH_CONFIG` object
3. Replace the placeholder values:

```javascript
const GOOGLE_OAUTH_CONFIG = {
  webClientId: 'YOUR_WEB_CLIENT_ID.apps.googleusercontent.com', // From Firebase Console
  androidClientId: 'YOUR_ANDROID_CLIENT_ID.apps.googleusercontent.com', // Optional
  iosClientId: 'YOUR_IOS_CLIENT_ID.apps.googleusercontent.com', // Optional
};
```

**Important**: Use the **Web client ID** from Firebase Console (not the Android/iOS ones for the webClientId field).

## Step 4: Configure Redirect URI

The app uses `Linking.createURL('/')` to generate the redirect URI. Make sure:

1. Your `app.json` has a `scheme` configured (already set to `sportshubapp`)
2. Add authorized redirect URIs in Google Cloud Console:
   - `exp://localhost:8081/`
   - `sportshubapp://`
   - Your production redirect URI

## Step 5: Test

1. Run the app: `npx expo start`
2. Try signing in with Google
3. The browser should open for Google authentication
4. After successful authentication, you'll be redirected back to the app

## Troubleshooting

### Error: "Google OAuth not configured"
- Make sure you've updated `GOOGLE_OAUTH_CONFIG` in `authService.js`
- Verify the Web Client ID is correct

### Error: "redirect_uri_mismatch"
- Add the redirect URI to Google Cloud Console > OAuth 2.0 Client > Authorized redirect URIs
- Common URIs to add:
  - `exp://localhost:8081/`
  - `sportshubapp://`

### Error: "invalid_client"
- Verify the Client ID is correct
- Make sure you're using the Web Client ID (not Android/iOS)

### Sign-in works but user not created in Firestore
- Check Firebase Console > Firestore for errors
- Verify Firestore rules allow writes to `users` collection

## Security Notes

1. **Never commit** your OAuth Client IDs to public repositories
2. Consider using environment variables for sensitive config
3. Set up proper Firestore security rules
4. Enable App Check in Firebase for additional security

## Next Steps

After setup:
- Test Google Sign-In on both Sign In and Sign Up screens
- Verify user data is saved to Firestore
- Test on both development and production builds

