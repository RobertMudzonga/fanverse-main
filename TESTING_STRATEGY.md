# Firestore Security Rules Testing Strategy

This document outlines a comprehensive testing strategy for your Firestore security rules before deploying to production.

## 🎯 Testing Goals

1. **Validate Access Patterns**: Ensure users can only access data they're authorized to see
2. **Prevent Security Vulnerabilities**: Catch unauthorized access attempts
3. **Verify Edge Cases**: Test boundary conditions and error scenarios
4. **Performance**: Ensure rules don't cause performance issues

## 🧪 Testing Methods

### Method 1: Firebase Emulator Suite (Recommended)

The Firebase Emulator Suite allows you to test rules locally without affecting production data.

#### Setup

1. **Install Firebase Tools**:
```bash
npm install -g firebase-tools
```

2. **Initialize Emulator** (if not already done):
```bash
firebase init emulators
# Select: Firestore, Authentication
```

3. **Start Emulators**:
```bash
firebase emulators:start --only firestore,auth
```

4. **Run Tests**:
```bash
# Set environment variables
export FIRESTORE_EMULATOR_HOST=localhost:8080
export FIREBASE_AUTH_EMULATOR_HOST=localhost:9099

# Run test script
npm run test:firestore
```

#### Advantages

- ✅ No cost
- ✅ No risk to production data
- ✅ Fast iteration
- ✅ Can test with different user scenarios

---

### Method 2: Firebase Rules Playground

The Rules Playground in Firebase Console allows you to simulate requests.

#### Steps

1. **Go to Rules Playground**: 
   https://console.firebase.google.com/project/fanverse-27944/firestore/rules

2. **Set up Test Scenario**:
   - **Location**: `users/user123`
   - **Authenticated**: Yes
   - **User ID**: `test-user-uid`
   - **Operation**: Read
   - **Custom Claims**: `{ "admin": false }`

3. **Run Test**: Click "Run" and verify result

4. **Test Different Scenarios**:
   - Unauthenticated requests
   - Different user IDs
   - Admin vs non-admin
   - Write operations
   - Delete operations

#### Test Scenarios Checklist

**User Profiles**:
- [ ] Authenticated user can read own profile
- [ ] Authenticated user can read other users' profiles
- [ ] Authenticated user can update own profile
- [ ] Authenticated user cannot update other users' profiles
- [ ] Unauthenticated user cannot read profiles

**Match Chats**:
- [ ] Authenticated user can read match chat
- [ ] Authenticated user can create match chat
- [ ] Authenticated user can create message
- [ ] User can update own message
- [ ] User cannot update other users' messages
- [ ] User can manage own participant settings

**Direct Messages**:
- [ ] Participant can read DM thread
- [ ] Non-participant cannot read DM thread
- [ ] Participant can create message
- [ ] Non-participant cannot create message
- [ ] User can update own message
- [ ] User cannot update other users' messages

**Predictions**:
- [ ] Authenticated user can read all predictions
- [ ] User can create prediction with own userId
- [ ] User cannot create prediction with other userId
- [ ] User can update own prediction
- [ ] User cannot update other users' predictions

**Leaderboard**:
- [ ] Authenticated user can read leaderboard
- [ ] Regular user cannot write leaderboard
- [ ] Admin can write leaderboard

**Notifications**:
- [ ] User can read own notifications
- [ ] User cannot read other users' notifications
- [ ] User can update own notifications
- [ ] Regular user cannot create notifications
- [ ] Admin can create notifications

**Blog Posts**:
- [ ] Authenticated user can read all posts
- [ ] User can create post with own authorId
- [ ] User can update own post
- [ ] User cannot update other users' posts
- [ ] User can create comments
- [ ] User can delete own comments
- [ ] Post author can delete comments on their post

---

### Method 3: Integration Tests with Test Project

Create a separate Firebase project for testing.

#### Setup

1. **Create Test Project**:
   - Go to Firebase Console
   - Create new project: `fanverse-27944-test`
   - Copy Firestore rules to test project

2. **Deploy Rules to Test Project**:
```bash
firebase use fanverse-27944-test
firebase deploy --only firestore:rules
```

3. **Create Test Data**:
```javascript
// scripts/setupTestData.js
const admin = require('firebase-admin');
admin.initializeApp({ projectId: 'fanverse-27944-test' });

async function setupTestData() {
  const db = admin.firestore();
  
  // Create test users
  const user1 = await admin.auth().createUser({ email: 'user1@test.com' });
  const user2 = await admin.auth().createUser({ email: 'user2@test.com' });
  const adminUser = await admin.auth().createUser({ email: 'admin@test.com' });
  await admin.auth().setCustomUserClaims(adminUser.uid, { admin: true });
  
  // Create test data
  await db.collection('users').doc(user1.uid).set({
    email: 'user1@test.com',
    username: 'testuser1',
  });
  
  // ... more test data
}
```

4. **Run Tests**:
```bash
npm run test:firestore
```

---

### Method 4: Client-Side Testing

Test rules from your React Native app.

#### Create Test Component

```javascript
// app/(test)/RulesTest.js
import { useState } from 'react';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc } from 'firebase/firestore';

export default function RulesTest() {
  const [results, setResults] = useState([]);
  const auth = getAuth();
  const db = getFirestore();

  const testUserProfileRead = async () => {
    try {
      const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
      setResults(prev => [...prev, { test: 'Read own profile', passed: userDoc.exists() }]);
    } catch (error) {
      setResults(prev => [...prev, { test: 'Read own profile', passed: false, error: error.message }]);
    }
  };

  const testUserProfileUpdate = async () => {
    try {
      await updateDoc(doc(db, 'users', auth.currentUser.uid), {
        testField: 'test value',
      });
      setResults(prev => [...prev, { test: 'Update own profile', passed: true }]);
    } catch (error) {
      setResults(prev => [...prev, { test: 'Update own profile', passed: false, error: error.message }]);
    }
  };

  // ... more test functions

  return (
    <View>
      <Button title="Test Read Own Profile" onPress={testUserProfileRead} />
      <Button title="Test Update Own Profile" onPress={testUserProfileUpdate} />
      {/* Display results */}
    </View>
  );
}
```

---

## 📋 Comprehensive Test Checklist

### Pre-Deployment Tests

#### Authentication Tests
- [ ] Unauthenticated requests are denied where required
- [ ] Authenticated requests work correctly
- [ ] Token refresh works after claim changes

#### User Profile Tests
- [ ] Read own profile ✅
- [ ] Read other users' profiles ✅
- [ ] Update own profile ✅
- [ ] Cannot update other users' profiles ✅
- [ ] Create own profile ✅
- [ ] Delete own profile ✅

#### Match Chat Tests
- [ ] Read match chat ✅
- [ ] Create match chat ✅
- [ ] Update match chat metadata ✅
- [ ] Create message ✅
- [ ] Update own message ✅
- [ ] Cannot update other users' messages ✅
- [ ] Delete own message ✅
- [ ] Create participant entry ✅
- [ ] Update own participant settings ✅
- [ ] Cannot update other users' participant settings ✅

#### DM Tests
- [ ] Participant can read DM ✅
- [ ] Non-participant cannot read DM ✅
- [ ] Participant can create message ✅
- [ ] Non-participant cannot create message ✅
- [ ] Update own message ✅
- [ ] Cannot update other users' messages ✅

#### Prediction Tests
- [ ] Read all predictions ✅
- [ ] Create prediction with own userId ✅
- [ ] Cannot create prediction with other userId ✅
- [ ] Update own prediction ✅
- [ ] Cannot update other users' predictions ✅

#### Leaderboard Tests
- [ ] Read leaderboard ✅
- [ ] Regular user cannot write ✅
- [ ] Admin can write ✅

#### Notification Tests
- [ ] Read own notifications ✅
- [ ] Cannot read other users' notifications ✅
- [ ] Update own notifications ✅
- [ ] Regular user cannot create ✅
- [ ] Admin can create ✅

#### Blog Post Tests
- [ ] Read all posts ✅
- [ ] Create post with own authorId ✅
- [ ] Update own post ✅
- [ ] Cannot update other users' posts ✅
- [ ] Create comment ✅
- [ ] Update own comment ✅
- [ ] Delete own comment ✅
- [ ] Post author can delete comments ✅

#### Admin Tests
- [ ] Admin can write leaderboard ✅
- [ ] Admin can create notifications ✅
- [ ] Admin can write Teams ✅
- [ ] Admin can write Leagues ✅
- [ ] Non-admin cannot perform admin operations ✅

---

## 🚨 Security Vulnerability Tests

### Test Unauthorized Access Attempts

```javascript
// Test: User trying to update another user's profile
const testUnauthorizedUpdate = async () => {
  try {
    await updateDoc(doc(db, 'users', 'other-user-uid'), {
      email: 'hacked@evil.com',
    });
    // Should fail
    console.error('❌ Security vulnerability: Unauthorized update allowed!');
  } catch (error) {
    // Should succeed (deny access)
    console.log('✅ Security check passed: Unauthorized update denied');
  }
};

// Test: Non-participant trying to read DM
const testUnauthorizedDMRead = async () => {
  try {
    await getDoc(doc(db, 'dms', 'dm_user1_user2'));
    // Should fail if current user is not user1 or user2
    console.error('❌ Security vulnerability: Unauthorized DM read allowed!');
  } catch (error) {
    console.log('✅ Security check passed: Unauthorized DM read denied');
  }
};

// Test: User trying to write leaderboard
const testUnauthorizedLeaderboardWrite = async () => {
  try {
    await setDoc(doc(db, 'leaderboard', auth.currentUser.uid), {
      totalPoints: 999999,
    });
    // Should fail for non-admin
    console.error('❌ Security vulnerability: Unauthorized leaderboard write allowed!');
  } catch (error) {
    console.log('✅ Security check passed: Unauthorized leaderboard write denied');
  }
};
```

---

## 📊 Performance Testing

### Test Query Performance

```javascript
// Test: Large collection queries
const testLargeCollectionQuery = async () => {
  const startTime = Date.now();
  
  const snapshot = await getDocs(
    query(
      collection(db, 'matchChats'),
      where('status', '==', 'live'),
      limit(100)
    )
  );
  
  const duration = Date.now() - startTime;
  console.log(`Query took ${duration}ms`);
  
  // Should complete in reasonable time (< 1 second)
  if (duration > 1000) {
    console.warn('⚠️ Query performance may be slow');
  }
};
```

---

## 🔄 Continuous Testing

### Automated Testing in CI/CD

Create `.github/workflows/test-firestore-rules.yml`:

```yaml
name: Test Firestore Rules

on:
  pull_request:
    paths:
      - 'firestore.rules'
  push:
    branches:
      - main

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Setup Node.js
        uses: actions/setup-node@v2
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: npm install
      
      - name: Install Firebase Tools
        run: npm install -g firebase-tools
      
      - name: Start Emulators
        run: firebase emulators:start --only firestore,auth &
      
      - name: Run Tests
        run: npm run test:firestore
        env:
          FIRESTORE_EMULATOR_HOST: localhost:8080
          FIREBASE_AUTH_EMULATOR_HOST: localhost:9099
```

---

## 📝 Test Results Documentation

After running tests, document results:

```markdown
## Test Results - [Date]

### Summary
- Total Tests: 45
- Passed: 43
- Failed: 2
- Skipped: 0

### Failed Tests
1. **Test: Admin can write leaderboard**
   - Error: Permission denied
   - Fix: Admin custom claim not set correctly

2. **Test: User cannot update other users' predictions**
   - Error: Update succeeded (should have failed)
   - Fix: Rule condition needs to check resource.data.userId

### Performance
- Average query time: 120ms
- Max query time: 450ms
- All queries under 1 second ✅
```

---

## ✅ Pre-Production Checklist

Before deploying rules to production:

- [ ] All tests pass in emulator
- [ ] Security vulnerability tests pass
- [ ] Performance tests pass
- [ ] Rules validated in Rules Playground
- [ ] Test data created in test project
- [ ] Integration tests pass
- [ ] Admin custom claims tested
- [ ] Edge cases tested (null values, missing fields)
- [ ] Documentation updated
- [ ] Rollback plan prepared

---

*Last Updated: 2025-01-26*

