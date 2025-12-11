# Firebase Sync Setup Guide

This guide helps you set up Firebase to sync properly with your app.

## ✅ What's Been Configured

### 1. **Offline Persistence**
- Firestore is configured with unlimited cache size
- Data persists locally and syncs when online
- Works offline - users can read/write data without internet

### 2. **React Native Compatibility**
- Long polling enabled for better networking compatibility
- AsyncStorage persistence for authentication state
- Optimized settings for Expo/React Native

### 3. **Single Instance Pattern**
- All Firebase services use singleton instances
- Prevents duplicate initialization errors
- Handles hot reload gracefully

## 🔧 Setup Steps

### Step 1: Verify Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your project: **fanverse-27944**
3. Verify these services are enabled:
   - ✅ **Authentication** (Email/Password, Google)
   - ✅ **Firestore Database**
   - ✅ **Storage**

### Step 2: Deploy Firestore Rules

Your Firestore rules are in `firestore.rules`. Deploy them:

```bash
# Install Firebase CLI if not already installed
npm install -g firebase-tools

# Login to Firebase
firebase login

# Deploy Firestore rules
firebase deploy --only firestore:rules
```

### Step 3: Verify Firestore Indexes

If you're using queries with `orderBy` or `where`, you may need composite indexes:

1. Go to Firebase Console > Firestore > Indexes
2. Check for any missing index errors in the console
3. Create indexes as needed (Firebase will provide links)

### Step 4: Test Connection

1. **Start your app:**
   ```bash
   npx expo start
   ```

2. **Check console logs** - You should see:
   ```
   ✅ Firebase Auth initialized with AsyncStorage persistence
   ✅ Firestore initialized with offline persistence
   ✅ Firebase Storage initialized
   ```

3. **Test offline sync:**
   - Turn off WiFi/mobile data
   - Try reading/writing data
   - Turn connection back on
   - Data should sync automatically

## 🔍 Troubleshooting

### Issue: "Firestore has already been initialized"

**Solution:** This is normal during hot reload. The app handles it automatically.

### Issue: Data not syncing

**Check:**
1. Firestore rules are deployed correctly
2. User is authenticated
3. Network connection is active
4. Check browser/app console for errors

**Debug:**
```javascript
// Add to your component to monitor sync status
import { db } from '../config/_firebaseConfig';

// Listen for sync events
db.onSnapshotsInSync(() => {
  console.log('✅ All changes synced');
});
```

### Issue: Offline persistence not working

**Check:**
1. App has storage permissions (Android/iOS)
2. Not in private/incognito mode (web)
3. Storage quota not exceeded

### Issue: Authentication not persisting

**Check:**
1. AsyncStorage is properly installed
2. App has storage permissions
3. Check console for auth errors

## 📊 Monitoring Sync Status

### In Development

The app logs sync status automatically:
- `🔄 Firestore sync: All local changes have been synced` - Data synced successfully
- Check browser DevTools > Application > IndexedDB for cached data

### In Production

Use Firebase Console:
1. Go to **Firestore** > **Usage** tab
2. Monitor read/write operations
3. Check **Storage** > **Usage** for storage usage

## 🎯 Best Practices

1. **Always check auth state before Firestore operations:**
   ```javascript
   import { auth } from '../config/_firebaseConfig';
   
   if (auth.currentUser) {
     // Safe to read/write
   }
   ```

2. **Handle offline gracefully:**
   ```javascript
   try {
     await setDoc(docRef, data);
   } catch (error) {
     if (error.code === 'unavailable') {
       // Offline - data will sync when online
       console.log('Offline: Data queued for sync');
     }
   }
   ```

3. **Use Firestore listeners for real-time updates:**
   ```javascript
   const unsubscribe = onSnapshot(docRef, (snapshot) => {
     // Updates automatically when data changes
   });
   ```

## 📝 Configuration Files

- **Main Config:** `src/config/_firebaseConfig.js`
- **Firestore Rules:** `firestore.rules`
- **Firebase Config:** `firebase.json`

## 🚀 Next Steps

1. ✅ Deploy Firestore rules
2. ✅ Test authentication flow
3. ✅ Test offline/online sync
4. ✅ Monitor Firebase Console for errors
5. ✅ Set up Firebase Analytics (optional)

## 📚 Resources

- [Firebase Documentation](https://firebase.google.com/docs)
- [Firestore Offline Persistence](https://firebase.google.com/docs/firestore/manage-data/enable-offline)
- [Firebase React Native Setup](https://rnfirebase.io/)

