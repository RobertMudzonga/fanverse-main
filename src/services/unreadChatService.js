// src/services/unreadChatService.js
// Service for tracking unread messages in chats

import { collection, query, where, orderBy, getDocs, onSnapshot, Timestamp, doc, getDoc } from 'firebase/firestore';
import { db } from '../config/_firebaseConfig';

/**
 * Get unread message count for a specific chat
 * Compares lastMessageAt with user's lastSeen timestamp
 */
export const getUnreadCountForChat = async (chatId, userId, lastSeen) => {
  try {
    if (!chatId || !userId) return 0;

    // Get chat's last message timestamp
    const chatRef = doc(db, 'matchChats', chatId);
    const chatSnap = await getDoc(chatRef);
    
    if (!chatSnap.exists()) return 0;

    const chatData = chatSnap.data();
    const lastMessageAt = chatData.lastMessageAt?.toDate?.() || chatData.lastMessageAt || null;

    if (!lastMessageAt) return 0;

    // If user has never seen the chat, count all messages
    if (!lastSeen) {
      // Count all non-system messages
      const messagesRef = collection(db, `matchChats/${chatId}/messages`);
      const messagesQuery = query(
        messagesRef,
        where('type', '!=', 'system'),
        where('userId', '!=', userId) // Don't count own messages
      );
      const snapshot = await getDocs(messagesQuery);
      return snapshot.size;
    }

    const lastSeenDate = lastSeen instanceof Date ? lastSeen : lastSeen.toDate?.() || new Date(lastSeen);
    
    // If last message is after last seen, count unread messages
    if (lastMessageAt > lastSeenDate) {
      const messagesRef = collection(db, `matchChats/${chatId}/messages`);
      const messagesQuery = query(
        messagesRef,
        where('createdAt', '>', Timestamp.fromDate(lastSeenDate)),
        where('type', '!=', 'system'),
        where('userId', '!=', userId) // Don't count own messages
      );
      const snapshot = await getDocs(messagesQuery);
      return snapshot.size;
    }

    return 0;
  } catch (error) {
    console.error('Error getting unread count for chat:', error);
    return 0;
  }
};

/**
 * Get total unread message count across all chats
 */
export const getTotalUnreadCount = async (userId) => {
  try {
    if (!userId) return 0;

    // Get all match chats
    const matchChatsRef = collection(db, 'matchChats');
    const matchChatsSnapshot = await getDocs(matchChatsRef);

    let totalUnread = 0;

    // Check each chat for unread messages
    for (const chatDoc of matchChatsSnapshot.docs) {
      const chatId = chatDoc.id;
      const chatData = chatDoc.data();
      
      // Get user's last seen for this chat
      const participantRef = doc(db, 'matchChats', chatId, 'participants', userId);
      const participantSnap = await getDoc(participantRef);
      
      const lastSeen = participantSnap.exists() 
        ? participantSnap.data().lastSeen?.toDate?.() || participantSnap.data().lastSeen 
        : null;

      const lastMessageAt = chatData.lastMessageAt?.toDate?.() || chatData.lastMessageAt || null;

      if (!lastMessageAt) continue;

      // If user has never seen the chat, count all messages
      if (!lastSeen) {
        const messagesRef = collection(db, `matchChats/${chatId}/messages`);
        const messagesQuery = query(
          messagesRef,
          where('type', '!=', 'system'),
          where('userId', '!=', userId)
        );
        const snapshot = await getDocs(messagesQuery);
        totalUnread += snapshot.size;
        continue;
      }

      const lastSeenDate = lastSeen instanceof Date ? lastSeen : lastSeen.toDate?.() || new Date(lastSeen);
      
      if (lastMessageAt > lastSeenDate) {
        const messagesRef = collection(db, `matchChats/${chatId}/messages`);
        const messagesQuery = query(
          messagesRef,
          where('createdAt', '>', Timestamp.fromDate(lastSeenDate)),
          where('type', '!=', 'system'),
          where('userId', '!=', userId)
        );
        const snapshot = await getDocs(messagesQuery);
        totalUnread += snapshot.size;
      }
    }

    return totalUnread;
  } catch (error) {
    console.error('Error getting total unread count:', error);
    return 0;
  }
};

/**
 * Subscribe to total unread count (real-time updates)
 * Optimized: Only checks chats where user is a participant
 */
export const subscribeToUnreadCount = (userId, callback) => {
  if (!userId) {
    callback({ success: false, count: 0 });
    return () => {};
  }

  // Subscribe to user's participant documents to get list of chats they're in
  const participantsRef = collection(db, 'matchChats');
  
  // We'll subscribe to matchChats and filter by checking participants
  // This is more efficient than checking all chats
  const matchChatsRef = collection(db, 'matchChats');
  
  return onSnapshot(
    matchChatsRef,
    async (snapshot) => {
      try {
        let totalUnread = 0;
        const checkPromises = [];

        // Check each chat for unread messages (only if user is participant)
        for (const chatDoc of snapshot.docs) {
          const chatId = chatDoc.id;
          const chatData = chatDoc.data();
          
          // Check if user is a participant (async check)
          const checkPromise = (async () => {
            const participantRef = doc(db, 'matchChats', chatId, 'participants', userId);
            const participantSnap = await getDoc(participantRef);
            
            // Only count if user is a participant
            if (!participantSnap.exists()) return 0;
            
            const lastSeen = participantSnap.data().lastSeen?.toDate?.() || participantSnap.data().lastSeen || null;
            const lastMessageAt = chatData.lastMessageAt?.toDate?.() || chatData.lastMessageAt || null;

            if (!lastMessageAt) return 0;

            // If user has never seen the chat, count all messages
            if (!lastSeen) {
              const messagesRef = collection(db, `matchChats/${chatId}/messages`);
              const messagesQuery = query(
                messagesRef,
                where('type', '!=', 'system'),
                where('userId', '!=', userId)
              );
              const messagesSnapshot = await getDocs(messagesQuery);
              return messagesSnapshot.size;
            }

            const lastSeenDate = lastSeen instanceof Date ? lastSeen : lastSeen.toDate?.() || new Date(lastSeen);
            
            if (lastMessageAt > lastSeenDate) {
              const messagesRef = collection(db, `matchChats/${chatId}/messages`);
              const messagesQuery = query(
                messagesRef,
                where('createdAt', '>', Timestamp.fromDate(lastSeenDate)),
                where('type', '!=', 'system'),
                where('userId', '!=', userId)
              );
              const messagesSnapshot = await getDocs(messagesQuery);
              return messagesSnapshot.size;
            }

            return 0;
          })();
          
          checkPromises.push(checkPromise);
        }

        const results = await Promise.all(checkPromises);
        totalUnread = results.reduce((sum, count) => sum + count, 0);

        callback({ success: true, count: totalUnread });
      } catch (error) {
        console.error('Error calculating unread count:', error);
        callback({ success: false, count: 0, error: error.message });
      }
    },
    (error) => {
      console.error('Error in unread count subscription:', error);
      callback({ success: false, count: 0, error: error.message });
    }
  );
};

