// src/lib/mmkvStorage.js
// MMKV Storage for Fast Local Caching
// Falls back to AsyncStorage for Expo Go compatibility

import AsyncStorage from '@react-native-async-storage/async-storage';

// Try to use MMKV, fallback to AsyncStorage for Expo Go
let storage;
let useMMKV = false;

try {
  // Only import MMKV if available (requires native build)
  // Check if MMKV is available before importing
  const mmkvModule = require('react-native-mmkv');
  if (mmkvModule && mmkvModule.MMKV) {
    storage = new mmkvModule.MMKV({
      id: 'fanverse-storage',
      encryptionKey: 'fanverse-encryption-key',
    });
    useMMKV = true;
  } else {
    throw new Error('MMKV not available');
  }
} catch (error) {
  // Fallback to AsyncStorage for Expo Go or if MMKV fails to load
  console.warn('MMKV not available, using AsyncStorage fallback:', error.message);
  storage = null;
  useMMKV = false;
}

// Helper functions for typed storage (works with both MMKV and AsyncStorage)
export const mmkvStorage = {
  // String operations
  setString: async (key, value) => {
    try {
      if (useMMKV && storage) {
        storage.set(key, value);
        return true;
      } else {
        await AsyncStorage.setItem(key, value);
        return true;
      }
    } catch (error) {
      console.error(`Storage setString error for key ${key}:`, error);
      return false;
    }
  },
  
  getString: async (key, defaultValue = null) => {
    try {
      if (useMMKV && storage) {
        const value = storage.getString(key);
        return value !== undefined ? value : defaultValue;
      } else {
        const value = await AsyncStorage.getItem(key);
        return value !== null ? value : defaultValue;
      }
    } catch (error) {
      console.error(`Storage getString error for key ${key}:`, error);
      return defaultValue;
    }
  },
  
  // Number operations
  setNumber: async (key, value) => {
    try {
      if (useMMKV && storage) {
        storage.set(key, value);
        return true;
      } else {
        await AsyncStorage.setItem(key, String(value));
        return true;
      }
    } catch (error) {
      console.error(`Storage setNumber error for key ${key}:`, error);
      return false;
    }
  },
  
  getNumber: async (key, defaultValue = 0) => {
    try {
      if (useMMKV && storage) {
        const value = storage.getNumber(key);
        return value !== undefined ? value : defaultValue;
      } else {
        const value = await AsyncStorage.getItem(key);
        return value !== null ? Number(value) : defaultValue;
      }
    } catch (error) {
      console.error(`Storage getNumber error for key ${key}:`, error);
      return defaultValue;
    }
  },
  
  // Boolean operations
  setBoolean: async (key, value) => {
    try {
      if (useMMKV && storage) {
        storage.set(key, value);
        return true;
      } else {
        await AsyncStorage.setItem(key, String(value));
        return true;
      }
    } catch (error) {
      console.error(`Storage setBoolean error for key ${key}:`, error);
      return false;
    }
  },
  
  getBoolean: async (key, defaultValue = false) => {
    try {
      if (useMMKV && storage) {
        const value = storage.getBoolean(key);
        return value !== undefined ? value : defaultValue;
      } else {
        const value = await AsyncStorage.getItem(key);
        return value !== null ? value === 'true' : defaultValue;
      }
    } catch (error) {
      console.error(`Storage getBoolean error for key ${key}:`, error);
      return defaultValue;
    }
  },
  
  // Object/JSON operations
  setObject: async (key, value) => {
    try {
      const json = JSON.stringify(value);
      if (useMMKV && storage) {
        storage.set(key, json);
        return true;
      } else {
        await AsyncStorage.setItem(key, json);
        return true;
      }
    } catch (error) {
      console.error(`Storage setObject error for key ${key}:`, error);
      return false;
    }
  },
  
  getObject: async (key, defaultValue = null) => {
    try {
      let json;
      if (useMMKV && storage) {
        json = storage.getString(key);
        if (json === undefined) return defaultValue;
      } else {
        json = await AsyncStorage.getItem(key);
        if (json === null) return defaultValue;
      }
      return JSON.parse(json);
    } catch (error) {
      console.error(`Storage getObject error for key ${key}:`, error);
      return defaultValue;
    }
  },
  
  // Delete operations
  delete: async (key) => {
    try {
      if (useMMKV && storage) {
        storage.delete(key);
        return true;
      } else {
        await AsyncStorage.removeItem(key);
        return true;
      }
    } catch (error) {
      console.error(`Storage delete error for key ${key}:`, error);
      return false;
    }
  },
  
  // Check if key exists
  contains: async (key) => {
    try {
      if (useMMKV && storage) {
        return storage.contains(key);
      } else {
        const value = await AsyncStorage.getItem(key);
        return value !== null;
      }
    } catch (error) {
      console.error(`Storage contains error for key ${key}:`, error);
      return false;
    }
  },
  
  // Get all keys
  getAllKeys: async () => {
    try {
      if (useMMKV && storage) {
        return storage.getAllKeys();
      } else {
        return await AsyncStorage.getAllKeys();
      }
    } catch (error) {
      console.error('Storage getAllKeys error:', error);
      return [];
    }
  },
  
  // Clear all data
  clearAll: async () => {
    try {
      if (useMMKV && storage) {
        storage.clearAll();
        return true;
      } else {
        await AsyncStorage.clear();
        return true;
      }
    } catch (error) {
      console.error('Storage clearAll error:', error);
      return false;
    }
  },
};

// Cache keys constants
export const CACHE_KEYS = {
  MATCHES: 'cached_matches',
  LIVE_MATCHES: 'cached_live_matches',
  UPCOMING_MATCHES: 'cached_upcoming_matches',
  NEWS: 'cached_news',
  PREDICTIONS: 'cached_predictions',
  CHAT_MESSAGES: 'cached_chat_messages',
  USER_PREFERENCES: 'user_preferences',
  THEME: 'theme_preference',
};

