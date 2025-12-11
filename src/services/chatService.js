// src/services/chatService.js
// Service for managing match chats and DMs

import { collection, doc, getDoc, setDoc, serverTimestamp, query, where, getDocs, orderBy, limit, onSnapshot, Timestamp, deleteDoc } from 'firebase/firestore';
import { db } from '../config/_firebaseConfig';

/**
 * Create or get match chat thread
 * Match threads are created automatically for each fixture
 */
export const getOrCreateMatchChat = async (fixtureId, matchInfo = {}) => {
  // Validate fixtureId
  if (!fixtureId || fixtureId === 'undefined' || fixtureId === 'null') {
    const error = new Error('Invalid fixtureId: fixtureId is required and cannot be undefined');
    console.error('Error creating/getting match chat:', error);
    throw error;
  }

  // Convert to string and clean
  const cleanFixtureId = String(fixtureId).trim();
  if (!cleanFixtureId || cleanFixtureId === 'undefined') {
    const error = new Error(`Invalid fixtureId: "${fixtureId}" is not a valid fixture ID`);
    console.error('Error creating/getting match chat:', error);
    throw error;
  }

  try {
    const chatId = `match_${cleanFixtureId}`;
    const chatRef = doc(db, 'matchChats', chatId);
    let chatExists = false;
    
    try {
      const chatSnap = await getDoc(chatRef);
      chatExists = chatSnap.exists();
    } catch (readErr) {
      // If offline read fails, check if it's a network error
      if (readErr.code === 'unavailable' || readErr.message?.includes('offline')) {
        console.warn('Chat read failed (offline), will attempt to create when online:', readErr?.message);
        // Return chatId anyway - it will be created when online
        return chatId;
      }
      // For other errors, log and continue
      console.warn('Chat read failed, attempting optimistic create:', readErr?.message);
    }

    if (!chatExists) {
      try {
        // Prepare chat data with validation
        const chatData = {
          id: chatId,
          type: 'match',
          fixtureId: cleanFixtureId, // Use cleaned fixtureId
          matchName: matchInfo.matchName || `${matchInfo.homeTeam || 'Team 1'} vs ${matchInfo.awayTeam || 'Team 2'}`,
          homeTeam: matchInfo.homeTeam || 'Team 1',
          awayTeam: matchInfo.awayTeam || 'Team 2',
          homeTeamLogo: matchInfo.homeTeamLogo || null,
          awayTeamLogo: matchInfo.awayTeamLogo || null,
          leagueName: matchInfo.leagueName || 'Unknown League',
          leagueId: matchInfo.leagueId || null,
          status: matchInfo.status || 'NS',
          createdAt: serverTimestamp(),
          lastMessageAt: null,
          lastMessage: null,
          participantCount: 0,
        };

        // Handle kickOffTime - convert Date to Timestamp if needed
        if (matchInfo.kickOffTime) {
          if (matchInfo.kickOffTime instanceof Date) {
            // Convert Date to Firestore Timestamp
            chatData.kickOffTime = Timestamp.fromDate(matchInfo.kickOffTime);
          } else if (typeof matchInfo.kickOffTime === 'string') {
            // Try to parse string date
            const date = new Date(matchInfo.kickOffTime);
            if (!isNaN(date.getTime())) {
              chatData.kickOffTime = Timestamp.fromDate(date);
            } else {
              chatData.kickOffTime = serverTimestamp();
            }
          } else {
            chatData.kickOffTime = matchInfo.kickOffTime;
          }
        } else {
          chatData.kickOffTime = serverTimestamp();
        }

        // Create or merge new match chat thread
        await setDoc(chatRef, chatData, { merge: true });
      } catch (createErr) {
        // If offline, return chatId anyway - it will sync when online
        if (createErr.code === 'unavailable' || createErr.message?.includes('offline')) {
          console.warn('Chat creation failed (offline), will sync when online:', createErr?.message);
          return chatId;
        }
        console.error('Error creating match chat:', createErr);
        throw createErr;
      }
    }

    return chatId;
  } catch (error) {
    console.error('Error creating/getting match chat:', error);
    throw error;
  }
};

/**
 * Mark user as participant in match chat
 */
export const joinMatchChat = async (userId, chatId) => {
  try {
    const participantRef = doc(db, 'matchChats', chatId, 'participants', userId);
    await setDoc(participantRef, {
      userId: userId,
      joinedAt: serverTimestamp(),
      // Do not override user preferences if already present
    }, { merge: true });

    // Update participant count (optional optimization)
    try {
      const chatRef = doc(db, 'matchChats', chatId);
      const participantsSnapshot = await getDocs(collection(db, 'matchChats', chatId, 'participants'));
      await setDoc(chatRef, {
        participantCount: participantsSnapshot.size,
      }, { merge: true });
    } catch (countError) {
      // Non-critical error, continue
      console.warn('Error updating participant count:', countError);
    }
  } catch (error) {
    console.error('Error joining match chat:', error);
    throw error;
  }
};

/**
 * Subscribe to participant settings (e.g., muteBot) for a match chat
 */
export const subscribeParticipantSettings = (chatId, userId, callback) => {
  const participantRef = doc(db, 'matchChats', chatId, 'participants', userId);
  return onSnapshot(participantRef, (snap) => {
    callback(snap.exists() ? snap.data() : null);
  });
};

/**
 * Update participant settings (partial merge)
 */
export const updateParticipantSettings = async (chatId, userId, partialSettings) => {
  const participantRef = doc(db, 'matchChats', chatId, 'participants', userId);
  await setDoc(participantRef, { ...partialSettings }, { merge: true });
};

/**
 * Get all match chats user has interacted with
 * Includes chats where user is a participant OR has sent messages
 * Optimized: Checks participants first (faster), then checks messages if needed
 */
export const getUserMatchChats = async (userId) => {
  try {
    const participantChats = [];
    const chatIdsToCheck = new Set();
    
    // Step 1: Get all match chats
    const allMatchChatsRef = collection(db, 'matchChats');
    const matchChatsSnapshot = await getDocs(allMatchChatsRef);
    
    // Step 2: Check participants first (faster - direct document read)
    const participantChecks = [];
    for (const chatDoc of matchChatsSnapshot.docs) {
      const chatId = chatDoc.id;
      const participantRef = doc(db, 'matchChats', chatId, 'participants', userId);
      participantChecks.push(
        getDoc(participantRef).then(participantSnap => ({
          chatId,
          chatDoc,
          isParticipant: participantSnap.exists(),
        }))
      );
    }
    
    const participantResults = await Promise.all(participantChecks);
    
    // Step 3: Separate chats where user is participant vs needs message check
    const chatsWithParticipant = [];
    const chatsNeedingMessageCheck = [];
    
    participantResults.forEach(({ chatId, chatDoc, isParticipant }) => {
      if (isParticipant) {
        chatsWithParticipant.push({ chatId, chatDoc });
      } else {
        chatsNeedingMessageCheck.push({ chatId, chatDoc });
      }
    });
    
    // Step 4: Add chats where user is already a participant
    chatsWithParticipant.forEach(({ chatId, chatDoc }) => {
      const chatData = chatDoc.data();
      participantChats.push({
        id: chatId,
        ...chatData,
        homeTeam: chatData.homeTeam || null,
        awayTeam: chatData.awayTeam || null,
        homeTeamLogo: chatData.homeTeamLogo || null,
        awayTeamLogo: chatData.awayTeamLogo || null,
        matchName: chatData.matchName || chatData.matchName || 'Match Chat',
        leagueName: chatData.leagueName || null,
        status: chatData.status || 'NS',
        lastMessageAt: chatData.lastMessageAt?.toDate() || chatData.createdAt?.toDate() || new Date(),
      });
    });
    
    // Step 5: Check messages for chats where user is not a participant
    // Only check a reasonable number to avoid performance issues
    const messageChecks = chatsNeedingMessageCheck.slice(0, 50).map(async ({ chatId, chatDoc }) => {
      try {
        const messagesRef = collection(db, `matchChats/${chatId}/messages`);
        const userMessagesQuery = query(
          messagesRef,
          where('userId', '==', userId),
          limit(1)
        );
        const userMessagesSnap = await getDocs(userMessagesQuery);
        
        if (!userMessagesSnap.empty) {
          // User has sent messages - auto-join as participant
          const participantRef = doc(db, 'matchChats', chatId, 'participants', userId);
          try {
            await setDoc(participantRef, {
              userId: userId,
              joinedAt: serverTimestamp(),
            }, { merge: true });
          } catch (joinError) {
            console.warn(`Error auto-joining chat ${chatId}:`, joinError);
          }
          
          const chatData = chatDoc.data();
          return {
            id: chatId,
            ...chatData,
            homeTeam: chatData.homeTeam || null,
            awayTeam: chatData.awayTeam || null,
            homeTeamLogo: chatData.homeTeamLogo || null,
            awayTeamLogo: chatData.awayTeamLogo || null,
            matchName: chatData.matchName || chatData.matchName || 'Match Chat',
            leagueName: chatData.leagueName || null,
            status: chatData.status || 'NS',
            lastMessageAt: chatData.lastMessageAt?.toDate() || chatData.createdAt?.toDate() || new Date(),
          };
        }
        return null;
      } catch (messageCheckError) {
        // If query fails (e.g., missing index), skip this chat
        console.warn(`Error checking messages for chat ${chatId}:`, messageCheckError);
        return null;
      }
    });
    
    const messageResults = await Promise.all(messageChecks);
    const chatsFromMessages = messageResults.filter(chat => chat !== null);
    
    // Combine all chats
    const allChats = [...participantChats, ...chatsFromMessages];
    
    // Sort by last message time
    return allChats.sort((a, b) => b.lastMessageAt - a.lastMessageAt);
  } catch (error) {
    console.error('Error getting user match chats:', error);
    return [];
  }
};

/**
 * Create or get DM thread between two users
 */
export const getOrCreateDM = async (userId1, userId2, user1Info, user2Info) => {
  try {
    // Create consistent DM ID (smaller ID first)
    const [smallerId, largerId] = [userId1, userId2].sort();
    const dmId = `dm_${smallerId}_${largerId}`;
    const dmRef = doc(db, 'dms', dmId);
    const dmSnap = await getDoc(dmRef);

    if (!dmSnap.exists()) {
      await setDoc(dmRef, {
        id: dmId,
        type: 'dm',
        participants: [userId1, userId2],
        participantInfo: {
          [userId1]: {
            name: user1Info.name,
            avatar: user1Info.avatar,
          },
          [userId2]: {
            name: user2Info.name,
            avatar: user2Info.avatar,
          },
        },
        createdAt: serverTimestamp(),
        lastMessageAt: null,
        lastMessage: null,
      });
    }

    return dmId;
  } catch (error) {
    console.error('Error creating/getting DM:', error);
    throw error;
  }
};

/**
 * Get all DMs for a user
 */
export const getUserDMs = async (userId) => {
  try {
    const dmsRef = collection(db, 'dms');
    const dmsSnapshot = await getDocs(
      query(dmsRef, where('participants', 'array-contains', userId))
    );

    const dms = [];
    dmsSnapshot.forEach((doc) => {
      const data = doc.data();
      // Get the other participant's info
      const otherParticipantId = data.participants.find(id => id !== userId);
      const otherParticipantInfo = data.participantInfo[otherParticipantId] || {};
      
      dms.push({
        id: doc.id,
        ...data,
        otherParticipant: {
          id: otherParticipantId,
          ...otherParticipantInfo,
        },
        lastMessageAt: data.lastMessageAt?.toDate() || data.createdAt?.toDate() || new Date(),
      });
    });

    return dms.sort((a, b) => b.lastMessageAt - a.lastMessageAt);
  } catch (error) {
    console.error('Error getting user DMs:', error);
    return [];
  }
};

/**
 * Update chat's last message
 */
export const updateChatLastMessage = async (chatId, message, isMatchChat = true) => {
  try {
    const collectionName = isMatchChat ? 'matchChats' : 'dms';
    const chatRef = doc(db, collectionName, chatId);
    await setDoc(chatRef, {
      lastMessage: message.content || message.text || '',
      lastMessageAt: serverTimestamp(),
    }, { merge: true });
  } catch (error) {
    console.error('Error updating chat last message:', error);
  }
};

/**
 * Clean up old chat messages (older than 1 hour)
 * This should be called periodically or when chat is opened
 */
export const cleanupOldChatMessages = async (chatId, isMatchChat = true) => {
  try {
    const collectionPath = isMatchChat 
      ? `matchChats/${chatId}/messages`
      : `dms/${chatId}/messages`;
    
    const oneHourAgo = Timestamp.fromDate(new Date(Date.now() - 60 * 60 * 1000));
    
    // Try with orderBy first (requires index)
    let oldMessagesQuery;
    try {
      oldMessagesQuery = query(
        collection(db, collectionPath),
        where('createdAt', '<', oneHourAgo),
        orderBy('createdAt', 'asc'),
        limit(100) // Process in batches to avoid timeout
      );
    } catch (indexError) {
      // If index doesn't exist, try without orderBy (slower but works)
      console.warn('Index not available, using alternative query:', indexError);
      oldMessagesQuery = query(
        collection(db, collectionPath),
        where('createdAt', '<', oneHourAgo),
        limit(100)
      );
    }
    
    const snapshot = await getDocs(oldMessagesQuery);
    
    if (snapshot.empty) {
      return { success: true, deletedCount: 0 };
    }
    
    // Delete old messages in batches
    const batch = [];
    let deletedCount = 0;
    
    snapshot.forEach((docSnap) => {
      batch.push(docSnap.ref);
    });
    
    // Firestore batch write limit is 500, but we're using 100 per batch
    if (batch.length > 0) {
      // Use Promise.all for parallel deletion (Firestore allows this)
      await Promise.all(
        batch.map(ref => ref.delete().catch(err => {
          console.warn('Error deleting message:', err);
          return null;
        }))
      );
      deletedCount = batch.length;
      
      // If we deleted 100 messages, there might be more - recursively clean up
      if (batch.length === 100) {
        const nextResult = await cleanupOldChatMessages(chatId, isMatchChat);
        deletedCount += nextResult.deletedCount || 0;
      }
    }
    
    return { success: true, deletedCount };
  } catch (error) {
    console.error('Error cleaning up old chat messages:', error);
    return { success: false, deletedCount: 0, error: error.message };
  }
};

/**
 * Clean up all old messages across all chats (called from ChatsScreen)
 */
export const cleanupAllOldChatMessages = async (chatIds, isMatchChat = true) => {
  try {
    const cleanupPromises = chatIds.map(chatId => 
      cleanupOldChatMessages(chatId, isMatchChat).catch(err => {
        console.warn(`Error cleaning up chat ${chatId}:`, err);
        return { success: false, deletedCount: 0 };
      })
    );
    
    const results = await Promise.all(cleanupPromises);
    const totalDeleted = results.reduce((sum, r) => sum + (r.deletedCount || 0), 0);
    
    return { success: true, deletedCount: totalDeleted, chatCount: chatIds.length };
  } catch (error) {
    console.error('Error cleaning up all old chat messages:', error);
    return { success: false, deletedCount: 0, error: error.message };
  }
};

