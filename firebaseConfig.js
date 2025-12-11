import { initializeApp, getApp, getApps } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { initializeAuth, getReactNativePersistence, getAuth } from "firebase/auth";
import { initializeFirestore, getFirestore } from 'firebase/firestore';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
    apiKey: "AIzaSyBHTSXhc07QIirKESU9m0QIQs62L0JsHag",
    authDomain: "fanverse-27944.firebaseapp.com",
    projectId: "fanverse-27944",
    storageBucket: "fanverse-27944.firebasestorage.app",
    messagingSenderId: "118677372865",
    appId: "1:118677372865:web:e767dd91f440ee5fd93940",
    measurementId: "G-2FWN8V4CE0"
};

// Use an existing app or initialize a new one.
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

let analytics;
if (typeof window !== 'undefined' && isSupported()) {
    analytics = getAnalytics(app);
}

// Initialize Auth with AsyncStorage persistence for React Native
let auth;
if (!getApps().length) {
    // First time initialization - use AsyncStorage
    auth = initializeAuth(app, {
        persistence: getReactNativePersistence(ReactNativeAsyncStorage)
    });
} else {
    // App already initialized - get existing auth instance
    try {
        auth = getAuth(app);
    } catch (error) {
        // If getAuth fails, reinitialize with AsyncStorage
        auth = initializeAuth(app, {
            persistence: getReactNativePersistence(ReactNativeAsyncStorage)
        });
    }
}

// Use long polling to avoid networking issues in Expo/React Native environments
let db;
try {
    // Prefer custom initialization once (for React Native/Expo networking constraints)
    db = initializeFirestore(app, {
        experimentalAutoDetectLongPolling: true,
        experimentalForceLongPolling: true,
        useFetchStreams: false,
    });
} catch (e) {
    // If already initialized elsewhere (possibly with different options), reuse existing instance
    db = getFirestore(app);
}

export { app, analytics, auth, db };