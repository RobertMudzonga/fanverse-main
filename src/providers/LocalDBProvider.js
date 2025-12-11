// src/providers/LocalDBProvider.js
// Local Database Provider - Initializes MMKV and SQLite with feature flags

import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { mmkvStorage } from '../lib/mmkvStorage';

// Lazy load SQLite only on native platforms
// Using require in a function to prevent Metro from bundling for web
const getSQLite = () => {
  if (Platform.OS === 'web') {
    return null;
  }
  
  try {
    // Use require in a function so Metro doesn't analyze it for web builds
    return require('expo-sqlite');
  } catch (error) {
    console.warn('expo-sqlite not available:', error.message);
    return null;
  }
};

const LocalDBContext = createContext(null);

export const useLocalDB = () => {
  const context = useContext(LocalDBContext);
  if (!context) {
    throw new Error('useLocalDB must be used within LocalDBProvider');
  }
  return context;
};

export const LocalDBProvider = ({ children }) => {
  const [db, setDb] = useState(null);
  const [isReady, setIsReady] = useState(false);
  const enableLocalDB = process.env.EXPO_PUBLIC_ENABLE_LOCAL_DB !== 'false'; // Default true

  useEffect(() => {
    if (!enableLocalDB) {
      setIsReady(true);
      return;
    }

    const initDB = async () => {
      try {
        // Skip SQLite on web (WASM not supported)
        if (Platform.OS === 'web') {
          console.log('SQLite not available on web, using MMKV/AsyncStorage only.');
          setIsReady(true);
          return;
        }

        // Get SQLite module (lazy loaded to prevent web bundling)
        const SQLite = getSQLite();
        if (!SQLite) {
          console.log('SQLite not available, using MMKV/AsyncStorage only.');
          setIsReady(true);
          return;
        }

        // Initialize SQLite database
        const database = await SQLite.openDatabaseAsync('fanverse.db');
        
        // Create tables if they don't exist
        await database.execAsync(`
          CREATE TABLE IF NOT EXISTS chat_messages (
            id TEXT PRIMARY KEY,
            chat_id TEXT NOT NULL,
            content TEXT,
            user_id TEXT,
            user_name TEXT,
            avatar TEXT,
            type TEXT DEFAULT 'text',
            created_at INTEGER,
            pending INTEGER DEFAULT 0,
            server_id TEXT
          );
          
          CREATE TABLE IF NOT EXISTS cached_data (
            key TEXT PRIMARY KEY,
            value TEXT,
            expires_at INTEGER,
            created_at INTEGER
          );
          
          CREATE TABLE IF NOT EXISTS pending_writes (
            id TEXT PRIMARY KEY,
            chat_id TEXT,
            data TEXT,
            retry_count INTEGER DEFAULT 0,
            created_at INTEGER
          );
          
          CREATE INDEX IF NOT EXISTS idx_chat_messages_chat_id ON chat_messages(chat_id);
          CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON chat_messages(created_at);
          CREATE INDEX IF NOT EXISTS idx_cached_data_expires_at ON cached_data(expires_at);
        `);

        setDb(database);
        setIsReady(true);
        console.log('Local DB initialized successfully');
      } catch (error) {
        console.error('Error initializing local DB:', error);
        // Continue without SQLite if it fails
        setIsReady(true);
      }
    };

    initDB();
  }, [enableLocalDB]);

  const value = {
    db,
    isReady,
    enabled: enableLocalDB,
    // Helper methods
    executeSQL: async (sql, params = []) => {
      if (!db || !enableLocalDB) return null;
      try {
        return await db.runAsync(sql, params);
      } catch (error) {
        console.error('SQL execution error:', error);
        return null;
      }
    },
    getAll: async (sql, params = []) => {
      if (!db || !enableLocalDB) return [];
      try {
        return await db.getAllAsync(sql, params);
      } catch (error) {
        console.error('SQL getAll error:', error);
        return [];
      }
    },
    getFirst: async (sql, params = []) => {
      if (!db || !enableLocalDB) return null;
      try {
        const result = await db.getFirstAsync(sql, params);
        return result;
      } catch (error) {
        console.error('SQL getFirst error:', error);
        return null;
      }
    },
  };

  return (
    <LocalDBContext.Provider value={value}>
      {children}
    </LocalDBContext.Provider>
  );
};

