// app/(tabs)/ChatsScreen.js
// Refactored: Shows only user-joined chats and DMs (WhatsApp/Reddit inbox style)

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  Image, 
  TouchableOpacity, 
  ActivityIndicator,
  RefreshControl,
  Animated,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { getUserMatchChats, getUserDMs, cleanupAllOldChatMessages } from '../../src/services/chatService';
import { useAuth } from '../../src/context/AuthContext';
import { useTheme } from '../../src/context/ThemeContext';
import { collection, query, where, orderBy, limit, onSnapshot, getDocs } from 'firebase/firestore';
import { db } from '../../src/config/_firebaseConfig';
import { SkeletonCard } from '../../src/components/SkeletonLoader';

// Memoized chat item component for performance
const ChatItem = React.memo(({ item, onPress, isDM }) => {
  const { theme } = useTheme();
  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, []);

  const formatTime = (date) => {
    if (!date) return '';
    const now = new Date();
    const chatDate = date instanceof Date ? date : date.toDate();
    const diffMs = now - chatDate;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'now';
    if (diffMins < 60) return `${diffMins}m`;
    if (diffHours < 24) return `${diffHours}h`;
    if (diffDays < 7) return `${diffDays}d`;
    return chatDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getDisplayName = () => {
    if (isDM) {
      return item.otherParticipant?.name || 'Unknown User';
    }
    return item.matchName || 'Match Chat';
  };

  const getAvatar = () => {
    if (isDM) {
      const avatar = item.otherParticipant?.avatar;
      return (avatar && avatar.trim() !== '') ? avatar : 'https://cdn-icons-png.flaticon.com/512/149/149071.png';
    }
    // For match chats, show first team logo or default
    // Check both top-level and nested matchInfo for logos
    const homeLogo = (item.homeTeamLogo || item.matchInfo?.homeTeamLogo)?.trim() || '';
    const awayLogo = (item.awayTeamLogo || item.matchInfo?.awayTeamLogo)?.trim() || '';
    const logo = (homeLogo !== '') ? homeLogo : (awayLogo !== '') ? awayLogo : null;
    return logo || 'https://cdn-icons-png.flaticon.com/512/149/149071.png';
  };

  const getLastMessage = () => {
    if (item.lastMessage) {
      return item.lastMessage.length > 50 
        ? `${item.lastMessage.substring(0, 50)}...` 
        : item.lastMessage;
    }
    if (isDM) {
      return 'No messages yet';
    }
    return 'Tap to join the conversation';
  };

  return (
    <Animated.View style={{ opacity: fadeAnim }}>
      <TouchableOpacity 
        style={[styles.chatItem, { backgroundColor: theme.cardBackground, borderBottomColor: theme.inputBorder }]}
        onPress={() => onPress(item)}
        activeOpacity={0.7}
      >
        {/* Avatar */}
        <View style={styles.avatarContainer}>
          <Image 
            source={{ uri: getAvatar() }} 
            style={[styles.avatar, { backgroundColor: theme.inputBorder }]}
            defaultSource={{ uri: 'https://cdn-icons-png.flaticon.com/512/149/149071.png' }}
            onError={(e) => {
              console.warn('Failed to load avatar:', getAvatar());
            }}
          />
          {!isDM && item.status && item.status !== 'NS' && item.status !== 'FT' && (
            <View style={[styles.liveBadge, { backgroundColor: theme.error, borderColor: theme.cardBackground }]}>
              <View style={styles.liveDot} />
            </View>
          )}
        </View>

        {/* Chat Info */}
        <View style={styles.chatInfo}>
          <View style={styles.chatHeader}>
            <Text style={[styles.chatName, { color: theme.text }]} numberOfLines={1}>
              {getDisplayName()}
            </Text>
            {item.lastMessageAt && (
              <Text style={[styles.chatTime, { color: theme.subtleText }]}>
                {formatTime(item.lastMessageAt)}
              </Text>
            )}
          </View>
          <Text style={[styles.chatLastMessage, { color: theme.subtleText }]} numberOfLines={1}>
            {getLastMessage()}
          </Text>
          {!isDM && (
            <View style={styles.matchInfo}>
              <Text style={[styles.matchTeams, { color: theme.primary }]} numberOfLines={1}>
                {item.homeTeam} vs {item.awayTeam}
              </Text>
              {item.leagueName && (
                <Text style={[styles.leagueName, { color: theme.subtleText }]}> • {item.leagueName}</Text>
              )}
            </View>
          )}
        </View>

        {/* Chevron */}
        <Ionicons 
          name="chevron-forward" 
          size={20} 
          color={theme.subtleText} 
        />
      </TouchableOpacity>
    </Animated.View>
  );
});

ChatItem.displayName = 'ChatItem';

const ChatsScreen = () => {
  const router = useRouter();
  const { user, isGuest } = useAuth();
  const { theme } = useTheme(); // Move useTheme BEFORE any conditional returns
  const [matchChats, setMatchChats] = useState([]);
  const [dms, setDms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Combine and sort all chats
  const allChats = useMemo(() => {
    const combined = [
      ...matchChats.map(chat => ({ ...chat, isDM: false })),
      ...dms.map(dm => ({ ...dm, isDM: true })),
    ];
    return combined.sort((a, b) => {
      const timeA = a.lastMessageAt?.getTime() || 0;
      const timeB = b.lastMessageAt?.getTime() || 0;
      return timeB - timeA;
    });
  }, [matchChats, dms]);

  // Load user's chats
  const loadChats = useCallback(async () => {
    if (isGuest || !user) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      
      // Load match chats user has interacted with
      const userMatchChats = await getUserMatchChats(user.uid);
      
      // Filter out chats with no messages in the last hour
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      const activeMatchChats = userMatchChats.filter(chat => {
        const lastMessageTime = chat.lastMessageAt?.getTime() || chat.createdAt?.getTime() || 0;
        return lastMessageTime >= oneHourAgo.getTime();
      });
      
      setMatchChats(activeMatchChats);

      // Load DMs
      const userDMs = await getUserDMs(user.uid);
      
      // Filter out DMs with no messages in the last hour
      const activeDMs = userDMs.filter(dm => {
        const lastMessageTime = dm.lastMessageAt?.getTime() || dm.createdAt?.getTime() || 0;
        return lastMessageTime >= oneHourAgo.getTime();
      });
      
      setDms(activeDMs);
      
      // Clean up old messages in background (don't wait for it)
      if (activeMatchChats.length > 0) {
        const matchChatIds = activeMatchChats.map(chat => chat.id);
        cleanupAllOldChatMessages(matchChatIds, true).then(result => {
          if (result.success && result.deletedCount > 0) {
            console.log(`🧹 Cleaned up ${result.deletedCount} old messages from ${result.chatCount} chats`);
          }
        }).catch(err => {
          console.warn('Error cleaning up old messages:', err);
        });
      }
      
      if (activeDMs.length > 0) {
        const dmIds = activeDMs.map(dm => dm.id);
        cleanupAllOldChatMessages(dmIds, false).then(result => {
          if (result.success && result.deletedCount > 0) {
            console.log(`🧹 Cleaned up ${result.deletedCount} old messages from ${result.chatCount} DMs`);
          }
        }).catch(err => {
          console.warn('Error cleaning up old DM messages:', err);
        });
      }
    } catch (error) {
      console.error('Failed to load chats:', error);
    } finally {
      setLoading(false);
    }
  }, [user, isGuest]);

  // Real-time updates for match chats
  useEffect(() => {
    if (isGuest || !user) return;

    const unsubscribes = [];

    // Subscribe to match chats updates
    matchChats.forEach(chat => {
      const messagesRef = collection(db, `matchChats/${chat.id}/messages`);
      const q = query(messagesRef, orderBy('createdAt', 'desc'), limit(1));
      
      const unsubscribe = onSnapshot(q, (snapshot) => {
        if (!snapshot.empty) {
          const lastMessage = snapshot.docs[0].data();
          setMatchChats(prev => prev.map(c => 
            c.id === chat.id 
              ? { 
                  ...c, 
                  lastMessage: lastMessage.content || lastMessage.text || '',
                  lastMessageAt: lastMessage.createdAt?.toDate() || new Date(),
                }
              : c
          ));
        }
      });
      
      unsubscribes.push(unsubscribe);
    });

    return () => {
      unsubscribes.forEach(unsub => unsub());
    };
  }, [matchChats.length, user, isGuest]);

  // Note: Real-time updates for new chats are handled by:
  // 1. useFocusEffect - refreshes when screen comes into focus
  // 2. Auto-join when sending messages - ensures user is marked as participant
  // 3. getUserMatchChats now checks both participants AND messages

  useEffect(() => {
    loadChats();
  }, [loadChats]);

  // Refresh chats when screen comes into focus
  // This ensures chats appear after user sends a message in another screen
  useFocusEffect(
    useCallback(() => {
      if (user && !isGuest) {
        loadChats();
      }
    }, [user, isGuest, loadChats])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadChats();
    setRefreshing(false);
  }, [loadChats]);

  const handleChatPress = useCallback((chat) => {
    if (chat.isDM) {
      // Navigate to DM chat
      router.push({
        pathname: '/(tabs)/DMChatScreen',
        params: {
          chatId: chat.id,
          otherUserId: chat.otherParticipant.id,
          otherUserName: chat.otherParticipant.name,
        },
      });
    } else {
      // Navigate to match chat
      router.push({
        pathname: '/(tabs)/MatchChatScreen',
        params: {
          chatGroupId: chat.id,
          matchName: chat.matchName,
          fixtureId: chat.fixtureId,
        },
      });
    }
  }, [router]);

  const renderItem = useCallback(({ item }) => {
    return (
      <ChatItem 
        item={item} 
        onPress={handleChatPress}
        isDM={item.isDM}
      />
    );
  }, [handleChatPress]);

  const keyExtractor = useCallback((item) => `${item.isDM ? 'dm' : 'match'}-${item.id}`, []);

  if (isGuest || !user) {
    return (
      <View style={[styles.guestContainer, { backgroundColor: theme.background }]}>
        <Ionicons name="chatbubbles-outline" size={64} color={theme.subtleText} />
        <Text style={[styles.guestTitle, { color: theme.text }]}>Your Chats</Text>
        <Text style={[styles.guestText, { color: theme.subtleText }]}>
          Sign in to see your match chats and messages
        </Text>
        <TouchableOpacity 
          style={[styles.signInButton, { backgroundColor: theme.primary }]}
          onPress={() => router.push('/(tabs)')}
        >
          <Text style={styles.signInButtonText}>Go to Home</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (loading && !refreshing && allChats.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        {Array.from({ length: 5 }).map((_, i) => (
          <SkeletonCard key={i} style={{ marginBottom: 12 }} />
        ))}
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <FlatList
        data={allChats}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        contentContainerStyle={[
          styles.listContent,
          allChats.length === 0 && styles.emptyListContent,
        ]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="chatbubbles-outline" size={64} color={theme.subtleText} />
            <Text style={[styles.emptyText, { color: theme.text }]}>No chats yet</Text>
            <Text style={[styles.emptySubtext, { color: theme.subtleText }]}>
              Join match chats from the Matches tab to start conversations
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  guestContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  guestTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 20,
  },
  guestText: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 10,
  },
  signInButton: {
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 25,
    marginTop: 20,
  },
  signInButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  listContent: {
    paddingVertical: 10,
  },
  emptyListContent: {
    flexGrow: 1,
  },
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 15,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  liveBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#fff',
  },
  chatInfo: {
    flex: 1,
    marginRight: 10,
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  chatName: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  chatTime: {
    fontSize: 12,
    marginLeft: 10,
  },
  chatLastMessage: {
    fontSize: 14,
    marginBottom: 4,
  },
  matchInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  matchTeams: {
    fontSize: 12,
    fontWeight: '500',
  },
  leagueName: {
    fontSize: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    flex: 1,
  },
  emptyText: {
    marginTop: 20,
    fontSize: 18,
    fontWeight: '600',
  },
  emptySubtext: {
    marginTop: 8,
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
});

export default ChatsScreen;
