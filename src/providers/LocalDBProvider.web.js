// src/providers/LocalDBProvider.web.js
// Web-specific version - SQLite not supported on web, uses MMKV/AsyncStorage only

import React, { createContext, useContext, useEffect, useState } from 'react';
import { mmkvStorage } from '../lib/mmkvStorage';

const LocalDBContext = createContext(null);

export const useLocalDB = () => {
  const context = useContext(LocalDBContext);
  if (!context) {
    throw new Error('useLocalDB must be used within LocalDBProvider');
  }
  return context;
};

export const LocalDBProvider = ({ children }) => {
  const [isReady, setIsReady] = useState(false);
  const enableLocalDB = process.env.EXPO_PUBLIC_ENABLE_LOCAL_DB !== 'false';

  useEffect(() => {
    // SQLite not available on web, just use MMKV/AsyncStorage
    console.log('SQLite not available on web, using MMKV/AsyncStorage only.');
    setIsReady(true);
  }, []);

  const value = {
    db: null, // No SQLite on web
    isReady,
    enabled: enableLocalDB,
    // Helper methods return null/empty for web
    executeSQL: async () => null,
    getAll: async () => [],
    getFirst: async () => null,
  };

  return (
    <LocalDBContext.Provider value={value}>
      {children}
    </LocalDBContext.Provider>
  );
};

