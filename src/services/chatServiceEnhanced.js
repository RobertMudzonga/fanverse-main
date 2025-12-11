/**
 * Enhanced Chat Service with WhatsApp-like Features
 * 
 * Features:
 * - Message status (sent, delivered, read)
 * - Typing indicators
 * - Reply to messages
 * - Message reactions
 * - Online/offline status
 * - Message search
 * - Media sharing (images, audio, files)
 */

import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  Timestamp,
  increment,
  arrayUnion,
  arrayRemove,
} from 'firebase/firestore';
import { db } from '../config/_firebaseConfig';

// Message statuses
export const MESSAGE_STATUS = {
  SENDING: 'sending',
  SENT: 'sent',
  DELIVERED: 'delivered',
  READ: 'read',
};

/**
 * Send a message with status tracking
 */
export const sendMessage = async (chatId, messageData, isMatchChat = true) => {
  try {
    const collectionName = isMatchChat ? 'matchChats' : 'dms';
    const messagesRef = collection(db, `${collectionName}/${chatId}/messages`);
    
    const message = {
      id: doc(collection(db, 'temp')).id, // Generate ID
      content: messageData.content || messageData.text || '',
      userId: messageData.userId,
      userName: messageData.userName,
      userAvatar: messageData.userAvatar,
      type: messageData.type || 'text', // text, image, audio, file
      mediaUrl: messageData.mediaUrl || null,
      replyTo: messageData.replyTo || null, // Message ID being replied to
      reactions: {}, // { userId: emoji }
      status: MESSAGE_STATUS.SENT,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      readBy: [], // Array of user IDs who read the message
    };

    const messageRef = doc(messagesRef, message.id);
    await setDoc(messageRef, message);

    // Update chat's last message
    await updateChatLastMessage(chatId, message, isMatchChat);

    // Mark as delivered for all participants
    await markMessageAsDelivered(chatId, message.id, isMatchChat);

    return { success: true, messageId: message.id };
  } catch (error) {
    console.error('Error sending message:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Mark message as delivered
 */
export const markMessageAsDelivered = async (chatId, messageId, isMatchChat = true) => {
  try {
    const collectionName = isMatchChat ? 'matchChats' : 'dms';
    const messageRef = doc(db, `${collectionName}/${chatId}/messages`, messageId);
    await updateDoc(messageRef, {
      status: MESSAGE_STATUS.DELIVERED,
    });
  } catch (error) {
    console.error('Error marking message as delivered:', error);
  }
};

/**
 * Mark message as read
 */
export const markMessageAsRead = async (chatId, messageId, userId, isMatchChat = true) => {
  try {
    const collectionName = isMatchChat ? 'matchChats' : 'dms';
    const messageRef = doc(db, `${collectionName}/${chatId}/messages`, messageId);
    const messageSnap = await getDoc(messageRef);
    
    if (messageSnap.exists()) {
      const messageData = messageSnap.data();
      const readBy = messageData.readBy || [];
      
      if (!readBy.includes(userId)) {
        await updateDoc(messageRef, {
          status: MESSAGE_STATUS.READ,
          readBy: arrayUnion(userId),
        });
      }
    }
  } catch (error) {
    console.error('Error marking message as read:', error);
  }
};

/**
 * Mark all messages in chat as read
 */
export const markAllMessagesAsRead = async (chatId, userId, isMatchChat = true) => {
  try {
    const collectionName = isMatchChat ? 'matchChats' : 'dms';
    const messagesRef = collection(db, `${collectionName}/${chatId}/messages`);
    const unreadQuery = query(
      messagesRef,
      where('userId', '!=', userId), // Only mark others' messages as read
      orderBy('createdAt', 'desc'),
      limit(50) // Limit to recent messages for performance
    );

    const snapshot = await getDocs(unreadQuery);
    const batch = [];
    
    snapshot.forEach((docSnap) => {
      const messageData = docSnap.data();
      if (!messageData.readBy?.includes(userId)) {
        batch.push({
          ref: docSnap.ref,
          readBy: arrayUnion(userId),
        });
      }
    });

    // Update all messages
    await Promise.all(
      batch.map(({ ref, readBy }) =>
        updateDoc(ref, {
          status: MESSAGE_STATUS.READ,
          readBy,
        })
      )
    );
  } catch (error) {
    console.error('Error marking all messages as read:', error);
  }
};

/**
 * Add reaction to message
 */
export const addReaction = async (chatId, messageId, userId, emoji, isMatchChat = true) => {
  try {
    const collectionName = isMatchChat ? 'matchChats' : 'dms';
    const messageRef = doc(db, `${collectionName}/${chatId}/messages`, messageId);
    const messageSnap = await getDoc(messageRef);
    
    if (messageSnap.exists()) {
      const messageData = messageSnap.data();
      const reactions = messageData.reactions || {};
      reactions[userId] = emoji;
      
      await updateDoc(messageRef, {
        reactions,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    console.error('Error adding reaction:', error);
  }
};

/**
 * Remove reaction from message
 */
export const removeReaction = async (chatId, messageId, userId, isMatchChat = true) => {
  try {
    const collectionName = isMatchChat ? 'matchChats' : 'dms';
    const messageRef = doc(db, `${collectionName}/${chatId}/messages`, messageId);
    const messageSnap = await getDoc(messageRef);
    
    if (messageSnap.exists()) {
      const messageData = messageSnap.data();
      const reactions = messageData.reactions || {};
      delete reactions[userId];
      
      await updateDoc(messageRef, {
        reactions,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    console.error('Error removing reaction:', error);
  }
};

/**
 * Delete message
 */
export const deleteMessage = async (chatId, messageId, userId, isMatchChat = true) => {
  try {
    const collectionName = isMatchChat ? 'matchChats' : 'dms';
    const messageRef = doc(db, `${collectionName}/${chatId}/messages`, messageId);
    const messageSnap = await getDoc(messageRef);
    
    if (messageSnap.exists() && messageSnap.data().userId === userId) {
      // Soft delete - mark as deleted instead of removing
      await updateDoc(messageRef, {
        deleted: true,
        deletedAt: serverTimestamp(),
        content: 'This message was deleted',
      });
      return { success: true };
    }
    return { success: false, error: 'Unauthorized' };
  } catch (error) {
    console.error('Error deleting message:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Set typing indicator
 */
export const setTypingIndicator = async (chatId, userId, userName, isTyping, isMatchChat = true) => {
  try {
    const collectionName = isMatchChat ? 'matchChats' : 'dms';
    const chatRef = doc(db, collectionName, chatId);
    
    if (isTyping) {
      await updateDoc(chatRef, {
        [`typing.${userId}`]: {
          userId,
          userName,
          timestamp: serverTimestamp(),
        },
      });
    } else {
      const chatSnap = await getDoc(chatRef);
      if (chatSnap.exists()) {
        const typing = chatSnap.data().typing || {};
        delete typing[userId];
        await updateDoc(chatRef, { typing });
      }
    }
  } catch (error) {
    console.error('Error setting typing indicator:', error);
  }
};

/**
 * Subscribe to typing indicators
 */
export const subscribeToTypingIndicators = (chatId, callback, isMatchChat = true) => {
  const collectionName = isMatchChat ? 'matchChats' : 'dms';
  const chatRef = doc(db, collectionName, chatId);
  
  return onSnapshot(chatRef, (snap) => {
    if (snap.exists()) {
      const typing = snap.data().typing || {};
      callback(typing);
    } else {
      callback({});
    }
  });
};

/**
 * Set user online status
 */
export const setUserOnlineStatus = async (userId, isOnline) => {
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      isOnline,
      lastSeen: serverTimestamp(),
    });
  } catch (error) {
    console.error('Error setting online status:', error);
  }
};

/**
 * Subscribe to user online status
 */
export const subscribeToUserStatus = (userId, callback) => {
  const userRef = doc(db, 'users', userId);
  return onSnapshot(userRef, (snap) => {
    if (snap.exists()) {
      const data = snap.data();
      callback({
        isOnline: data.isOnline || false,
        lastSeen: data.lastSeen?.toDate() || null,
      });
    }
  });
};

/**
 * Search messages in chat
 */
export const searchMessages = async (chatId, searchQuery, isMatchChat = true, limitCount = 50) => {
  try {
    const collectionName = isMatchChat ? 'matchChats' : 'dms';
    const messagesRef = collection(db, `${collectionName}/${chatId}/messages`);
    
    // Note: Firestore doesn't support full-text search natively
    // This is a simple implementation - consider using Algolia or similar for production
    const allMessagesQuery = query(
      messagesRef,
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );
    
    const snapshot = await getDocs(allMessagesQuery);
    const results = [];
    
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      const content = (data.content || '').toLowerCase();
      const searchLower = searchQuery.toLowerCase();
      
      if (content.includes(searchLower) && !data.deleted) {
        results.push({
          id: docSnap.id,
          ...data,
          createdAt: data.createdAt?.toDate() || new Date(),
        });
      }
    });
    
    return results;
  } catch (error) {
    console.error('Error searching messages:', error);
    return [];
  }
};

/**
 * Get message by ID
 */
export const getMessageById = async (chatId, messageId, isMatchChat = true) => {
  try {
    const collectionName = isMatchChat ? 'matchChats' : 'dms';
    const messageRef = doc(db, `${collectionName}/${chatId}/messages`, messageId);
    const messageSnap = await getDoc(messageRef);
    
    if (messageSnap.exists()) {
      return {
        id: messageSnap.id,
        ...messageSnap.data(),
        createdAt: messageSnap.data().createdAt?.toDate() || new Date(),
      };
    }
    return null;
  } catch (error) {
    console.error('Error getting message:', error);
    return null;
  }
};

/**
 * Update chat's last message
 */
export const updateChatLastMessage = async (chatId, message, isMatchChat = true) => {
  try {
    const collectionName = isMatchChat ? 'matchChats' : 'dms';
    const chatRef = doc(db, collectionName, chatId);
    await updateDoc(chatRef, {
      lastMessage: message.content || message.text || '',
      lastMessageAt: serverTimestamp(),
      lastMessageUserId: message.userId,
      lastMessageUserName: message.userName,
    });
  } catch (error) {
    console.error('Error updating chat last message:', error);
  }
};

// Re-export functions from original chatService
export {
  getOrCreateMatchChat,
  joinMatchChat,
  getUserMatchChats,
  getOrCreateDM,
  getUserDMs,
  subscribeParticipantSettings,
  updateParticipantSettings,
} from './chatService';

