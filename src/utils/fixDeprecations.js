/**
 * Utility to suppress known deprecation warnings in development
 * These are expected warnings that don't affect functionality
 */

import { Platform } from 'react-native';

/**
 * Suppress expo-notifications warning on web (expected behavior)
 */
export const suppressNotificationWarning = () => {
  if (Platform.OS === 'web' && __DEV__) {
    const originalWarn = console.warn;
    console.warn = (...args) => {
      if (args[0]?.includes?.('expo-notifications') && args[0]?.includes?.('web')) {
        // Suppress this specific warning - it's expected on web
        return;
      }
      originalWarn.apply(console, args);
    };
  }
};

/**
 * Suppress Firebase offline warnings (expected in development)
 */
export const suppressFirebaseOfflineWarning = () => {
  if (__DEV__) {
    const originalWarn = console.warn;
    console.warn = (...args) => {
      if (args[0]?.includes?.('Failed to get document because the client is offline') ||
          args[0]?.includes?.('Network/DB error, falling back to auth data')) {
        // Suppress offline warnings - Firebase handles this gracefully
        return;
      }
      originalWarn.apply(console, args);
    };
  }
};

export default {
  suppressNotificationWarning,
  suppressFirebaseOfflineWarning,
};

