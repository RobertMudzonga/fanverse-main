// src/services/communityService.js
// Service for fetching community highlights from blogs, news, and match chats

import { collection, query, orderBy, limit, getDocs, Timestamp, where } from 'firebase/firestore';
import { db } from '../config/_firebaseConfig';
import { getBlogPosts } from './blogService';

/**
 * Convert Firestore timestamp to time ago string
 */
const getTimeAgo = (timestamp) => {
  if (!timestamp) return 'Unknown';
  
  const date = timestamp instanceof Timestamp ? timestamp.toDate() : new Date(timestamp);
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);
  
  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
  if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 604800)}w ago`;
  return `${Math.floor(diffInSeconds / 2592000)}mo ago`;
};

/**
 * Fetch the most recently updated chat (based on lastMessageAt)
 */
export const fetchLatestChat = async () => {
  try {
    const matchChatsRef = collection(db, 'matchChats');
    const matchChatsQuery = query(
      matchChatsRef,
      orderBy('lastMessageAt', 'desc'),
      limit(5) // Get top 5 most recently updated chats to find one with a valid message
    );
    const matchChatsSnapshot = await getDocs(matchChatsQuery);

    if (matchChatsSnapshot.empty) {
      return null;
    }

    // Find the first chat with a valid recent message
    for (const chatDoc of matchChatsSnapshot.docs) {
      const chatData = chatDoc.data();
      
      // Skip if no lastMessageAt or no lastMessage
      if (!chatData.lastMessageAt || !chatData.lastMessage) {
        continue;
      }

      // Get the latest message from this chat
      const messagesRef = collection(db, `matchChats/${chatDoc.id}/messages`);
      const messagesQuery = query(
        messagesRef,
        orderBy('createdAt', 'desc'),
        limit(1)
      );
      
      try {
        const messagesSnapshot = await getDocs(messagesQuery);
        if (messagesSnapshot.empty) {
          continue; // Try next chat
        }

        const messageDoc = messagesSnapshot.docs[0];
        const messageData = messageDoc.data();
        
        // Skip system/bot messages
        if (messageData.userId === 'system') {
          continue; // Try next chat
        }

        // Found a valid chat with a valid message
        return {
          id: `chat_${chatDoc.id}_${messageDoc.id}`,
          type: 'chat',
          chatGroupId: chatDoc.id,
          fixtureId: chatData.fixtureId || null,
          user: messageData.userName || messageData.user || 'User',
          time: getTimeAgo(messageData.createdAt),
          post: messageData.content || messageData.text || chatData.lastMessage || '',
          likes: 0,
          comments: 0,
          sourceTitle: chatData.matchName || 'Match Chat',
          createdAt: messageData.createdAt?.toDate() || chatData.lastMessageAt?.toDate() || new Date(),
          lastMessageAt: chatData.lastMessageAt?.toDate() || new Date(),
          homeTeam: chatData.homeTeam,
          awayTeam: chatData.awayTeam,
          homeTeamLogo: chatData.homeTeamLogo,
          awayTeamLogo: chatData.awayTeamLogo,
          leagueName: chatData.leagueName,
          status: chatData.status,
        };
      } catch (msgError) {
        console.warn(`Error fetching messages for chat ${chatDoc.id}:`, msgError);
        continue; // Try next chat
      }
    }

    // No valid chat found
    return null;
  } catch (error) {
    console.warn('Error fetching latest chat:', error);
    return null;
  }
};

/**
 * Fetch multiple recent chats with their latest messages
 * Returns an array of chats sorted by most recent message
 * Only includes chats with messages from the last 3 days (72 hours)
 */
export const fetchRecentChats = async (limitCount = 5) => {
  try {
    // Calculate cutoff date - only show chats with messages from last 3 days (72 hours)
    // This ensures only truly recent chats appear on home screen
    const now = new Date();
    const cutoffDate = new Date(now);
    cutoffDate.setHours(cutoffDate.getHours() - 72); // 3 days ago (72 hours)
    
    const matchChatsRef = collection(db, 'matchChats');
    const cutoffTimestamp = Timestamp.fromDate(cutoffDate);
    
    // Try to filter at database level first (more efficient)
    let matchChatsSnapshot;
    try {
      const matchChatsQuery = query(
        matchChatsRef,
        where('lastMessageAt', '>=', cutoffTimestamp),
        orderBy('lastMessageAt', 'desc'),
        limit(limitCount * 10)
      );
      matchChatsSnapshot = await getDocs(matchChatsQuery);
    } catch (queryError) {
      // If query fails (e.g., missing index), fallback to query without where clause
      // and filter client-side
      console.warn('Query with date filter failed, using client-side filtering:', queryError.message);
      const fallbackQuery = query(
        matchChatsRef,
        orderBy('lastMessageAt', 'desc'),
        limit(limitCount * 15) // Query even more to account for client-side filtering
      );
      matchChatsSnapshot = await getDocs(fallbackQuery);
    }

    if (matchChatsSnapshot.empty) {
      return [];
    }

    const recentChats = [];
    const processedChatIds = new Set();

    for (const chatDoc of matchChatsSnapshot.docs) {
      // Continue processing until we find enough recent chats
      // Don't break early - we need to filter out old chats

      const chatData = chatDoc.data();
      
      // Skip if no lastMessageAt or no lastMessage
      if (!chatData.lastMessageAt || !chatData.lastMessage) {
        continue;
      }

      // Check if chat's lastMessageAt is too old (older than 3 days)
      const chatLastMessageAt = chatData.lastMessageAt?.toDate ? chatData.lastMessageAt.toDate() : new Date(chatData.lastMessageAt);
      if (chatLastMessageAt < cutoffDate) {
        continue; // Skip old chats (older than 72 hours)
      }

      // Skip duplicates
      if (processedChatIds.has(chatDoc.id)) {
        continue;
      }

      // Get the latest message from this chat
      const messagesRef = collection(db, `matchChats/${chatDoc.id}/messages`);
      const messagesQuery = query(
        messagesRef,
        orderBy('createdAt', 'desc'),
        limit(1)
      );
      
      try {
        const messagesSnapshot = await getDocs(messagesQuery);
        if (messagesSnapshot.empty) {
          continue;
        }

        const messageDoc = messagesSnapshot.docs[0];
        const messageData = messageDoc.data();
        
        // Skip system/bot messages
        if (messageData.userId === 'system') {
          continue;
        }

        // Check if the actual message is recent (within last 3 days / 72 hours)
        const messageDate = messageData.createdAt?.toDate ? messageData.createdAt.toDate() : new Date(messageData.createdAt);
        if (messageDate < cutoffDate) {
          continue; // Skip chats with messages older than 72 hours
        }

        processedChatIds.add(chatDoc.id);

        // Add valid chat with latest message
        recentChats.push({
          id: chatDoc.id,
          type: 'chat',
          chatGroupId: chatDoc.id,
          fixtureId: chatData.fixtureId || null,
          userName: messageData.userName || messageData.user || 'User',
          lastMessage: messageData.content || messageData.text || chatData.lastMessage || '',
          lastMessageAt: messageDate,
          time: getTimeAgo(messageData.createdAt),
          matchName: chatData.matchName || 'Match Chat',
          homeTeam: chatData.homeTeam,
          awayTeam: chatData.awayTeam,
          homeTeamLogo: chatData.homeTeamLogo,
          awayTeamLogo: chatData.awayTeamLogo,
          leagueName: chatData.leagueName,
          status: chatData.status,
          participantCount: chatData.participantCount || 0,
          messageCount: chatData.messageCount || 0,
        });
        
        // Break only when we have enough recent chats
        if (recentChats.length >= limitCount) break;
      } catch (msgError) {
        console.warn(`Error fetching messages for chat ${chatDoc.id}:`, msgError);
        continue;
      }
    }

    // Sort by lastMessageAt (most recent first)
    recentChats.sort((a, b) => {
      const timeA = a.lastMessageAt?.getTime() || 0;
      const timeB = b.lastMessageAt?.getTime() || 0;
      return timeB - timeA;
    });

    return recentChats;
  } catch (error) {
    // Handle permission errors gracefully for guest users
    if (error.code === 'permission-denied' || error.message?.includes('permissions')) {
      // Guest users don't have permission - return empty array silently
      return [];
    }
    console.warn('Error fetching recent chats:', error);
    return [];
  }
};

/**
 * Fetch community highlights from blogs only (chats are shown separately in Recent Chats section)
 */
export const fetchCommunityHighlights = async (limitCount = 5) => {
  try {
    const highlights = [];

    // Fetch recent blog posts only (chats are displayed separately at the top)
    try {
      const blogResult = await getBlogPosts({ limitCount: limitCount * 2 }); // Fetch more to allow sorting
      if (blogResult.success && blogResult.posts) {
        blogResult.posts.forEach(post => {
          highlights.push({
            id: `blog_${post.id}`,
            type: 'blog',
            postId: post.id,
            user: post.author || 'Anonymous',
            time: post.timeAgo || getTimeAgo(post.createdAt),
            post: post.summary || post.title || 'New blog post',
            likes: post.likes || 0,
            comments: post.comments || 0,
            sourceTitle: post.title || 'Blog Post',
            createdAt: post.createdAt,
          });
        });
      }
    } catch (error) {
      console.warn('Error fetching blog highlights:', error);
    }

    // Sort by creation time (newest first)
    highlights.sort((a, b) => {
      const timeA = a.createdAt instanceof Date ? a.createdAt.getTime() : new Date(a.createdAt).getTime();
      const timeB = b.createdAt instanceof Date ? b.createdAt.getTime() : new Date(b.createdAt).getTime();
      return timeB - timeA;
    });

    // Return top N highlights
    return highlights.slice(0, limitCount);
  } catch (error) {
    console.error('Error fetching community highlights:', error);
    return [];
  }
};

