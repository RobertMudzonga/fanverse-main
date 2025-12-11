# Admin Custom Claims Setup Guide

This guide explains how to set up and manage admin users in Firebase Authentication using custom claims.

## 🔐 What are Custom Claims?

Custom claims are key-value pairs stored in a user's ID token that can be used to control access in Firestore Security Rules. The `admin: true` claim allows users to perform admin-only operations.

## 📋 Setup Methods

### Method 1: Firebase Console (One-Time Setup)

1. **Go to Firebase Console**: https://console.firebase.google.com/project/fanverse-27944/authentication/users
2. **Select a user** you want to make admin
3. **Click "Add custom claim"**
4. **Enter**:
   - Key: `admin`
   - Value: `true`
5. **Save**

⚠️ **Note**: This method is manual and not scalable. Use Cloud Functions for production.

---

### Method 2: Cloud Functions (Recommended)

Create a Cloud Function to manage admin claims programmatically.

#### Step 1: Create Admin Management Function

Create `functions/src/admin.ts` (or `.js`):

```typescript
import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

/**
 * Set admin custom claim for a user
 * 
 * Usage (from Firebase Console or Admin SDK):
 * - Call this function with the target user's UID
 * - Only existing admins can create new admins
 * 
 * Security: This function should be protected and only callable by existing admins
 */
export const setAdminClaim = functions.https.onCall(async (data, context) => {
  // Verify the caller is an admin
  if (!context.auth || !context.auth.token.admin) {
    throw new functions.https.HttpsError(
      'permission-denied',
      'Only admins can set admin claims'
    );
  }

  const { uid, isAdmin } = data;

  if (!uid || typeof isAdmin !== 'boolean') {
    throw new functions.https.HttpsError(
      'invalid-argument',
      'uid and isAdmin (boolean) are required'
    );
  }

  try {
    // Set custom claim
    await admin.auth().setCustomUserClaims(uid, { admin: isAdmin });

    // Optionally update user document in Firestore
    await admin.firestore().collection('users').doc(uid).update({
      role: isAdmin ? 'admin' : 'user',
      adminClaimSetAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return {
      success: true,
      message: `User ${uid} ${isAdmin ? 'promoted to' : 'removed from'} admin`,
    };
  } catch (error: any) {
    throw new functions.https.HttpsError(
      'internal',
      `Error setting admin claim: ${error.message}`
    );
  }
});
```

#### Step 2: Deploy the Function

```bash
cd functions
npm install firebase-functions firebase-admin
npm run build  # If using TypeScript
firebase deploy --only functions:setAdminClaim
```

#### Step 3: Call from Client or Admin SDK

**From Client (with admin user logged in):**
```javascript
import { getFunctions, httpsCallable } from 'firebase/functions';

const functions = getFunctions();
const setAdminClaim = httpsCallable(functions, 'setAdminClaim');

// Promote user to admin
await setAdminClaim({ uid: 'target-user-uid', isAdmin: true });

// Remove admin
await setAdminClaim({ uid: 'target-user-uid', isAdmin: false });
```

**From Admin SDK (Server/Backend):**
```javascript
const admin = require('firebase-admin');

// Set admin claim directly
await admin.auth().setCustomUserClaims('user-uid', { admin: true });
```

---

### Method 3: Admin Script (Development/One-Time)

Create `scripts/setAdmin.js`:

```javascript
/**
 * One-time script to set admin custom claim
 * Run with: node scripts/setAdmin.js <user-email-or-uid>
 * 
 * Requires: GOOGLE_APPLICATION_CREDENTIALS environment variable
 * or service account key file
 */

const admin = require('firebase-admin');
const path = require('path');

// Initialize Admin SDK
// Option 1: Use service account key file
const serviceAccount = require('../path/to/serviceAccountKey.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

// Option 2: Use environment variable (recommended)
// admin.initializeApp();

async function setAdmin(userIdentifier) {
  try {
    let user;
    
    // Try to get user by email first, then by UID
    try {
      user = await admin.auth().getUserByEmail(userIdentifier);
    } catch (error) {
      user = await admin.auth().getUser(userIdentifier);
    }

    // Set admin custom claim
    await admin.auth().setCustomUserClaims(user.uid, { admin: true });

    // Update user document in Firestore
    await admin.firestore().collection('users').doc(user.uid).update({
      role: 'admin',
      adminClaimSetAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    console.log(`✅ Successfully set admin claim for user: ${user.email} (${user.uid})`);
    console.log(`   User must sign out and sign in again for changes to take effect.`);
  } catch (error) {
    console.error('❌ Error setting admin claim:', error.message);
    process.exit(1);
  }
}

// Get user identifier from command line
const userIdentifier = process.argv[2];

if (!userIdentifier) {
  console.error('Usage: node scripts/setAdmin.js <user-email-or-uid>');
  process.exit(1);
}

setAdmin(userIdentifier);
```

**Usage:**
```bash
# Install firebase-admin if not already installed
npm install firebase-admin --save-dev

# Set admin claim
node scripts/setAdmin.js user@example.com
# or
node scripts/setAdmin.js user-uid-here
```

---

## 🔄 Token Refresh

**Important**: After setting a custom claim, users must:
1. **Sign out** of the app
2. **Sign in again** to get a new ID token with the updated claims

The token refresh happens automatically on next sign-in, but you can force it:

```javascript
import { getAuth } from 'firebase/auth';

const auth = getAuth();
await auth.currentUser?.getIdToken(true); // Force refresh
```

---

## 🛡️ Security Best Practices

### 1. **Protect Admin Functions**
- Only allow existing admins to create new admins
- Log all admin claim changes
- Use Cloud Functions with proper authentication

### 2. **Audit Trail**
Create a collection to track admin changes:

```javascript
await admin.firestore().collection('adminAuditLog').add({
  action: 'setAdminClaim',
  targetUserId: uid,
  isAdmin: true,
  performedBy: context.auth.uid,
  performedAt: admin.firestore.FieldValue.serverTimestamp(),
  reason: data.reason || 'No reason provided',
});
```

### 3. **Limit Admin Access**
- Use the principle of least privilege
- Regularly review admin users
- Remove admin access when no longer needed

### 4. **Environment-Specific Admins**
Consider different admin lists for development vs production:

```javascript
const isProduction = process.env.NODE_ENV === 'production';
const adminEmails = isProduction 
  ? ['admin1@fanverse.com', 'admin2@fanverse.com']
  : ['dev@fanverse.com'];
```

---

## 🧪 Testing Admin Claims

### Test in Firestore Rules Playground

1. Go to: https://console.firebase.google.com/project/fanverse-27944/firestore/rules
2. Click "Rules Playground"
3. Set up a test:
   - **Location**: `leaderboard/user123`
   - **Authenticated**: Yes
   - **User ID**: `admin-user-uid`
   - **Custom Claims**: `{ "admin": true }`
   - **Operation**: Write
4. Click "Run" - should pass ✅

### Test in Code

```javascript
// Check if current user is admin
import { getAuth } from 'firebase/auth';

const auth = getAuth();
const idTokenResult = await auth.currentUser?.getIdTokenResult();

if (idTokenResult?.claims.admin === true) {
  console.log('User is admin');
} else {
  console.log('User is not admin');
}
```

---

## 📊 Admin Management Dashboard (Optional)

Create a simple admin panel to manage admins:

```javascript
// app/(admin)/AdminPanel.js
import { useState, useEffect } from 'react';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { useAuth } from '../src/context/AuthContext';

export default function AdminPanel() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  const setAdminClaim = httpsCallable(getFunctions(), 'setAdminClaim');

  const toggleAdmin = async (targetUid, isAdmin) => {
    try {
      setLoading(true);
      await setAdminClaim({ uid: targetUid, isAdmin });
      // Refresh user list
      loadUsers();
      alert(`User ${isAdmin ? 'promoted to' : 'removed from'} admin`);
    } catch (error) {
      alert(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // ... rest of component
}
```

---

## 🔍 Verification

### Check if User is Admin

**In Firestore Rules:**
```javascript
function isAdmin() {
  return isAuthenticated() && request.auth.token.admin == true;
}
```

**In Client Code:**
```javascript
const idTokenResult = await auth.currentUser?.getIdTokenResult();
const isAdmin = idTokenResult?.claims?.admin === true;
```

**In Cloud Functions:**
```javascript
if (context.auth?.token.admin === true) {
  // User is admin
}
```

---

## 📝 Summary

1. **Development**: Use Firebase Console or admin script
2. **Production**: Use Cloud Functions with proper authentication
3. **Security**: Only allow existing admins to create new admins
4. **Audit**: Log all admin changes
5. **Refresh**: Users must sign out/in after claim changes

---

*Last Updated: 2025-01-26*

