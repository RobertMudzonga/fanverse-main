/**
 * Authentication Service
 * Handles all authentication methods including Google Sign-In
 */

import { 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithCredential,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../config/_firebaseConfig';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import * as AuthSession from 'expo-auth-session';

// Complete the auth session for better UX
WebBrowser.maybeCompleteAuthSession();

// Google OAuth configuration
// IMPORTANT: Client IDs are not secrets, but keep them in env for flexibility across environments.
// Set EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID in your .env for the Web client ID from Firebase Console
const GOOGLE_OAUTH_CONFIG = {
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || '',
  // Optional platform-specific IDs (not required for the web-based Firebase flow)
  androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || '',
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || '',
};

/**
 * Get user-friendly error message
 */
const getAuthErrorMessage = (error) => {
  const code = error.code || error.message || '';
  const errorString = code.toString().toLowerCase();
  
  if (errorString.includes('user-not-found') || errorString.includes('wrong-password')) {
    return 'Invalid email or password';
  }
  if (errorString.includes('email-already-in-use')) {
    return 'This email is already registered';
  }
  if (errorString.includes('weak-password')) {
    return 'Password should be at least 6 characters';
  }
  if (errorString.includes('invalid-email')) {
    return 'Please enter a valid email address';
  }
  if (errorString.includes('network-request-failed') || errorString.includes('network_error') || errorString.includes('network')) {
    return 'Network error. Please check your internet connection and try again';
  }
  if (errorString.includes('too-many-requests')) {
    return 'Too many attempts. Please try again later';
  }
  if (errorString.includes('unavailable') || errorString.includes('timeout')) {
    return 'Service temporarily unavailable. Please try again in a moment';
  }
  if (errorString.includes('internal-error')) {
    return 'An internal error occurred. Please try again';
  }
  
  // Return a more user-friendly message if available, otherwise generic error
  return error.message || 'An error occurred. Please try again';
};

/**
 * Sign in with email and password
 * Includes retry logic for network failures
 */
export const signInWithEmail = async (email, password, retryCount = 0) => {
  const MAX_RETRIES = 2;
  const RETRY_DELAY = 1000; // 1 second delay between retries
  
  try {
    if (!email || !email.trim()) {
      return { success: false, error: 'Please enter your email address' };
    }
    if (!password || !password.trim()) {
      return { success: false, error: 'Please enter your password' };
    }

    const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
    return { success: true, user: userCredential.user };
  } catch (error) {
    const errorCode = error.code || error.message || '';
    const isNetworkError = errorCode.toString().toLowerCase().includes('network') || 
                          errorCode.toString().toLowerCase().includes('unavailable') ||
                          errorCode.toString().toLowerCase().includes('timeout');
    
    // Retry on network errors
    if (isNetworkError && retryCount < MAX_RETRIES) {
      console.warn(`Network error on sign-in attempt ${retryCount + 1}, retrying...`);
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY * (retryCount + 1)));
      return signInWithEmail(email, password, retryCount + 1);
    }
    
    console.error('Email sign-in error:', error);
    return { success: false, error: getAuthErrorMessage(error) };
  }
};

/**
 * Sign up with email and password
 * Includes retry logic for network failures
 */
export const signUpWithEmail = async (email, password, username, retryCount = 0) => {
  const MAX_RETRIES = 2;
  const RETRY_DELAY = 1000; // 1 second delay between retries
  
  try {
    if (!email || !email.trim()) {
      return { success: false, error: 'Please enter your email address' };
    }
    if (!password || password.length < 6) {
      return { success: false, error: 'Password must be at least 6 characters' };
    }
    if (!username || !username.trim()) {
      return { success: false, error: 'Please enter a username' };
    }

    const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const user = userCredential.user;

    // Create user document in Firestore
    try {
      await setDoc(doc(db, 'users', user.uid), {
        email: user.email,
        username: username.trim(),
        avatar: 'https://cdn-icons-png.flaticon.com/512/149/149071.png',
        role: 'user',
        isBlocked: false,
        createdAt: serverTimestamp(),
        provider: 'email',
      });
    } catch (firestoreError) {
      // If Firestore write fails, log but don't fail the sign-up
      // The user is already created in Firebase Auth
      console.warn('Failed to create user document in Firestore:', firestoreError);
    }

    return { success: true, user };
  } catch (error) {
    const errorCode = error.code || error.message || '';
    const isNetworkError = errorCode.toString().toLowerCase().includes('network') || 
                          errorCode.toString().toLowerCase().includes('unavailable') ||
                          errorCode.toString().toLowerCase().includes('timeout');
    
    // Retry on network errors (but not for email-already-in-use, etc.)
    if (isNetworkError && retryCount < MAX_RETRIES && !errorCode.toString().toLowerCase().includes('email-already-in-use')) {
      console.warn(`Network error on sign-up attempt ${retryCount + 1}, retrying...`);
      await new Promise(resolve => setTimeout(resolve, RETRY_DELAY * (retryCount + 1)));
      return signUpWithEmail(email, password, username, retryCount + 1);
    }
    
    console.error('Email sign-up error:', error);
    return { success: false, error: getAuthErrorMessage(error) };
  }
};

/**
 * Sign in with Google using Firebase
 * Improved implementation with better error handling and retry logic
 */
export const signInWithGoogleFirebase = async (retryCount = 0) => {
  const MAX_RETRIES = 2;
  
  try {
    // Use fallback client ID if env var not set
    const webClientId = GOOGLE_OAUTH_CONFIG.webClientId || '118677372865-hqpj4usb4rfk6t2o2rpbs8l38voocm9s.apps.googleusercontent.com';
    
    if (!webClientId) {
      return { 
        success: false, 
        error: 'Google OAuth not configured. Please contact support.' 
      };
    }

    // Use http://localhost:8081 for development (Expo Go)
    // This is the standard redirect URI that Google accepts
    const redirectUri = 'http://localhost:8081';
    console.log('=== Google OAuth Configuration ===');
    console.log('Web Client ID:', webClientId);
    console.log('Redirect URI:', redirectUri);
    console.log('Make sure this redirect URI is added to Google Cloud Console > OAuth 2.0 Client > Authorized redirect URIs');
    console.log('==================================');

    // Try expo-auth-session first (better for mobile), fallback to WebBrowser
    let result;
    try {
      result = await signInWithGoogleAuthSession(webClientId);
      
      // expo-auth-session returns different format, convert it
      if (result.type === 'success' && result.params?.id_token) {
        // Use the id_token from auth session
        const credential = GoogleAuthProvider.credential(result.params.id_token);
        const userCredential = await signInWithCredential(auth, credential);
        const user = userCredential.user;

        // ALWAYS create or update user document - ensure it exists
        const userRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userRef);
        
        if (!userDoc.exists()) {
          // Create new user document
          await setDoc(userRef, {
            id: user.uid,
            email: user.email,
            username: user.displayName || user.email?.split('@')[0] || 'User',
            displayName: user.displayName || null,
            avatar: user.photoURL || 'https://cdn-icons-png.flaticon.com/512/149/149071.png',
            photoURL: user.photoURL || null,
            role: 'user',
            isBlocked: false,
            isOnline: true,
            lastSeen: serverTimestamp(),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            provider: 'google',
            emailVerified: user.emailVerified || false,
          });
          console.log('✅ Created new user document:', user.uid);
        } else {
          // Update existing user document
          await setDoc(userRef, {
            email: user.email,
            displayName: user.displayName || userDoc.data().displayName,
            username: user.displayName || userDoc.data().username || user.email?.split('@')[0] || 'User',
            avatar: user.photoURL || userDoc.data().avatar || 'https://cdn-icons-png.flaticon.com/512/149/149071.png',
            photoURL: user.photoURL || userDoc.data().photoURL,
            isOnline: true,
            lastSeen: serverTimestamp(),
            updatedAt: serverTimestamp(),
            emailVerified: user.emailVerified || userDoc.data().emailVerified || false,
          }, { merge: true });
          console.log('✅ Updated existing user document:', user.uid);
        }

        return { success: true, user };
      } else if (result.type === 'error') {
        return { 
          success: false, 
          error: result.error?.message || 'Authentication failed' 
        };
      } else {
        return { success: false, error: 'Sign-in was cancelled' };
      }
    } catch (authSessionError) {
      console.warn('AuthSession failed, trying WebBrowser method:', authSessionError);
      // Fallback to WebBrowser method
      result = await signInWithGoogleWebBrowser(webClientId);
    }
    
    // Retry on certain errors
    if (!result.success && retryCount < MAX_RETRIES) {
      if (result.error?.includes('timeout') || result.error?.includes('network')) {
        console.log(`Retrying Google sign-in (attempt ${retryCount + 1}/${MAX_RETRIES})`);
        await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second before retry
        return signInWithGoogleFirebase(retryCount + 1);
      }
    }
    
    return result;
  } catch (error) {
    console.error('Google sign-in error:', error);
    
    // Provide user-friendly error messages
    let errorMessage = 'Unable to sign in with Google. Please try again.';
    if (error.message?.includes('network') || error.code === 'network-request-failed') {
      errorMessage = 'Network error. Please check your internet connection and try again.';
    } else if (error.message?.includes('timeout')) {
      errorMessage = 'Request timed out. Please try again.';
    } else if (error.message?.includes('cancelled') || error.message?.includes('cancel')) {
      errorMessage = 'Sign-in was cancelled.';
    }
    
    return { 
      success: false, 
      error: errorMessage
    };
  }
};

/**
 * Google sign-in using expo-auth-session (better for Expo apps)
 * This method handles redirect URIs properly for mobile apps
 */
const signInWithGoogleAuthSession = async (webClientId) => {
  try {
    // Determine redirect URI based on platform
    let redirectUri;
    if (typeof window !== 'undefined' && window.location) {
      // Web: Use current origin
      redirectUri = `${window.location.origin}${window.location.pathname}`;
    } else {
      // React Native/Expo: Use http://localhost:8081 for Expo Go
      redirectUri = 'http://localhost:8081';
    }
    
    console.log('Google OAuth redirect URI:', redirectUri);
    console.log('Make sure this redirect URI is added to Google Cloud Console > OAuth 2.0 Client > Authorized redirect URIs');
    
    // For web OAuth, we need to use http://localhost or a proper domain
    // expo-auth-session will use the appropriate redirect URI based on platform
    const discovery = {
      authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
      tokenEndpoint: 'https://oauth2.googleapis.com/token',
    };

    const request = new AuthSession.AuthRequest({
      clientId: webClientId,
      scopes: ['openid', 'profile', 'email'],
      responseType: AuthSession.ResponseType.IdToken,
      redirectUri,
      // Disable PKCE to avoid code_challenge_method error
      codeChallenge: null,
      extraParams: {
        prompt: 'select_account',
      },
    });

    const result = await request.promptAsync(discovery);
    
    return result;
  } catch (error) {
    console.error('AuthSession error:', error);
    throw error;
  }
};

/**
 * Google sign-in using WebBrowser (fallback method)
 * Improved with timeout handling and proper redirect URI configuration
 */
const signInWithGoogleWebBrowser = async (webClientId) => {
  // Use http://localhost:8081 for development (Expo Go)
  // This is the standard redirect URI that Google accepts
  const redirectUri = 'http://localhost:8081';
  
  console.log('Google OAuth redirect URI:', redirectUri);
  console.log('⚠️ Make sure http://localhost:8081 is added to Google Cloud Console > OAuth 2.0 Client > Authorized redirect URIs');
  
  const state = Math.random().toString(36).slice(2);
  const nonce = Math.random().toString(36).slice(2);
  
  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
    client_id: webClientId,
    redirect_uri: redirectUri,
    response_type: 'id_token',
    scope: 'openid profile email',
    prompt: 'select_account',
    state,
    nonce,
  }).toString()}`;

  console.log('Opening Google OAuth URL...');

  // Add timeout to prevent hanging
  const timeoutPromise = new Promise((_, reject) => 
    setTimeout(() => reject(new Error('Authentication timeout')), 60000)
  );

  const authPromise = WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
  
  const result = await Promise.race([authPromise, timeoutPromise]);

  if (result.type === 'success') {
    try {
      const url = new URL(result.url);
      
      // Try query params first
      let idToken = url.searchParams.get('id_token');
      let returnedState = url.searchParams.get('state');
      let error = url.searchParams.get('error');
      let errorDescription = url.searchParams.get('error_description');
      
      // If not in query params, try hash fragment
      if (!idToken && url.hash) {
        const hash = url.hash.startsWith('#') ? url.hash.slice(1) : url.hash;
        const hashParams = new URLSearchParams(hash);
        idToken = hashParams.get('id_token');
        returnedState = returnedState || hashParams.get('state');
        error = error || hashParams.get('error');
        errorDescription = errorDescription || hashParams.get('error_description');
      }
      
      // Check for errors
      if (error) {
        console.error('Google OAuth error:', error, errorDescription);
        
        // Provide specific error messages
        let userMessage = 'Authentication failed. Please try again.';
        if (error === 'access_denied') {
          userMessage = 'Sign-in was cancelled.';
        } else if (error === 'invalid_request') {
          userMessage = 'OAuth configuration error. Please contact support or check Google Cloud Console settings.';
        } else if (error === 'redirect_uri_mismatch') {
          userMessage = 'Redirect URI mismatch. Please add the redirect URI to Google Cloud Console.';
        } else if (errorDescription) {
          userMessage = errorDescription;
        }
        
        return { 
          success: false, 
          error: userMessage,
          errorCode: error,
        };
      }
      
      // Validate state
      if (returnedState && returnedState !== state) {
        return { success: false, error: 'Security validation failed. Please try again.' };
      }
      
      if (!idToken) {
        return { success: false, error: 'Failed to get authentication token' };
      }
      
      // Sign in to Firebase
      const credential = GoogleAuthProvider.credential(idToken);
      const userCredential = await signInWithCredential(auth, credential);
      const user = userCredential.user;

      // Create or update user document
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (!userDoc.exists()) {
        await setDoc(doc(db, 'users', user.uid), {
          email: user.email,
          username: user.displayName || user.email?.split('@')[0] || 'User',
          avatar: user.photoURL || 'https://cdn-icons-png.flaticon.com/512/149/149071.png',
          role: 'user',
          isBlocked: false,
          createdAt: serverTimestamp(),
          provider: 'google',
        });
      } else {
        // Update existing user
        await setDoc(doc(db, 'users', user.uid), {
          email: user.email,
          username: user.displayName || userDoc.data().username,
          avatar: user.photoURL || userDoc.data().avatar,
          updatedAt: serverTimestamp(),
        }, { merge: true });
      }

      return { success: true, user };
    } catch (firebaseError) {
      console.error('Firebase sign-in error:', firebaseError);
      return { 
        success: false, 
        error: firebaseError.message || 'Failed to complete sign-in' 
      };
    }
  } else if (result.type === 'cancel') {
    return { success: false, error: 'Sign-in was cancelled' };
  } else {
    return { success: false, error: 'Sign-in failed. Please try again.' };
  }
};

/**
 * Sign out
 */
export const signOut = async () => {
  try {
    await firebaseSignOut(auth);
    return { success: true };
  } catch (error) {
    console.error('Sign out error:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Get current user
 */
export const getCurrentUser = () => {
  return auth.currentUser;
};
