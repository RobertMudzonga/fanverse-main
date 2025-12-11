// src/utils/userUtils.js
// Utility functions for fetching and displaying user information

import { doc, getDoc } from 'firebase/firestore';
import { db } from '../config/_firebaseConfig';

// Cache for usernames to avoid repeated lookups
const usernameCache = new Map();

/**
 * Get username from user ID
 * Falls back to email prefix if username not found
 */
export const getUsername = async (userId) => {
  if (!userId) return 'Anonymous';
  
  // Check cache first
  if (usernameCache.has(userId)) {
    return usernameCache.get(userId);
  }
  
  try {
    const userDoc = await getDoc(doc(db, 'users', userId));
    
    if (userDoc.exists()) {
      const userData = userDoc.data();
      const username = userData.username || userData.displayName || userData.email?.split('@')[0] || 'User';
      usernameCache.set(userId, username);
      return username;
    }
    
    // If user document doesn't exist, return generic name
    const fallback = 'User';
    usernameCache.set(userId, fallback);
    return fallback;
  } catch (error) {
    console.error(`Error fetching username for ${userId}:`, error);
    return 'User';
  }
};

/**
 * Get multiple usernames at once (batch fetch)
 */
export const getUsernames = async (userIds) => {
  const usernames = {};
  const uncachedIds = [];
  
  // Check cache first
  userIds.forEach(userId => {
    if (usernameCache.has(userId)) {
      usernames[userId] = usernameCache.get(userId);
    } else if (userId) {
      uncachedIds.push(userId);
    }
  });
  
  // Fetch uncached usernames
  if (uncachedIds.length > 0) {
    const promises = uncachedIds.map(async (userId) => {
      try {
        const userDoc = await getDoc(doc(db, 'users', userId));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          const username = userData.username || userData.displayName || userData.email?.split('@')[0] || 'User';
          usernameCache.set(userId, username);
          return { userId, username };
        }
        return { userId, username: 'User' };
      } catch (error) {
        console.error(`Error fetching username for ${userId}:`, error);
        return { userId, username: 'User' };
      }
    });
    
    const results = await Promise.all(promises);
    results.forEach(({ userId, username }) => {
      usernames[userId] = username;
    });
  }
  
  return usernames;
};

/**
 * Clear username cache (useful when user updates their profile)
 */
export const clearUsernameCache = (userId = null) => {
  if (userId) {
    usernameCache.delete(userId);
  } else {
    usernameCache.clear();
  }
};

/**
 * Get user avatar URL
 */
export const getUserAvatar = async (userId) => {
  if (!userId) return 'https://cdn-icons-png.flaticon.com/512/149/149071.png';
  
  try {
    const userDoc = await getDoc(doc(db, 'users', userId));
    if (userDoc.exists()) {
      const userData = userDoc.data();
      return userData.avatar || userData.photoURL || 'https://cdn-icons-png.flaticon.com/512/149/149071.png';
    }
  } catch (error) {
    console.error(`Error fetching avatar for ${userId}:`, error);
  }
  
  return 'https://cdn-icons-png.flaticon.com/512/149/149071.png';
};

