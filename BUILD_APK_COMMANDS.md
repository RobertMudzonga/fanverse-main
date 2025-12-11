# Building APK for Fanverse Sports App

## Prerequisites
1. Expo account (sign up at https://expo.dev)
2. EAS CLI installed

## Step 1: Install EAS CLI (if not installed)
```bash
npm install -g eas-cli
```

## Step 2: Login to Expo
```bash
eas login
```

## Step 3: Build APK

### Option A: Build APK directly (recommended)
```bash
npx eas build --platform android --profile preview
```

This will:
- Build an APK file (not AAB)
- Use the "preview" profile (configured for APK output)
- Upload the build to Expo servers
- Provide a download link when complete

### Option B: Build locally (faster, requires Android SDK)
```bash
npx eas build --platform android --profile preview --local
```

### Option C: Build production AAB (for Play Store)
```bash
npx eas build --platform android --profile production
```

## Step 4: Download APK
After the build completes, you'll get a URL. Open it in your browser to download the APK.

## Quick Command (All in one)
```bash
# Install EAS CLI (one time)
npm install -g eas-cli

# Login (one time, or if session expired)
eas login

# Build APK
npx eas build --platform android --profile preview
```

## Troubleshooting

### If you get "project not found" error:
```bash
eas init
```

### To check build status:
```bash
eas build:list
```

### To cancel a build:
```bash
eas build:cancel [BUILD_ID]
```

## Notes
- First build may take 15-20 minutes
- Subsequent builds are faster due to caching
- APK file will be ~50-100MB depending on assets
- Builds are free on Expo's free tier

