# How to Update Firebase Security Rules

This guide explains how to update and deploy Firebase security rules to your Firebase project.

## Prerequisites

1. **Firebase CLI installed**: Make sure you have Firebase CLI installed globally
   ```bash
   npm install -g firebase-tools
   ```

2. **Logged into Firebase**: You need to be logged into your Firebase account
   ```bash
   firebase login
   ```

3. **Project initialized**: Make sure you're in the project directory and Firebase is initialized
   ```bash
   firebase use --add
   ```
   Select your project: `fanverse-27944`

## Files to Update

The security rules are defined in:
- **Firestore Rules**: `firestore.rules` - Database access rules
- **Storage Rules**: `storage.rules` - File storage access rules
- **Configuration**: `firebase.json` - Firebase project configuration

## Steps to Update and Deploy

### 1. Edit the Rules Files

Edit the rules files directly:
- `firestore.rules` - For database access rules
- `storage.rules` - For storage access rules

### 2. Test Rules Locally (Optional)

You can test rules locally using the Firebase emulator:
```bash
firebase emulators:start --only firestore
```

### 3. Deploy Rules to Firebase

Deploy the updated rules to your Firebase project:

**Deploy Firestore rules only:**
```bash
firebase deploy --only firestore:rules
```

**Deploy Storage rules only:**
```bash
firebase deploy --only storage:rules
```

**Deploy both rules:**
```bash
firebase deploy --only firestore:rules,storage:rules
```

**Deploy everything (rules, functions, etc.):**
```bash
firebase deploy
```

### 4. Verify Deployment

After deployment, verify the rules in Firebase Console:
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: `fanverse-27944`
3. Go to **Firestore Database** → **Rules** tab
4. Go to **Storage** → **Rules** tab
5. Verify the rules match your local files

## Recent Changes Made

The following changes were made to allow guest users (unauthenticated users) to read public data:

### Firestore Rules (`firestore.rules`)

1. **Match Chats** - Changed from `allow read: if isAuthenticated()` to `allow read: if true`
   - Guest users can now view match chat metadata

2. **Match Chat Messages** - Changed from `allow read: if isAuthenticated()` to `allow read: if true`
   - Guest users can now read messages in match chats

3. **Blog Posts** - Changed from `allow read: if isAuthenticated()` to `allow read: if resource.data.published == true || !('published' in resource.data)`
   - Guest users can now read published blog posts

4. **Community Highlights** - Changed from `allow read: if isAuthenticated()` to `allow read: if true`
   - Guest users can now read community highlights

### Important Notes

- **Write operations still require authentication** - Only read access is public
- **Blog posts** - Only published posts are accessible to guests
- **User data remains protected** - User profiles, DMs, predictions, etc. still require authentication

## Quick Deploy Command

To quickly deploy the updated rules:

```bash
cd /home/eddynibbsoft/Documents/Fanverse/fanverse
firebase deploy --only firestore:rules
```

## Troubleshooting

### Error: "Project not found"
```bash
firebase use fanverse-27944
```

### Error: "Not logged in"
```bash
firebase login
```

### Error: "Rules validation failed"
- Check the syntax in `firestore.rules`
- Make sure all brackets are closed
- Verify helper functions are defined before use

### Test Rules Syntax
```bash
firebase firestore:rules:validate
```

## Additional Resources

- [Firestore Security Rules Documentation](https://firebase.google.com/docs/firestore/security/get-started)
- [Storage Security Rules Documentation](https://firebase.google.com/docs/storage/security)
- [Firebase CLI Reference](https://firebase.google.com/docs/cli)

