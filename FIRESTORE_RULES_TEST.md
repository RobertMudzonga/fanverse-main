# Firestore Security Rules Testing Guide

This document explains how to test the Firestore security rules to ensure they work correctly.

## 📋 Overview

The Firestore security rules have been deployed and are protecting your database. This guide shows you how to validate that the rules work as intended.

## 🧪 Testing Methods

### Method 1: Manual Testing in Firebase Console

1. **Go to Firebase Console**: https://console.firebase.google.com/project/fanverse-27944/firestore
2. **Try to access data** as different users
3. **Check Rules Playground** (if available) to simulate requests

### Method 2: Automated Test Script

We've created a test script (`test-firestore-rules.js`) that validates the rules programmatically.

#### Prerequisites

1. **Install Firebase Admin SDK**:
```bash
npm install firebase-admin --save-dev
```

2. **Set up Firebase Emulator** (recommended for testing):
```bash
# Install Firebase Tools globally (if not already installed)
npm install -g firebase-tools

# Start the emulator
firebase emulators:start --only firestore,auth
```

3. **Set environment variables**:
```bash
export FIRESTORE_EMULATOR_HOST=localhost:8080
export FIREBASE_AUTH_EMULATOR_HOST=localhost:9099
```

#### Run Tests

```bash
npm run test:firestore
```

Or directly:
```bash
node test-firestore-rules.js
```

## 📊 Test Coverage

The test script validates:

### ✅ User Profiles (`users`)
- Users can read any user profile
- Users can only create/update/delete their own profile

### ✅ Match Chats (`matchChats`)
- Authenticated users can read match chat metadata
- Authenticated users can create match chats
- Users can create messages in match chats
- Users can only update/delete their own messages
- Users can manage their own participant settings

### ✅ Direct Messages (`dms`)
- Only participants can read DM threads
- Participants can create messages in DMs
- Users can only modify their own messages

### ✅ Predictions (`predictions`)
- Users can read all predictions
- Users can only create/update/delete their own predictions

### ✅ Leaderboard (`leaderboard`)
- Users can read leaderboard entries
- Only admins can write (tested via client SDK)

### ✅ Notifications (`notifications`)
- Users can only read their own notifications
- Users can update/delete their own notifications

### ✅ Blog Posts (`blogPosts`)
- Users can read all blog posts
- Users can only create/update/delete their own posts
- Users can create comments
- Users can only modify their own comments

### ✅ Public Data (`Teams`, `Leagues`)
- Public read access (no authentication required)
- Only admins can write

## 🔍 Manual Validation Checklist

### Test User Profile Access
- [ ] Sign in as User A
- [ ] Try to read User A's profile → Should succeed
- [ ] Try to read User B's profile → Should succeed
- [ ] Try to update User A's profile → Should succeed
- [ ] Try to update User B's profile → Should fail

### Test Match Chat Access
- [ ] Sign in as User A
- [ ] Try to read match chat → Should succeed
- [ ] Try to create message in match chat → Should succeed
- [ ] Try to update own message → Should succeed
- [ ] Try to update another user's message → Should fail

### Test DM Access
- [ ] Sign in as User A
- [ ] Create DM with User B
- [ ] Try to read DM thread → Should succeed
- [ ] Sign in as User C (not a participant)
- [ ] Try to read DM thread → Should fail
- [ ] Try to create message in DM → Should fail

### Test Predictions
- [ ] Sign in as User A
- [ ] Create a prediction → Should succeed
- [ ] Try to read all predictions → Should succeed
- [ ] Try to update own prediction → Should succeed
- [ ] Try to update another user's prediction → Should fail

### Test Leaderboard
- [ ] Sign in as regular user
- [ ] Try to read leaderboard → Should succeed
- [ ] Try to write leaderboard entry → Should fail (admin only)

### Test Notifications
- [ ] Sign in as User A
- [ ] Try to read own notifications → Should succeed
- [ ] Try to read User B's notifications → Should fail
- [ ] Try to update own notification → Should succeed

### Test Blog Posts
- [ ] Sign in as User A
- [ ] Create blog post → Should succeed
- [ ] Try to read all blog posts → Should succeed
- [ ] Try to update own post → Should succeed
- [ ] Try to update another user's post → Should fail
- [ ] Create comment on post → Should succeed

## 🚨 Common Issues & Solutions

### Issue: "Permission denied" when it should work
**Solution**: Check that:
1. User is authenticated (`request.auth != null`)
2. User ID matches the resource owner
3. Required fields are present in the document

### Issue: "Missing or insufficient permissions"
**Solution**: Verify:
1. The collection name matches exactly (case-sensitive)
2. The user has the correct role/permissions
3. The rule conditions are correctly written

### Issue: DM access denied
**Solution**: Ensure:
1. User is in the `participants` array
2. The DM document exists and has the `participants` field
3. The `isDMParticipant()` helper function is working

## 📝 Rules Validation Checklist

After deploying rules, verify:

- [ ] Rules compiled successfully (no syntax errors)
- [ ] Rules deployed to Firebase
- [ ] All collections are covered
- [ ] Helper functions work correctly
- [ ] Admin-only operations are protected
- [ ] User ownership is validated
- [ ] Public data is accessible without auth

## 🔐 Security Best Practices

1. **Always validate user ownership** before allowing writes
2. **Use helper functions** for common checks (DRY principle)
3. **Test edge cases** (missing fields, null values, etc.)
4. **Monitor Firebase Console** for denied requests
5. **Review rules regularly** as your app evolves

## 📚 Additional Resources

- [Firestore Security Rules Documentation](https://firebase.google.com/docs/firestore/security/get-started)
- [Firebase Rules Playground](https://console.firebase.google.com/project/fanverse-27944/firestore/rules)
- [Firebase Emulator Suite](https://firebase.google.com/docs/emulator-suite)

## 🎯 Next Steps

1. Run the automated test script
2. Perform manual testing in your app
3. Monitor Firebase Console for denied requests
4. Adjust rules based on real-world usage patterns
5. Document any custom rules or exceptions

---

*Last Updated: 2025-01-26*

