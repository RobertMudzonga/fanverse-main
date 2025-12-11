/**
 * Firebase Configuration
 * Centralized Firebase setup with offline persistence and proper React Native compatibility
 */

import { initializeApp, getApp, getApps } from "firebase/app";
import { initializeAuth, getReactNativePersistence, getAuth } from "firebase/auth";
import { initializeFirestore, getFirestore, enableIndexedDbPersistence, CACHE_SIZE_UNLIMITED, onSnapshotsInSync } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Firebase project configuration
const firebaseConfig = {
  apiKey: "AIzaSyBHTSXhc07QIirKESU9m0QIQs62L0JsHag",
  authDomain: "fanverse-27944.firebaseapp.com",
  projectId: "fanverse-27944",
  storageBucket: "fanverse-27944.firebasestorage.app",
  messagingSenderId: "118677372865",
  appId: "1:118677372865:web:e767dd91f440ee5fd93940",
};

// Initialize Firebase App (singleton pattern)
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// ===================================================================
// AUTHENTICATION SETUP
// ===================================================================
// Initialize Auth with platform-specific persistence
// Web uses browser persistence, React Native uses AsyncStorage
let auth;
try {
  // On web, use default browser persistence (no need for getReactNativePersistence)
  // On React Native, use AsyncStorage persistence
  if (Platform.OS === 'web') {
    // Web: Use default getAuth (browser handles persistence automatically)
    auth = getAuth(app);
    console.log('✅ Firebase Auth initialized (web - browser persistence)');
  } else {
    // React Native: Use AsyncStorage persistence
    auth = initializeAuth(app, {
      persistence: getReactNativePersistence(ReactNativeAsyncStorage)
    });
    console.log('✅ Firebase Auth initialized with AsyncStorage persistence');
  }
} catch (error) {
  // If auth is already initialized (hot reload), get existing instance
  if (error.code === 'auth/already-initialized') {
    auth = getAuth(app);
    console.log('✅ Firebase Auth retrieved (already initialized)');
  } else {
    console.warn('⚠️ Auth initialization error, using getAuth:', error.message);
    auth = getAuth(app);
  }
}

// ===================================================================
// FIRESTORE SETUP WITH OFFLINE PERSISTENCE
// ===================================================================
let db;
try {
  // Initialize Firestore with optimized settings for React Native/Expo
  // Note: experimentalAutoDetectLongPolling and experimentalForceLongPolling cannot be used together
  // Using experimentalAutoDetectLongPolling for better compatibility
  db = initializeFirestore(app, {
    // Use auto-detect long polling for better React Native networking compatibility
    experimentalAutoDetectLongPolling: true,
    useFetchStreams: false,
    // Enable offline persistence with unlimited cache
    // This allows the app to work offline and sync when online
    cacheSizeBytes: CACHE_SIZE_UNLIMITED,
  });
  
  // Enable IndexedDB persistence for web (if available)
  // For React Native, persistence is handled automatically
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    // Only try to enable IndexedDB if window is available (not SSR)
    enableIndexedDbPersistence(db).catch((err) => {
      if (err.code === 'failed-precondition') {
        // Multiple tabs open, persistence can only be enabled in one tab at a time
        console.warn('⚠️ Firestore persistence already enabled in another tab');
      } else if (err.code === 'unimplemented') {
        // Browser doesn't support IndexedDB - this is expected in some environments
        // Firestore will use memory cache instead
        console.warn('⚠️ IndexedDB not available, using memory cache');
      } else {
        // Other errors - log but don't fail
        console.warn('⚠️ Firestore persistence error (using memory cache):', err.message);
      }
    });
  }
  
  console.log('✅ Firestore initialized with offline persistence');
} catch (e) {
  // If already initialized (hot reload), get existing instance
  if (e.code === 'failed-precondition' || 
      e.message?.includes('already been initialized') ||
      e.message?.includes('Firestore has already been initialized')) {
    db = getFirestore(app);
    console.log('✅ Firestore retrieved (already initialized)');
  } else {
    console.error('❌ Firestore initialization error:', e);
    // Fallback to default initialization
    db = getFirestore(app);
  }
}

// ===================================================================
// STORAGE SETUP
// ===================================================================
const storage = getStorage(app);
console.log('✅ Firebase Storage initialized');

// ===================================================================
// CONNECTION STATUS MONITORING (Optional - for debugging)
// ===================================================================
if (__DEV__ && db) {
  // Monitor Firestore connection status in development
  // onSnapshotsInSync is a function from firebase/firestore, not a method on db
  try {
    onSnapshotsInSync(db, () => {
      console.log('🔄 Firestore sync: All local changes have been synced');
    });
  } catch (error) {
    // onSnapshotsInSync might not be available in all environments
    console.warn('⚠️ onSnapshotsInSync not available:', error.message);
  }
}

export { app, auth, db, storage };