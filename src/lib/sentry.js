// src/lib/sentry.js
// Sentry Error Tracking Initialization
// Note: Sentry may not work in Expo Go - only use in development builds

let Sentry = null;
try {
  // Only import Sentry if available (requires native build)
  Sentry = require('@sentry/react-native');
} catch (error) {
  // Sentry not available in Expo Go
  console.warn('Sentry not available (Expo Go or not installed)');
}

const SENTRY_DSN = process.env.EXPO_PUBLIC_SENTRY_DSN;

/**
 * Initialize Sentry for error tracking
 * Only initializes if DSN is provided
 */
export const initSentry = () => {
  if (!SENTRY_DSN) {
    console.warn('Sentry DSN not provided, error tracking disabled');
    return;
  }

  if (!Sentry) {
    console.warn('Sentry not available (Expo Go or not installed)');
    return;
  }

  try {
    Sentry.init({
      dsn: SENTRY_DSN,
      enableInExpoDevelopment: false, // Disable in development
      debug: __DEV__, // Enable debug in development
      environment: __DEV__ ? 'development' : 'production',
      // Release tracking
      release: process.env.EXPO_PUBLIC_APP_VERSION || '1.0.0',
      // Sample rate for performance monitoring
      tracesSampleRate: __DEV__ ? 1.0 : 0.1,
      // Filter out sensitive data
      beforeSend(event, hint) {
        // Don't send events in development
        if (__DEV__) {
          return null;
        }
        // Remove sensitive data
        if (event.user) {
          delete event.user.email;
          delete event.user.ip_address;
        }
        return event;
      },
    });
    console.log('Sentry initialized successfully');
  } catch (error) {
    console.error('Error initializing Sentry:', error);
  }
};

/**
 * Capture exception
 */
export const captureException = (error, context = {}) => {
  if (SENTRY_DSN && Sentry) {
    Sentry.captureException(error, {
      extra: context,
    });
  }
  console.error('Exception captured:', error, context);
};

/**
 * Capture message
 */
export const captureMessage = (message, level = 'info') => {
  if (SENTRY_DSN && Sentry) {
    Sentry.captureMessage(message, level);
  }
  console.log(`[${level.toUpperCase()}]`, message);
};

/**
 * Set user context
 */
export const setUser = (user) => {
  if (SENTRY_DSN && Sentry && user) {
    Sentry.setUser({
      id: user.uid,
      username: user.displayName || user.email,
      // Don't include email or other sensitive data
    });
  }
};

/**
 * Clear user context
 */
export const clearUser = () => {
  if (SENTRY_DSN && Sentry) {
    Sentry.setUser(null);
  }
};

