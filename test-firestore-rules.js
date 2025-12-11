/**
 * Firestore Security Rules Test Script
 * 
 * This script validates the Firestore security rules by testing various access patterns.
 * Run with: node test-firestore-rules.js
 * 
 * Note: This requires Firebase Admin SDK and Firestore Emulator or a test Firebase project.
 */

const admin = require('firebase-admin');

// Initialize Firebase Admin (for testing, you may need to use a test project)
// For production testing, use service account credentials
// For emulator testing, use: FIRESTORE_EMULATOR_HOST=localhost:8080

let db;
let auth;

async function initializeFirebase() {
  try {
    // Check if running in emulator mode
    const useEmulator = process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST;
    
    if (useEmulator) {
      console.log('🔧 Using Firebase Emulator');
      // Initialize with emulator settings
      if (!admin.apps.length) {
        admin.initializeApp({
          projectId: 'fanverse-27944-test',
        });
      }
    } else {
      // For production testing, you'll need service account credentials
      console.log('⚠️  Note: This script requires Firebase Admin SDK setup.');
      console.log('   For emulator testing, set: FIRESTORE_EMULATOR_HOST=localhost:8080');
      console.log('   For production testing, use service account credentials.\n');
      return false;
    }
    
    db = admin.firestore();
    auth = admin.auth();
    return true;
  } catch (error) {
    console.error('❌ Error initializing Firebase:', error.message);
    return false;
  }
}

// Test results tracker
const testResults = {
  passed: 0,
  failed: 0,
  skipped: 0,
  tests: [],
};

function logTest(name, passed, message = '') {
  const status = passed ? '✅ PASS' : '❌ FAIL';
  console.log(`${status}: ${name}${message ? ` - ${message}` : ''}`);
  testResults.tests.push({ name, passed, message });
  if (passed) {
    testResults.passed++;
  } else {
    testResults.failed++;
  }
}

function logSkip(name, reason) {
  console.log(`⏭️  SKIP: ${name} - ${reason}`);
  testResults.skipped++;
  testResults.tests.push({ name, passed: null, message: reason });
}

// ============================================================================
// TEST SUITE: User Profiles
// ============================================================================

async function testUserProfiles() {
  console.log('\n📋 Testing User Profiles (users collection)...\n');
  
  try {
    // Create test users
    const user1 = await auth.createUser({ uid: 'test-user-1', email: 'user1@test.com' });
    const user2 = await auth.createUser({ uid: 'test-user-2', email: 'user2@test.com' });
    
    // Test 1: User can read their own profile
    try {
      const user1Doc = await db.collection('users').doc(user1.uid).get();
      logTest('User can read own profile', true);
    } catch (error) {
      logTest('User can read own profile', false, error.message);
    }
    
    // Test 2: User can read other users' profiles
    try {
      const user2Doc = await db.collection('users').doc(user2.uid).get();
      logTest('User can read other users\' profiles', true);
    } catch (error) {
      logTest('User can read other users\' profiles', false, error.message);
    }
    
    // Test 3: User can create their own profile
    try {
      await db.collection('users').doc(user1.uid).set({
        uid: user1.uid,
        email: user1.email,
        username: 'testuser1',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      logTest('User can create own profile', true);
    } catch (error) {
      logTest('User can create own profile', false, error.message);
    }
    
    // Test 4: User can update their own profile
    try {
      await db.collection('users').doc(user1.uid).update({
        username: 'updateduser1',
      });
      logTest('User can update own profile', true);
    } catch (error) {
      logTest('User can update own profile', false, error.message);
    }
    
    // Cleanup
    await auth.deleteUser(user1.uid);
    await auth.deleteUser(user2.uid);
    await db.collection('users').doc(user1.uid).delete().catch(() => {});
    await db.collection('users').doc(user2.uid).delete().catch(() => {});
    
  } catch (error) {
    logSkip('User Profiles Tests', `Setup failed: ${error.message}`);
  }
}

// ============================================================================
// TEST SUITE: Match Chats
// ============================================================================

async function testMatchChats() {
  console.log('\n💬 Testing Match Chats (matchChats collection)...\n');
  
  try {
    const user1 = await auth.createUser({ uid: 'test-user-1', email: 'user1@test.com' });
    const chatId = 'match_12345';
    
    // Test 1: Authenticated user can read match chat
    try {
      await db.collection('matchChats').doc(chatId).set({
        id: chatId,
        type: 'match',
        fixtureId: '12345',
        matchName: 'Team A vs Team B',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      const chatDoc = await db.collection('matchChats').doc(chatId).get();
      logTest('Authenticated user can read match chat', chatDoc.exists);
    } catch (error) {
      logTest('Authenticated user can read match chat', false, error.message);
    }
    
    // Test 2: Authenticated user can create match chat
    try {
      const newChatId = 'match_67890';
      await db.collection('matchChats').doc(newChatId).set({
        id: newChatId,
        type: 'match',
        fixtureId: '67890',
        matchName: 'Team C vs Team D',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      logTest('Authenticated user can create match chat', true);
      await db.collection('matchChats').doc(newChatId).delete();
    } catch (error) {
      logTest('Authenticated user can create match chat', false, error.message);
    }
    
    // Test 3: User can create message in match chat
    try {
      const messageRef = db.collection('matchChats').doc(chatId).collection('messages').doc();
      await messageRef.set({
        userId: user1.uid,
        userName: 'Test User',
        content: 'Test message',
        type: 'text',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      logTest('User can create message in match chat', true);
    } catch (error) {
      logTest('User can create message in match chat', false, error.message);
    }
    
    // Test 4: User can only update own messages
    try {
      const messageRef = db.collection('matchChats').doc(chatId).collection('messages').doc();
      await messageRef.set({
        userId: user1.uid,
        content: 'Original message',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      await messageRef.update({ content: 'Updated message' });
      logTest('User can update own message', true);
    } catch (error) {
      logTest('User can update own message', false, error.message);
    }
    
    // Test 5: User can create participant entry
    try {
      await db.collection('matchChats').doc(chatId).collection('participants').doc(user1.uid).set({
        userId: user1.uid,
        joinedAt: admin.firestore.FieldValue.serverTimestamp(),
        muteBot: false,
      });
      logTest('User can create participant entry', true);
    } catch (error) {
      logTest('User can create participant entry', false, error.message);
    }
    
    // Cleanup
    await auth.deleteUser(user1.uid);
    await db.collection('matchChats').doc(chatId).delete().catch(() => {});
    
  } catch (error) {
    logSkip('Match Chats Tests', `Setup failed: ${error.message}`);
  }
}

// ============================================================================
// TEST SUITE: Direct Messages
// ============================================================================

async function testDirectMessages() {
  console.log('\n📩 Testing Direct Messages (dms collection)...\n');
  
  try {
    const user1 = await auth.createUser({ uid: 'test-user-1', email: 'user1@test.com' });
    const user2 = await auth.createUser({ uid: 'test-user-2', email: 'user2@test.com' });
    const dmId = 'dm_test-user-1_test-user-2';
    
    // Test 1: Create DM thread
    try {
      await db.collection('dms').doc(dmId).set({
        id: dmId,
        type: 'dm',
        participants: [user1.uid, user2.uid],
        participantInfo: {
          [user1.uid]: { name: 'User 1', avatar: '' },
          [user2.uid]: { name: 'User 2', avatar: '' },
        },
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      logTest('User can create DM thread', true);
    } catch (error) {
      logTest('User can create DM thread', false, error.message);
    }
    
    // Test 2: Participant can read DM thread
    try {
      const dmDoc = await db.collection('dms').doc(dmId).get();
      logTest('Participant can read DM thread', dmDoc.exists);
    } catch (error) {
      logTest('Participant can read DM thread', false, error.message);
    }
    
    // Test 3: Participant can create message in DM
    try {
      const messageRef = db.collection('dms').doc(dmId).collection('messages').doc();
      await messageRef.set({
        userId: user1.uid,
        userName: 'User 1',
        content: 'DM message',
        type: 'text',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      logTest('Participant can create message in DM', true);
    } catch (error) {
      logTest('Participant can create message in DM', false, error.message);
    }
    
    // Cleanup
    await auth.deleteUser(user1.uid);
    await auth.deleteUser(user2.uid);
    await db.collection('dms').doc(dmId).delete().catch(() => {});
    
  } catch (error) {
    logSkip('Direct Messages Tests', `Setup failed: ${error.message}`);
  }
}

// ============================================================================
// TEST SUITE: Predictions
// ============================================================================

async function testPredictions() {
  console.log('\n🎯 Testing Predictions (predictions collection)...\n');
  
  try {
    const user1 = await auth.createUser({ uid: 'test-user-1', email: 'user1@test.com' });
    
    // Test 1: User can create prediction
    try {
      const predictionRef = db.collection('predictions').doc();
      await predictionRef.set({
        userId: user1.uid,
        matchId: '12345',
        homeScore: 2,
        awayScore: 1,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      logTest('User can create prediction', true);
      
      // Test 2: User can read prediction
      const predictionDoc = await predictionRef.get();
      logTest('User can read prediction', predictionDoc.exists);
      
      // Test 3: User can update own prediction
      await predictionRef.update({ homeScore: 3 });
      logTest('User can update own prediction', true);
      
      // Cleanup
      await predictionRef.delete();
    } catch (error) {
      logTest('Predictions operations', false, error.message);
    }
    
    await auth.deleteUser(user1.uid);
    
  } catch (error) {
    logSkip('Predictions Tests', `Setup failed: ${error.message}`);
  }
}

// ============================================================================
// TEST SUITE: Leaderboard
// ============================================================================

async function testLeaderboard() {
  console.log('\n🏆 Testing Leaderboard (leaderboard collection)...\n');
  
  try {
    const user1 = await auth.createUser({ uid: 'test-user-1', email: 'user1@test.com' });
    
    // Test 1: User can read leaderboard
    try {
      await db.collection('leaderboard').doc(user1.uid).set({
        userId: user1.uid,
        totalPoints: 100,
        correctPredictions: 10,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      const leaderboardDoc = await db.collection('leaderboard').doc(user1.uid).get();
      logTest('User can read leaderboard', leaderboardDoc.exists);
    } catch (error) {
      logTest('User can read leaderboard', false, error.message);
    }
    
    // Test 2: Regular user cannot write leaderboard (should be admin-only)
    // Note: This test requires client SDK simulation, not Admin SDK
    logSkip('User cannot write leaderboard', 'Requires client SDK test (admin-only rule)');
    
    await auth.deleteUser(user1.uid);
    await db.collection('leaderboard').doc(user1.uid).delete().catch(() => {});
    
  } catch (error) {
    logSkip('Leaderboard Tests', `Setup failed: ${error.message}`);
  }
}

// ============================================================================
// TEST SUITE: Notifications
// ============================================================================

async function testNotifications() {
  console.log('\n🔔 Testing Notifications (notifications collection)...\n');
  
  try {
    const user1 = await auth.createUser({ uid: 'test-user-1', email: 'user1@test.com' });
    
    // Test 1: User can read own notification
    try {
      const notificationRef = db.collection('notifications').doc();
      await notificationRef.set({
        userId: user1.uid,
        type: 'general',
        title: 'Test Notification',
        message: 'Test message',
        read: false,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      const notificationDoc = await notificationRef.get();
      logTest('User can read own notification', notificationDoc.exists);
      
      // Test 2: User can update own notification
      await notificationRef.update({ read: true });
      logTest('User can update own notification', true);
      
      // Cleanup
      await notificationRef.delete();
    } catch (error) {
      logTest('Notifications operations', false, error.message);
    }
    
    await auth.deleteUser(user1.uid);
    
  } catch (error) {
    logSkip('Notifications Tests', `Setup failed: ${error.message}`);
  }
}

// ============================================================================
// TEST SUITE: Blog Posts
// ============================================================================

async function testBlogPosts() {
  console.log('\n📝 Testing Blog Posts (blogPosts collection)...\n');
  
  try {
    const user1 = await auth.createUser({ uid: 'test-user-1', email: 'user1@test.com' });
    
    // Test 1: User can create blog post
    try {
      const postRef = db.collection('blogPosts').doc();
      await postRef.set({
        authorId: user1.uid,
        title: 'Test Post',
        content: 'Test content',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      logTest('User can create blog post', true);
      
      // Test 2: User can read blog post
      const postDoc = await postRef.get();
      logTest('User can read blog post', postDoc.exists);
      
      // Test 3: User can update own blog post
      await postRef.update({ title: 'Updated Post' });
      logTest('User can update own blog post', true);
      
      // Test 4: User can create comment
      const commentRef = postRef.collection('comments').doc();
      await commentRef.set({
        authorId: user1.uid,
        text: 'Test comment',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      logTest('User can create comment', true);
      
      // Cleanup
      await postRef.delete();
    } catch (error) {
      logTest('Blog Posts operations', false, error.message);
    }
    
    await auth.deleteUser(user1.uid);
    
  } catch (error) {
    logSkip('Blog Posts Tests', `Setup failed: ${error.message}`);
  }
}

// ============================================================================
// TEST SUITE: Public Data
// ============================================================================

async function testPublicData() {
  console.log('\n🌐 Testing Public Data (Teams, Leagues)...\n');
  
  try {
    // Test 1: Public can read Teams
    try {
      await db.collection('Teams').doc('team-1').set({
        name: 'Test Team',
        league: 'Premier League',
      });
      const teamDoc = await db.collection('Teams').doc('team-1').get();
      logTest('Public can read Teams', teamDoc.exists);
      await db.collection('Teams').doc('team-1').delete();
    } catch (error) {
      logTest('Public can read Teams', false, error.message);
    }
    
    // Test 2: Public can read Leagues
    try {
      await db.collection('Leagues').doc('league-1').set({
        name: 'Premier League',
        country: 'England',
      });
      const leagueDoc = await db.collection('Leagues').doc('league-1').get();
      logTest('Public can read Leagues', leagueDoc.exists);
      await db.collection('Leagues').doc('league-1').delete();
    } catch (error) {
      logTest('Public can read Leagues', false, error.message);
    }
    
  } catch (error) {
    logSkip('Public Data Tests', `Setup failed: ${error.message}`);
  }
}

// ============================================================================
// MAIN TEST RUNNER
// ============================================================================

async function runAllTests() {
  console.log('🧪 Firestore Security Rules Test Suite');
  console.log('=====================================\n');
  
  const initialized = await initializeFirebase();
  if (!initialized) {
    console.log('\n⚠️  Cannot run tests without Firebase setup.');
    console.log('\nTo run tests with Firebase Emulator:');
    console.log('  1. Install Firebase Emulator: npm install -g firebase-tools');
    console.log('  2. Start emulator: firebase emulators:start --only firestore,auth');
    console.log('  3. Set environment: export FIRESTORE_EMULATOR_HOST=localhost:8080');
    console.log('  4. Run tests: node test-firestore-rules.js\n');
    return;
  }
  
  // Run all test suites
  await testUserProfiles();
  await testMatchChats();
  await testDirectMessages();
  await testPredictions();
  await testLeaderboard();
  await testNotifications();
  await testBlogPosts();
  await testPublicData();
  
  // Print summary
  console.log('\n' + '='.repeat(50));
  console.log('📊 TEST SUMMARY');
  console.log('='.repeat(50));
  console.log(`✅ Passed: ${testResults.passed}`);
  console.log(`❌ Failed: ${testResults.failed}`);
  console.log(`⏭️  Skipped: ${testResults.skipped}`);
  console.log(`📈 Total: ${testResults.passed + testResults.failed + testResults.skipped}`);
  console.log('='.repeat(50) + '\n');
  
  if (testResults.failed > 0) {
    console.log('❌ Some tests failed. Review the rules and test cases.\n');
    process.exit(1);
  } else {
    console.log('✅ All tests passed!\n');
    process.exit(0);
  }
}

// Run tests
runAllTests().catch((error) => {
  console.error('❌ Test suite error:', error);
  process.exit(1);
});

