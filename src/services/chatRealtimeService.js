/**
 * Enhanced Real-time Chat Service
 * Implements typing indicators, last seen, pagination, and optimized real-time listeners
 */

import {
  collection,
  doc,
  query,
  orderBy,
  limit,
  startAfter,
  onSnapshot,
  getDocs,
  getDoc,
  serverTimestamp,
  updateDoc,
  Timestamp,
} from 'firebase/firestore';
import { db } from '../config/_firebaseConfig';
import { getUsernames } from '../utils/userUtils';

/**
 * Real-time message listener with pagination support
 * Returns unsubscribe function and helper methods
 */
export const createRealtimeMessageListener = (
  chatId,
  isMatchChat = true,
  options = {}
) => {
  const {
    initialLimit = 50,
    onMessagesUpdate = null,
    onError = null,
  } = options;

  const collectionPath = isMatchChat 
    ? `matchChats/${chatId}/messages`
    : `dms/${chatId}/messages`;

  // Create query for initial messages (most recent)
  const messagesQuery = query(
    collection(db, collectionPath),
    orderBy('createdAt', 'desc'),
    limit(initialLimit)
  );

  // Set up real-time listener
  const unsubscribe = onSnapshot(
    messagesQuery,
    async (snapshot) => {
      try {
        const messagesData = snapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            ...data,
            createdAt: data.createdAt?.toDate?.() || data.createdAt || new Date(),
          };
        });

        // Fetch usernames for all messages
        const userIds = messagesData.map(m => m.userId).filter(Boolean);
        try {
          const usernames = await getUsernames(userIds);
          const messages = messagesData.map(msg => ({
            ...msg,
            userName: usernames[msg.userId] || msg.userName || 'User',
          }));

          // Reverse to show oldest first (for chat UI)
          const sortedMessages = messages.reverse();

          if (onMessagesUpdate) {
            onMessagesUpdate(sortedMessages, snapshot.metadata);
          }
        } catch (usernameError) {
          console.error('Error fetching usernames:', usernameError);
          // Fallback to original messages
          const sortedMessages = messagesData.reverse();
          if (onMessagesUpdate) {
            onMessagesUpdate(sortedMessages, snapshot.metadata);
          }
        }
      } catch (error) {
        console.error('Error processing message snapshot:', error);
        if (onError) onError(error);
      }
    },
    (error) => {
      console.error('Error in message listener:', error);
      if (onError) onError(error);
    }
  );

  // Return unsubscribe function and helper methods
  return {
    unsubscribe,
    // Load older messages (pagination)
    loadOlderMessages: async (lastMessage) => {
      try {
        if (!lastMessage || !lastMessage.createdAt) {
          return { messages: [], hasMore: false };
        }

        // Convert to Firestore Timestamp if needed
        let lastTimestamp;
        if (lastMessage.createdAt instanceof Date) {
          lastTimestamp = Timestamp.fromDate(lastMessage.createdAt);
        } else if (lastMessage.createdAt?.toDate) {
          lastTimestamp = lastMessage.createdAt;
        } else {
          return { messages: [], hasMore: false };
        }

        const olderQuery = query(
          collection(db, collectionPath),
          orderBy('createdAt', 'desc'),
          startAfter(lastTimestamp),
          limit(initialLimit)
        );

        const snapshot = await getDocs(olderQuery);
        const messagesData = snapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            ...data,
            createdAt: data.createdAt?.toDate?.() || data.createdAt || new Date(),
          };
        });

        // Fetch usernames for messages
        const userIds = messagesData.map(m => m.userId).filter(Boolean);
        try {
          const usernames = await getUsernames(userIds);
          const messages = messagesData.map(msg => ({
            ...msg,
            userName: usernames[msg.userId] || msg.userName || 'User',
          }));

          return {
            messages: messages.reverse(), // Reverse to show oldest first
            hasMore: snapshot.docs.length === initialLimit,
          };
        } catch (error) {
          console.error('Error fetching usernames for older messages:', error);
          // Fallback to original messages
          return {
            messages: messagesData.reverse(),
            hasMore: snapshot.docs.length === initialLimit,
          };
        }
      } catch (error) {
        console.error('Error loading older messages:', error);
        return { messages: [], hasMore: false };
      }
    },
  };
};

/**
 * Typing indicator management
 */
export class TypingIndicatorManager {
  constructor(chatId, userId, userName, isMatchChat = true) {
    this.chatId = chatId;
    this.userId = userId;
    this.userName = userName;
    this.isMatchChat = isMatchChat;
    this.collectionName = isMatchChat ? 'matchChats' : 'dms';
    this.chatRef = doc(db, this.collectionName, chatId);
    this.typingTimeout = null;
    this.isTyping = false;
  }

  /**
   * Start typing indicator
   */
  async startTyping() {
    if (this.isTyping) return;

    try {
      this.isTyping = true;
      await updateDoc(this.chatRef, {
        [`typing.${this.userId}`]: {
          userId: this.userId,
          userName: this.userName,
          timestamp: serverTimestamp(),
        },
      });

      // Auto-stop typing after 3 seconds of inactivity
      this.typingTimeout = setTimeout(() => {
        this.stopTyping();
      }, 3000);
    } catch (error) {
      console.error('Error starting typing indicator:', error);
      this.isTyping = false;
    }
  }

  /**
   * Stop typing indicator
   */
  async stopTyping() {
    if (!this.isTyping) return;

    try {
      if (this.typingTimeout) {
        clearTimeout(this.typingTimeout);
        this.typingTimeout = null;
      }

      this.isTyping = false;
      const chatSnap = await getDoc(this.chatRef);
      
      if (chatSnap.exists()) {
        const typing = chatSnap.data().typing || {};
        delete typing[this.userId];
        await updateDoc(this.chatRef, { typing });
      }
    } catch (error) {
      console.error('Error stopping typing indicator:', error);
    }
  }

  /**
   * Subscribe to typing indicators
   */
  subscribeToTyping(callback) {
    return onSnapshot(this.chatRef, (snap) => {
      if (snap.exists()) {
        const typing = snap.data().typing || {};
        // Filter out expired typing indicators (older than 5 seconds)
        const now = Date.now();
        const activeTyping = {};
        
        Object.entries(typing).forEach(([userId, data]) => {
          const timestamp = data.timestamp?.toDate?.()?.getTime() || data.timestamp?.getTime() || 0;
          if (now - timestamp < 5000) {
            activeTyping[userId] = data;
          }
        });

        callback(activeTyping);
      } else {
        callback({});
      }
    });
  }

  /**
   * Cleanup
   */
  cleanup() {
    if (this.typingTimeout) {
      clearTimeout(this.typingTimeout);
    }
    this.stopTyping();
  }
}

/**
 * Last seen tracker
 */
export class LastSeenTracker {
  constructor(userId) {
    this.userId = userId;
    this.userRef = doc(db, 'users', userId);
    this.updateInterval = null;
  }

  /**
   * Start tracking last seen (updates every 30 seconds)
   */
  startTracking() {
    this.updateLastSeen();
    this.updateInterval = setInterval(() => {
      this.updateLastSeen();
    }, 30000); // Update every 30 seconds
  }

  /**
   * Update last seen timestamp
   */
  async updateLastSeen() {
    try {
      await updateDoc(this.userRef, {
        lastSeen: serverTimestamp(),
        isOnline: true,
      });
    } catch (error) {
      console.error('Error updating last seen:', error);
    }
  }

  /**
   * Set user as offline
   */
  async setOffline() {
    try {
      await updateDoc(this.userRef, {
        isOnline: false,
        lastSeen: serverTimestamp(),
      });
    } catch (error) {
      console.error('Error setting offline:', error);
    }
  }

  /**
   * Stop tracking
   */
  stopTracking() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
    this.setOffline();
  }
}

/**
 * Subscribe to user's last seen status
 */
export const subscribeToUserLastSeen = (userId, callback) => {
  const userRef = doc(db, 'users', userId);
  
  return onSnapshot(userRef, (snap) => {
    if (snap.exists()) {
      const data = snap.data();
      callback({
        isOnline: data.isOnline || false,
        lastSeen: data.lastSeen?.toDate?.() || data.lastSeen || null,
      });
    } else {
      callback({
        isOnline: false,
        lastSeen: null,
      });
    }
  });
};

/**
 * Format last seen time for display
 */
export const formatLastSeen = (lastSeen) => {
  if (!lastSeen) return 'Never';
  
  const now = new Date();
  const lastSeenDate = lastSeen instanceof Date ? lastSeen : lastSeen.toDate();
  const diffMs = now - lastSeenDate;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  
  return lastSeenDate.toLocaleDateString();
};

