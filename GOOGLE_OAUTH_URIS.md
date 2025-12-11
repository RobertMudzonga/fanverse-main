# Google OAuth URI Configuration Guide

## Important: Two Different Sections

Google Cloud Console has **two separate sections** for OAuth configuration:

1. **Authorised JavaScript origins** (for web apps making API calls)
2. **Authorised redirect URIs** (for OAuth redirects) ← **YOU NEED THIS ONE**

## Step-by-Step Instructions

### Step 1: Find the Correct Section

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select your project: `fanverse-27944`
3. Navigate to **APIs & Services** > **Credentials**
4. Click on your **Web client** OAuth 2.0 Client ID
5. Look for **"Authorised redirect URIs"** section (NOT "Authorised JavaScript origins")

### Step 2: Add Redirect URIs

In the **"Authorised redirect URIs"** section, add these URIs (one per line):

```
exp://localhost:8081
sportshubapp://
```

**Important Notes:**
- Do NOT combine them like `exp://localhost:8081/sportshubapp://`
- Each URI should be on a separate line
- Do NOT add trailing slashes for custom schemes
- `exp://localhost:8081` is for Expo development
- `sportshubapp://` is for your custom app scheme

### Step 3: Authorised JavaScript Origins (Optional - for web)

If you're also using this for web, add to **"Authorised JavaScript origins"**:

```
http://localhost
http://localhost:5000
https://fanverse-27944.firebaseapp.com
```

**Note:** These are different from redirect URIs and are only needed if you're making API calls from a web browser.

## Common Mistakes

❌ **Wrong:** `exp://localhost:8081/sportshubapp://` (combined URIs)
✅ **Correct:** 
- `exp://localhost:8081`
- `sportshubapp://`

❌ **Wrong:** `sportshubapp:///` (trailing slash)
✅ **Correct:** `sportshubapp://`

❌ **Wrong:** Adding redirect URIs to "JavaScript origins" section
✅ **Correct:** Add redirect URIs to "Authorised redirect URIs" section

## Verification

After adding the URIs:
1. Click **Save**
2. Wait a few seconds for changes to propagate
3. Try signing in with Google again
4. Check console logs for the exact redirect URI being used

## If Still Not Working

1. Check the console logs when you try to sign in
2. Look for: `Redirect URI: ...`
3. Make sure that EXACT URI is in the "Authorised redirect URIs" list
4. The URI format should match exactly (case-sensitive)


