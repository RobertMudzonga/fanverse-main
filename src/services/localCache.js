// src/services/localCache.js
// Generic Local Cache Service - Abstracts MMKV and SQLite

import { mmkvStorage, CACHE_KEYS } from '../lib/mmkvStorage';
import { useLocalDB } from '../providers/LocalDBProvider';

/**
 * Generic cache service that uses MMKV for fast access and SQLite for structured data
 */
class LocalCacheService {
  constructor() {
    this.mmkv = mmkvStorage;
  }

  /**
   * Get cached data (checks MMKV first, then SQLite)
   */
  async getCached(key, defaultValue = null) {
    try {
      // Try MMKV first (faster)
      const mmkvData = await this.mmkv.getObject(key);
      if (mmkvData && mmkvData.expiresAt > Date.now()) {
        return mmkvData.value;
      }

      // Try SQLite for structured data
      // This would require LocalDB context, so we'll use MMKV primarily
      // SQLite is used for chat messages and other structured data separately

      return defaultValue;
    } catch (error) {
      console.error(`Cache get error for key ${key}:`, error);
      return defaultValue;
    }
  }

  /**
   * Set cached data with TTL
   */
  async setCached(key, value, ttl = 5 * 60 * 1000) {
    try {
      const cacheData = {
        value,
        expiresAt: Date.now() + ttl,
        timestamp: Date.now(),
      };
      await this.mmkv.setObject(key, cacheData);
      return true;
    } catch (error) {
      console.error(`Cache set error for key ${key}:`, error);
      return false;
    }
  }

  /**
   * Clear expired cache entries
   */
  async clearExpired() {
    try {
      const keys = await this.mmkv.getAllKeys();
      const now = Date.now();
      
      for (const key of keys) {
        if (key.startsWith('cached_') || key.startsWith('api_football_')) {
          const data = await this.mmkv.getObject(key);
          if (data && data.expiresAt < now) {
            await this.mmkv.delete(key);
          }
        }
      }
    } catch (error) {
      console.error('Error clearing expired cache:', error);
    }
  }

  /**
   * Clear all cache
   */
  async clearAll() {
    try {
      await this.mmkv.clearAll();
      return true;
    } catch (error) {
      console.error('Error clearing all cache:', error);
      return false;
    }
  }
}

// Export singleton instance
export const localCache = new LocalCacheService();

// Export helper functions for common cache operations
export const getCached = (key, defaultValue = null) => localCache.getCached(key, defaultValue);
export const setCached = (key, value, ttl = 5 * 60 * 1000) => localCache.setCached(key, value, ttl);
export const clearExpiredCache = () => localCache.clearExpired();
export const clearAllCache = () => localCache.clearAll();

