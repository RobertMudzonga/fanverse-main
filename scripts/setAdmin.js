/**
 * Set Admin Custom Claim Script
 * 
 * Usage: node scripts/setAdmin.js <user-email-or-uid> [admin-state]
 * 
 * Examples:
 *   node scripts/setAdmin.js user@example.com true
 *   node scripts/setAdmin.js user-uid-here false
 * 
 * Requires:
 *   - Firebase Admin SDK installed: npm install firebase-admin
 *   - Service account key file or GOOGLE_APPLICATION_CREDENTIALS env var
 *   - Or run from Firebase Cloud Functions environment
 */

const admin = require('firebase-admin');
const path = require('path');

// Initialize Firebase Admin SDK
// Option 1: Use service account key file
let initialized = false;

try {
  // Try to use service account key if provided
  const serviceAccountPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || 
                            path.join(__dirname, '../serviceAccountKey.json');
  
  try {
    const serviceAccount = require(serviceAccountPath);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId: 'fanverse-27944',
    });
    initialized = true;
    console.log('✅ Initialized with service account key');
  } catch (error) {
    // Option 2: Use default credentials (if running in Firebase environment)
    admin.initializeApp({
      projectId: 'fanverse-27944',
    });
    initialized = true;
    console.log('✅ Initialized with default credentials');
  }
} catch (error) {
  console.error('❌ Error initializing Firebase Admin:', error.message);
  console.error('\nPlease provide one of:');
  console.error('  1. Service account key file at: serviceAccountKey.json');
  console.error('  2. GOOGLE_APPLICATION_CREDENTIALS environment variable');
  console.error('  3. Run from Firebase Cloud Functions environment\n');
  process.exit(1);
}

/**
 * Set admin custom claim for a user
 */
async function setAdminClaim(userIdentifier, isAdmin) {
  try {
    let user;
    
    // Try to get user by email first, then by UID
    if (userIdentifier.includes('@')) {
      try {
        user = await admin.auth().getUserByEmail(userIdentifier);
        console.log(`📧 Found user by email: ${user.email} (${user.uid})`);
      } catch (error) {
        throw new Error(`User not found with email: ${userIdentifier}`);
      }
    } else {
      try {
        user = await admin.auth().getUser(userIdentifier);
        console.log(`👤 Found user by UID: ${user.email || userIdentifier} (${user.uid})`);
      } catch (error) {
        throw new Error(`User not found with UID: ${userIdentifier}`);
      }
    }

    // Set admin custom claim
    await admin.auth().setCustomUserClaims(user.uid, { admin: isAdmin });

    // Update user document in Firestore
    const userRef = admin.firestore().collection('users').doc(user.uid);
    const userDoc = await userRef.get();
    
    if (userDoc.exists) {
      await userRef.update({
        role: isAdmin ? 'admin' : 'user',
        adminClaimSetAt: admin.firestore.FieldValue.serverTimestamp(),
        adminClaimSetBy: 'script',
      });
    } else {
      // Create user document if it doesn't exist
      await userRef.set({
        uid: user.uid,
        email: user.email,
        username: user.displayName || user.email?.split('@')[0] || 'User',
        role: isAdmin ? 'admin' : 'user',
        adminClaimSetAt: admin.firestore.FieldValue.serverTimestamp(),
        adminClaimSetBy: 'script',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }

    // Log admin change
    await admin.firestore().collection('adminAuditLog').add({
      action: 'setAdminClaim',
      targetUserId: user.uid,
      targetUserEmail: user.email,
      isAdmin: isAdmin,
      performedBy: 'script',
      performedAt: admin.firestore.FieldValue.serverTimestamp(),
      reason: 'Manual script execution',
    });

    console.log(`\n✅ Successfully ${isAdmin ? 'promoted' : 'removed'} admin claim for:`);
    console.log(`   User: ${user.email || user.uid}`);
    console.log(`   UID: ${user.uid}`);
    console.log(`   Admin Status: ${isAdmin ? 'ADMIN' : 'USER'}`);
    console.log(`\n⚠️  IMPORTANT: User must sign out and sign in again for changes to take effect.`);
    
    return { success: true, user: { uid: user.uid, email: user.email, isAdmin } };
  } catch (error) {
    console.error(`\n❌ Error setting admin claim: ${error.message}`);
    throw error;
  }
}

/**
 * List all admin users
 */
async function listAdmins() {
  try {
    console.log('\n🔍 Fetching admin users...\n');
    
    // Get all users (this is expensive, consider pagination for large user bases)
    const listUsersResult = await admin.auth().listUsers(1000);
    const admins = [];

    for (const userRecord of listUsersResult.users) {
      if (userRecord.customClaims?.admin === true) {
        admins.push({
          uid: userRecord.uid,
          email: userRecord.email,
          displayName: userRecord.displayName,
        });
      }
    }

    if (admins.length === 0) {
      console.log('📭 No admin users found.\n');
    } else {
      console.log(`👥 Found ${admins.length} admin user(s):\n`);
      admins.forEach((admin, index) => {
        console.log(`   ${index + 1}. ${admin.email || admin.uid}`);
        console.log(`      UID: ${admin.uid}`);
        if (admin.displayName) {
          console.log(`      Name: ${admin.displayName}`);
        }
        console.log('');
      });
    }

    return admins;
  } catch (error) {
    console.error(`❌ Error listing admins: ${error.message}`);
    throw error;
  }
}

// Main execution
async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    console.log('📋 Admin Management Script');
    console.log('==========================\n');
    console.log('Usage:');
    console.log('  node scripts/setAdmin.js <user-email-or-uid> [admin-state]');
    console.log('  node scripts/setAdmin.js --list\n');
    console.log('Examples:');
    console.log('  node scripts/setAdmin.js user@example.com true    # Promote to admin');
    console.log('  node scripts/setAdmin.js user-uid-here false      # Remove admin');
    console.log('  node scripts/setAdmin.js --list                    # List all admins\n');
    process.exit(0);
  }

  if (args[0] === '--list' || args[0] === '-l') {
    await listAdmins();
    process.exit(0);
  }

  const userIdentifier = args[0];
  const isAdmin = args[1] !== undefined ? args[1] === 'true' : true; // Default to true if not specified

  if (!userIdentifier) {
    console.error('❌ Error: User identifier (email or UID) is required');
    process.exit(1);
  }

  try {
    await setAdminClaim(userIdentifier, isAdmin);
    console.log('\n✅ Done!\n');
    process.exit(0);
  } catch (error) {
    console.error(`\n❌ Failed: ${error.message}\n`);
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

module.exports = { setAdminClaim, listAdmins };

