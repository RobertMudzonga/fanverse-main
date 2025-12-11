# Logo Setup Guide

This guide will help you set up your Fanverse Sports logo for the app.

## Quick Start

1. **Save your logo image** to your computer (any common format: PNG, JPG, etc.)

2. **Run the resize script:**
   ```bash
   ./scripts/resize-logo.sh /path/to/your/logo.png
   ```

   Example:
   ```bash
   ./scripts/resize-logo.sh ~/Downloads/fanverse-logo.png
   ```

3. **That's it!** The script will automatically create all required image sizes:
   - `icon.png` (1024x1024px) - App icon
   - `adaptive-icon.png` (1024x1024px) - Android adaptive icon
   - `splash-icon.png` (300x300px) - Splash screen logo
   - `favicon.png` (64x64px) - Web favicon

## Manual Setup (Alternative)

If you prefer to resize images manually:

1. **App Icon** (`assets/images/icon.png`):
   - Size: 1024x1024px
   - Format: PNG
   - Should be square with your logo centered

2. **Adaptive Icon** (`assets/images/adaptive-icon.png`):
   - Size: 1024x1024px
   - Format: PNG
   - Will be cropped to different shapes on Android devices
   - Keep important content in the center

3. **Splash Screen** (`assets/images/splash-icon.png`):
   - Size: 300x300px (or larger, will be scaled)
   - Format: PNG
   - Will be displayed on a blue background (#1E90FF)

4. **Favicon** (`assets/images/favicon.png`):
   - Size: 64x64px (or 48x48px)
   - Format: PNG
   - Used for web version

## Current Configuration

The app is configured with:
- **Icon Background Color**: `#1E90FF` (Blue gradient matching your logo)
- **Splash Screen Background**: `#1E90FF`
- All images are set to use `contain` resize mode to preserve aspect ratio

## Troubleshooting

### Script doesn't work?
- Make sure ImageMagick is installed: `sudo apt-get install imagemagick`
- Check that the script is executable: `chmod +x scripts/resize-logo.sh`
- Verify your source image path is correct

### Images look distorted?
- Make sure your source logo is square or close to square
- The script uses `contain` mode to preserve aspect ratio
- For best results, use a square logo (1:1 aspect ratio)

### Need different sizes?
- Edit `scripts/resize-logo.sh` to change the dimensions
- Or manually resize using any image editor

## After Setup

Once you've replaced the logo images:
1. Restart your Expo development server
2. The new logo will appear in:
   - App icon (home screen)
   - Splash screen (when app loads)
   - Android adaptive icon (various shapes)
   - Web favicon (browser tab)

## Building APK

After setting up your logo, you can build the APK:
```bash
eas build --platform android --profile preview
```

The logo will be included in the built APK!

