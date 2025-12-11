/**
 * Centralized API Caching Service
 * Provides offline-first caching with AsyncStorage
 * Implements cache invalidation, TTL, and automatic refresh
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const CACHE_PREFIX = '@api_cache:';
const CACHE_META_PREFIX = '@api_cache_meta:';
const DEFAULT_TTL = 5 * 60 * 1000; // 5 minutes

// Cache TTLs for different data types
const CACHE_TTL = {
  LIVE_MATCHES: 60 * 1000, // 1 minute
  UPCOMING_MATCHES: 5 * 60 * 1000, // 5 minutes
  FIXTURES: 5 * 60 * 1000, // 5 minutes
  LEAGUES: 30 * 60 * 1000, // 30 minutes
  TEAMS: 30 * 60 * 1000, // 30 minutes
  STANDINGS: 10 * 60 * 1000, // 10 minutes
  NEWS: 10 * 60 * 1000, // 10 minutes
  PLAYERS: 30 * 60 * 1000, // 30 minutes
  STATISTICS: 10 * 60 * 1000, // 10 minutes
  PREDICTIONS: 60 * 60 * 1000, // 60 minutes
  DEFAULT: DEFAULT_TTL,
};

/**
 * Generate cache key from endpoint and params
 */
const generateCacheKey = (endpoint, params = {}) => {
  const sortedParams = Object.keys(params)
    .sort()
    .map(key => `${key}=${JSON.stringify(params[key])}`)
    .join('&');
  return `${endpoint}?${sortedParams}`;
};

/**
 * Get cache key with prefix
 */
const getCacheKey = (endpoint, params, cacheType = 'DEFAULT') => {
  const key = generateCacheKey(endpoint, params);
  return `${CACHE_PREFIX}${cacheType}:${key}`;
};

/**
 * Get cached data
 */
export const getCache = async (endpoint, params = {}, cacheType = 'DEFAULT') => {
  try {
    const cacheKey = getCacheKey(endpoint, params, cacheType);
    const cachedData = await AsyncStorage.getItem(cacheKey);
    
    if (!cachedData) {
      return null;
    }

    const parsed = JSON.parse(cachedData);
    const ttl = CACHE_TTL[cacheType] || CACHE_TTL.DEFAULT;
    const now = Date.now();

    // Check if cache is expired
    if (now - parsed.timestamp > ttl) {
      // Cache expired, but return stale data if available (offline-first)
      return {
        data: parsed.data,
        cached: true,
        stale: true,
        timestamp: parsed.timestamp,
      };
    }

    return {
      data: parsed.data,
      cached: true,
      stale: false,
      timestamp: parsed.timestamp,
    };
  } catch (error) {
    console.error('Error getting cache:', error);
    return null;
  }
};

/**
 * Set cache data
 */
export const setCache = async (endpoint, params, data, cacheType = 'DEFAULT') => {
  try {
    const cacheKey = getCacheKey(endpoint, params, cacheType);
    const cacheData = {
      data,
      timestamp: Date.now(),
      cacheType,
    };
    await AsyncStorage.setItem(cacheKey, JSON.stringify(cacheData));
    return true;
  } catch (error) {
    console.error('Error setting cache:', error);
    return false;
  }
};

/**
 * Clear specific cache entry
 */
export const clearCache = async (endpoint, params, cacheType = 'DEFAULT') => {
  try {
    const cacheKey = getCacheKey(endpoint, params, cacheType);
    await AsyncStorage.removeItem(cacheKey);
    return true;
  } catch (error) {
    console.error('Error clearing cache:', error);
    return false;
  }
};

/**
 * Clear all cache or cache by type
 */
export const clearAllCache = async (cacheType = null) => {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const prefix = cacheType 
      ? `${CACHE_PREFIX}${cacheType}:`
      : CACHE_PREFIX;
    
    const cacheKeys = keys.filter(key => key.startsWith(prefix));
    await AsyncStorage.multiRemove(cacheKeys);
    return true;
  } catch (error) {
    console.error('Error clearing all cache:', error);
    return false;
  }
};

/**
 * Get cache size (approximate)
 */
export const getCacheSize = async () => {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const cacheKeys = keys.filter(key => key.startsWith(CACHE_PREFIX));
    let totalSize = 0;

    for (const key of cacheKeys) {
      const value = await AsyncStorage.getItem(key);
      if (value) {
        totalSize += value.length;
      }
    }

    return {
      entries: cacheKeys.length,
      sizeBytes: totalSize,
      sizeKB: (totalSize / 1024).toFixed(2),
      sizeMB: (totalSize / (1024 * 1024)).toFixed(2),
    };
  } catch (error) {
    console.error('Error getting cache size:', error);
    return { entries: 0, sizeBytes: 0, sizeKB: '0', sizeMB: '0' };
  }
};

/**
 * Clean expired cache entries
 */
export const cleanExpiredCache = async () => {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const cacheKeys = keys.filter(key => key.startsWith(CACHE_PREFIX));
    const now = Date.now();
    let cleaned = 0;

    for (const key of cacheKeys) {
      try {
        const cachedData = await AsyncStorage.getItem(key);
        if (cachedData) {
          const parsed = JSON.parse(cachedData);
          const ttl = CACHE_TTL[parsed.cacheType] || CACHE_TTL.DEFAULT;
          
          if (now - parsed.timestamp > ttl * 2) {
            // Remove entries older than 2x TTL
            await AsyncStorage.removeItem(key);
            cleaned++;
          }
        }
      } catch (e) {
        // Invalid cache entry, remove it
        await AsyncStorage.removeItem(key);
        cleaned++;
      }
    }

    return cleaned;
  } catch (error) {
    console.error('Error cleaning expired cache:', error);
    return 0;
  }
};

export default {
  getCache,
  setCache,
  clearCache,
  clearAllCache,
  getCacheSize,
  cleanExpiredCache,
  CACHE_TTL,
};

