/**
 * Platform-specific style utilities
 * Fixes deprecation warnings for web compatibility
 */

import { Platform, StyleSheet } from 'react-native';

/**
 * Create shadow styles that work on both native and web
 * On web, uses boxShadow; on native, uses shadow properties
 */
export const createShadowStyle = (shadowConfig) => {
  const {
    shadowColor = '#000',
    shadowOffset = { width: 0, height: 2 },
    shadowOpacity = 0.1,
    shadowRadius = 4,
    elevation = 3,
  } = shadowConfig;

  if (Platform.OS === 'web') {
    // Use boxShadow for web to avoid deprecation warning
    return {
      boxShadow: `${shadowOffset.width}px ${shadowOffset.height}px ${shadowRadius}px rgba(0, 0, 0, ${shadowOpacity})`,
      elevation: 0, // Not needed on web
    };
  }

  // Use native shadow properties
  return {
    shadowColor,
    shadowOffset,
    shadowOpacity,
    shadowRadius,
    elevation,
  };
};

/**
 * Get animation config with proper useNativeDriver
 * useNativeDriver should be false on web
 */
export const getAnimationConfig = (config = {}) => {
  return {
    ...config,
    useNativeDriver: Platform.OS !== 'web' && (config.useNativeDriver !== false),
  };
};

export default {
  createShadowStyle,
  getAnimationConfig,
};


