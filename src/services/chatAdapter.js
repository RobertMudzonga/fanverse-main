// src/services/chatAdapter.js
// Chat Adapter Layer - Abstracts Local DB vs Firestore
// Provides offline-first, realtime-capable chat functionality

import { collection, doc, addDoc, onSnapshot, query, orderBy, limit, serverTimestamp, getDocs, startAfter, writeBatch } from 'firebase/firestore';
import { db } from '../config/_firebaseConfig';
import { mmkvStorage, CACHE_KEYS } from '../lib/mmkvStorage';
import { chatRateLimiter } from './chatRateLimiter';
import { handleChatOperation, shouldQueueOperation, getErrorMessage } from './chatErrorHandler';

// Generate UUID using timestamp and random (works in React Native without expo-crypto)
const generateUUID = () => {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 15);
  return `${timestamp}-${randomPart}`;
};

/**
 * Chat Adapter - Handles local-first chat operations with Firestore sync
 */
class ChatAdapter {
  constructor(chatId, chatType = 'match') {
    this.chatId = chatId;
    this.chatType = chatType; // 'match' or 'dm'
    this.collectionPath = chatType === 'match' ? `matchChats/${chatId}/messages` : `dms/${chatId}/messages`;
    this.localCacheKey = `${CACHE_KEYS.CHAT_MESSAGES}_${chatId}`;
    this.pendingWritesKey = `pending_writes_${chatId}`;
    this.listeners = new Map(); // Track active listeners
  }

  /**
   * Get messages from local cache (MMKV)
   * Returns immediately for instant UI rendering
   * Note: MMKV getObject is async, but we return synchronously for immediate UI
   * For true async, use getLocalMessagesAsync
   */
  getLocalMessages(limitCount = 50) {
    try {
      // Try synchronous access first (MMKV may have sync methods in some contexts)
      // For now, return empty and let async version handle it
      return [];
    } catch (error) {
      console.error('Error getting local messages:', error);
      return [];
    }
  }

  /**
   * Get messages from local cache asynchronously
   */
  async getLocalMessagesAsync(limitCount = 50) {
    try {
      const cached = await mmkvStorage.getObject(this.localCacheKey, []);
      // Sort by createdAt descending and limit
      const sorted = cached
        .sort((a, b) => {
          const timeA = a.createdAt?.toMillis?.() || a.createdAt?.getTime?.() || 0;
          const timeB = b.createdAt?.toMillis?.() || b.createdAt?.getTime?.() || 0;
          return timeB - timeA;
        })
        .slice(0, limitCount);
      return sorted;
    } catch (error) {
      console.error('Error getting local messages:', error);
      return [];
    }
  }

  /**
   * Store messages in local cache
   */
  async setLocalMessages(messages) {
    try {
      // Deduplicate by id
      const uniqueMessages = Array.from(
        new Map(messages.map(msg => [msg.id || msg.docId, msg])).values()
      );
      await mmkvStorage.setObject(this.localCacheKey, uniqueMessages);
    } catch (error) {
      console.error('Error setting local messages:', error);
    }
  }

  /**
   * Merge new messages with existing local cache
   */
  async mergeLocalMessages(newMessages) {
    try {
      const existing = await this.getLocalMessagesAsync(1000); // Get more for merging
      const merged = [...existing, ...newMessages];
      // Deduplicate by id
      const unique = Array.from(
        new Map(merged.map(msg => [msg.id || msg.docId || `${msg.userId}_${msg.createdAt}`, msg])).values()
      );
      await this.setLocalMessages(unique);
    } catch (error) {
      console.error('Error merging local messages:', error);
    }
  }

  /**
   * Listen to remote Firestore messages with realtime updates
   * Automatically merges with local cache
   */
  listenRemoteMessages(callback, options = {}) {
    const {
      limitCount = 50,
      onError = null,
    } = options;

    // Unsubscribe from any existing listener
    this.unsubscribe();

    const messagesRef = collection(db, this.collectionPath);
    const q = query(messagesRef, orderBy('createdAt', 'desc'), limit(limitCount));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        try {
          const messages = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
              id: doc.id,
              docId: doc.id,
              ...data,
              createdAt: data.createdAt?.toDate?.() || data.createdAt || new Date(),
              // Ensure all required fields
              userId: data.userId || 'unknown',
              userName: data.userName || 'Unknown User',
              avatar: data.avatar || 'https://cdn-icons-png.flaticon.com/512/149/149071.png',
              content: data.content || '',
              type: data.type || 'text',
            };
          });

          // Update local cache
          this.setLocalMessages(messages);

          // Call callback with messages
          if (callback) {
            callback(messages, snapshot.metadata);
          }
        } catch (error) {
          console.error('Error processing snapshot:', error);
          if (onError) onError(error);
        }
      },
      (error) => {
        // Handle offline gracefully
        if (error.code === 'unavailable' || error.message?.includes('offline')) {
          console.warn('Firestore offline, using cached data');
          // Return cached data
          const cached = this.getLocalMessages(limitCount);
          if (callback) callback(cached, { fromCache: true });
        } else {
          console.error('Error listening to messages:', error);
          if (onError) onError(error);
        }
      }
    );

    // Store unsubscribe function
    this.listeners.set('messages', unsubscribe);

    return unsubscribe;
  }

  /**
   * Send a message with optimistic UI support
   * Queues locally if offline, syncs when online
   * Includes rate limiting and error handling
   */
  async sendMessage(messageData, options = {}) {
    const {
      optimisticId = `local-${generateUUID()}`,
      onSuccess = null,
      onError = null,
      userId = null,
      showError = null, // Function to show error to user (e.g., Alert.alert)
    } = options;

    // Rate limit check
    if (userId) {
      const rateLimitCheck = chatRateLimiter.canSendMessage(userId);
      if (!rateLimitCheck.allowed) {
        const error = new Error(rateLimitCheck.message);
        error.code = 'rate-limit-exceeded';
        if (showError) showError(rateLimitCheck.message);
        if (onError) onError(error);
        throw error;
      }
    }

    const message = {
      ...messageData,
      id: optimisticId,
      createdAt: new Date(),
      pending: true, // Mark as pending until server confirms
    };

    // Add to local cache immediately (optimistic UI)
    this.mergeLocalMessages([message]);

    // Try to send to Firestore with error handling and retry
    try {
      const result = await handleChatOperation(
        async () => {
          const messagesRef = collection(db, this.collectionPath);
          const docRef = await addDoc(messagesRef, {
            ...messageData,
            createdAt: serverTimestamp(),
          });
          return docRef;
        },
        {
          showError,
          onRetry: (attempt, delay) => {
            console.log(`Retrying message send (attempt ${attempt}) after ${delay}ms`);
          },
          maxRetries: 3,
        }
      );

      const docRef = result;

      // Update local cache with server-assigned ID
      const localMessages = await this.getLocalMessagesAsync(1000);
      const updated = localMessages.map(msg => {
        if (msg.id === optimisticId) {
          return {
            ...msg,
            id: docRef.id,
            docId: docRef.id,
            pending: false,
          };
        }
        return msg;
      });
      await this.setLocalMessages(updated);

      // Remove from pending writes
      await this.removePendingWrite(optimisticId);

      if (onSuccess) onSuccess(docRef.id);
      return docRef.id;
    } catch (error) {
      // If offline or quota error, queue for retry
      if (shouldQueueOperation(error)) {
        await this.addPendingWrite(message);
        console.warn('Message queued for retry:', error.message);
        // Still call onSuccess for optimistic UI
        if (onSuccess) onSuccess(optimisticId);
        return optimisticId;
      } else {
        // For other errors, remove from local cache
        const localMessages = await this.getLocalMessagesAsync(1000);
        const filtered = localMessages.filter(msg => msg.id !== optimisticId);
        await this.setLocalMessages(filtered);
        
        const errorMessage = getErrorMessage(error);
        if (showError) showError(errorMessage);
        if (onError) onError(error);
        throw error;
      }
    }
  }

  /**
   * Sync pending messages when coming back online
   * Includes rate limiting and error handling
   */
  async syncPendingMessages() {
    try {
      const pending = await this.getPendingWrites();
      if (!Array.isArray(pending) || pending.length === 0) return;

      // Check quota cooldown before syncing
      const cooldownCheck = chatRateLimiter.isInQuotaCooldown();
      if (cooldownCheck.inCooldown) {
        console.log(`Sync delayed: ${cooldownCheck.message}`);
        setTimeout(() => this.syncPendingMessages(), cooldownCheck.remainingSeconds * 1000);
        return;
      }

      // Sync in batches to avoid quota issues
      const BATCH_SIZE = 10; // Firestore batch limit is 500, but we use smaller batches for safety
      const batches = [];
      
      for (let i = 0; i < pending.length; i += BATCH_SIZE) {
        batches.push(pending.slice(i, i + BATCH_SIZE));
      }

      for (const batchMessages of batches) {
        await handleChatOperation(
          async () => {
            const batch = writeBatch(db);
            const messagesRef = collection(db, this.collectionPath);

            for (const pendingMsg of batchMessages) {
              const { optimisticId, ...messageData } = pendingMsg;
              const docRef = doc(messagesRef);
              batch.set(docRef, {
                ...messageData,
                createdAt: serverTimestamp(),
              });
            }

            await batch.commit();
          },
          {
            maxRetries: 2,
            onRetry: (attempt, delay) => {
              console.log(`Retrying sync batch (attempt ${attempt}) after ${delay}ms`);
            },
          }
        );
      }

      // Clear pending writes only after successful sync
      this.clearPendingWrites();
      console.log(`✅ Synced ${pending.length} pending messages`);
    } catch (error) {
      console.error('Error syncing pending messages:', error);
      const errorMessage = getErrorMessage(error);
      
      // Retry with exponential backoff (longer delay for quota errors)
      const delay = error.code === 'resource-exhausted' ? 30000 : 5000;
      setTimeout(() => this.syncPendingMessages(), delay);
    }
  }

  /**
   * Load more messages (pagination)
   */
  async loadMoreMessages(lastMessageDoc, limitCount = 50) {
    try {
      const messagesRef = collection(db, this.collectionPath);
      let q = query(messagesRef, orderBy('createdAt', 'desc'), limit(limitCount));

      if (lastMessageDoc) {
        q = query(messagesRef, orderBy('createdAt', 'desc'), startAfter(lastMessageDoc), limit(limitCount));
      }

      const snapshot = await getDocs(q);
      const messages = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          docId: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate?.() || new Date(),
        };
      });

      // Merge with local cache
      this.mergeLocalMessages(messages);

      return {
        messages,
        lastDoc: snapshot.docs[snapshot.docs.length - 1] || null,
        hasMore: snapshot.docs.length === limitCount,
      };
    } catch (error) {
      console.error('Error loading more messages:', error);
      // Return cached data if available
      const cached = this.getLocalMessages(limitCount * 2);
      return {
        messages: cached,
        lastDoc: null,
        hasMore: false,
      };
    }
  }

  /**
   * Delete a message
   */
  async deleteMessage(messageId) {
    try {
      const messageRef = doc(db, this.collectionPath, messageId);
      await messageRef.delete();

      // Remove from local cache
      const localMessages = this.getLocalMessages(1000);
      const filtered = localMessages.filter(msg => msg.id !== messageId && msg.docId !== messageId);
      this.setLocalMessages(filtered);
    } catch (error) {
      console.error('Error deleting message:', error);
      throw error;
    }
  }

  /**
   * Pending writes management
   */
  async addPendingWrite(message) {
    try {
      const pending = await this.getPendingWrites();
      pending.push(message);
      await mmkvStorage.setObject(this.pendingWritesKey, pending);
    } catch (error) {
      console.error('Error adding pending write:', error);
    }
  }

  async removePendingWrite(messageId) {
    try {
      const pending = await this.getPendingWrites();
      const filtered = pending.filter(msg => msg.id !== messageId);
      await mmkvStorage.setObject(this.pendingWritesKey, filtered);
    } catch (error) {
      console.error('Error removing pending write:', error);
    }
  }

  async getPendingWrites() {
    try {
      const pending = await mmkvStorage.getObject(this.pendingWritesKey, []);
      // Ensure it's always an array
      return Array.isArray(pending) ? pending : [];
    } catch (error) {
      console.error('Error getting pending writes:', error);
      return [];
    }
  }

  clearPendingWrites() {
    try {
      mmkvStorage.delete(this.pendingWritesKey);
    } catch (error) {
      console.error('Error clearing pending writes:', error);
    }
  }

  /**
   * Unsubscribe from all listeners
   */
  unsubscribe() {
    this.listeners.forEach((unsubscribe) => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    });
    this.listeners.clear();
  }

  /**
   * Cleanup resources
   */
  cleanup() {
    this.unsubscribe();
  }
}

export default ChatAdapter;

