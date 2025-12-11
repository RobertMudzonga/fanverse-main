// app/(tabs)/MatchChatScreen.js

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Dimensions
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams, Stack } from 'expo-router';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { db } from '../../src/config/_firebaseConfig';
import { useAuth } from '../../src/context/AuthContext';
import { Colors } from '../../src/constants/Colors';
import { Alert, ActivityIndicator } from 'react-native';
import { getUsername, getUsernames, getUserAvatar } from '../../src/utils/userUtils';
import { useTheme } from '../../src/context/ThemeContext';
// Import your API service to get live score updates
import { getFixtureById } from '../../src/services/apiFootball';
// Import chat service to auto-join chat when sending message
import { joinMatchChat } from '../../src/services/chatService';
// Import match update service for regular match detail updates
import { MatchUpdateManager } from '../../src/services/matchUpdateService';
// Import enhanced real-time chat features
import {
  createRealtimeMessageListener,
  TypingIndicatorManager,
  LastSeenTracker,
  subscribeToUserLastSeen,
  formatLastSeen,
} from '../../src/services/chatRealtimeService'; 

const { width } = Dimensions.get('window');

const FILTERS = ['High', 'Goals', 'Cards', 'Subs', 'Status'];

export default function MatchChatScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { user } = useAuth();
  const { theme, isDarkMode } = useTheme();
  const flatListRef = useRef(null);

  // --- 1. State for Match Data (Initialized with Params) ---
  const [matchInfo, setMatchInfo] = useState({
    homeTeam: params.homeTeam || 'Home Team',
    awayTeam: params.awayTeam || 'Away Team',
    homeScore: params.homeScore || '-',
    awayScore: params.awayScore || '-',
    status: params.status || 'NS',
    time: params.time || '',
    homeLogo: params.homeTeamLogo || 'https://via.placeholder.com/50',
    awayLogo: params.awayTeamLogo || 'https://via.placeholder.com/50',
  });

  // State for Chat
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [userAvatars, setUserAvatars] = useState({}); // Cache for user avatars
  const [activeFilter, setActiveFilter] = useState('High');
  const [typingUsers, setTypingUsers] = useState({});
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(true);
  
  // Refs for typing indicator and last seen
  const typingManagerRef = useRef(null);
  const lastSeenTrackerRef = useRef(null);
  const messageListenerRef = useRef(null);
  const matchUpdateManagerRef = useRef(null);
  const typingUnsubscribeRef = useRef(null);

  const chatGroupId = params.chatGroupId;
  const fixtureId = params.fixtureId;

  // --- 2. Enhanced Match Data Updates with Real-time Sync ---
  useEffect(() => {
    if (!fixtureId || !chatGroupId) return;

    // Initialize match update manager
    matchUpdateManagerRef.current = new MatchUpdateManager(
      chatGroupId,
      fixtureId,
      // onUpdate callback
      (updatedMatchInfo) => {
        setMatchInfo(prev => ({
          ...prev,
          ...updatedMatchInfo,
        }));
      },
      // onEvent callback (for score changes, status changes, etc.)
      (event) => {
        // Send system message to chat about the event
        sendSystemMessage(event);
      }
    );

    // Start updates
    matchUpdateManagerRef.current.start();

    // Cleanup
    return () => {
      if (matchUpdateManagerRef.current) {
        matchUpdateManagerRef.current.stop();
      }
    };
  }, [fixtureId, chatGroupId]);

  // --- 3. Cleanup old messages when chat opens ---
  useEffect(() => {
    if (!chatGroupId) return;
    
    // Clean up messages older than 1 hour when chat is opened
    const cleanupOldMessages = async () => {
      try {
        const { cleanupOldChatMessages } = await import('../../src/services/chatService');
        const isMatchChat = chatGroupId.startsWith('match_');
        
        // Clean up in a loop until no more old messages
        let totalDeleted = 0;
        let hasMore = true;
        let iterations = 0;
        const maxIterations = 10; // Safety limit
        
        while (hasMore && iterations < maxIterations) {
          const result = await cleanupOldChatMessages(chatGroupId, isMatchChat);
          if (result.success) {
            totalDeleted += result.deletedCount || 0;
            hasMore = (result.deletedCount || 0) >= 100; // If we got 100, there might be more
            iterations++;
          } else {
            hasMore = false;
          }
        }
        
        if (totalDeleted > 0) {
          console.log(`🧹 Cleaned up ${totalDeleted} old messages from chat`);
        }
      } catch (error) {
        console.warn('Error cleaning up old messages:', error);
        // Non-critical, continue
      }
    };
    
    // Clean up immediately when chat opens
    cleanupOldMessages();
    
    // Also cleanup periodically (every 15 minutes)
    const cleanupInterval = setInterval(cleanupOldMessages, 15 * 60 * 1000);
    
    return () => {
      clearInterval(cleanupInterval);
    };
  }, [chatGroupId]);

  // --- 4. Enhanced Real-time Chat Listener with Pagination ---
  useEffect(() => {
    if (!chatGroupId || !user) return;

    // Initialize everything asynchronously
    const initializeChat = async () => {
      try {
        // Get username from user profile
        let username;
        try {
          username = await getUsername(user.uid);
        } catch (error) {
          console.error('Error loading username:', error);
          username = user.displayName || user.email?.split('@')[0] || 'User';
        }
        
        // Initialize typing indicator manager with username
        if (!chatGroupId || !user?.uid) {
          console.warn('Missing required chatGroupId or user.uid for typing manager');
          return;
        }

        typingManagerRef.current = new TypingIndicatorManager(
          chatGroupId,
          user.uid,
          username,
          true // isMatchChat
        );

        // Subscribe to typing indicators (after initialization)
        // Add null check to ensure manager is initialized
        if (typingManagerRef.current && typeof typingManagerRef.current.subscribeToTyping === 'function') {
          try {
            typingUnsubscribeRef.current = typingManagerRef.current.subscribeToTyping((typing) => {
              // Filter out current user's typing indicator
              const otherUsersTyping = { ...typing };
              delete otherUsersTyping[user.uid];
              setTypingUsers(otherUsersTyping);
            });
          } catch (subscribeError) {
            console.error('Error subscribing to typing indicators:', subscribeError);
          }
        } else {
          console.warn('TypingManager not properly initialized or missing subscribeToTyping method');
        }
      } catch (error) {
        console.error('Error initializing chat features:', error);
      }
    };

    // Start initialization
    initializeChat();

    // Initialize last seen tracker
    lastSeenTrackerRef.current = new LastSeenTracker(user.uid);
    lastSeenTrackerRef.current.startTracking();

    // Create real-time message listener
    const listener = createRealtimeMessageListener(
      chatGroupId,
      true, // isMatchChat
      {
        initialLimit: 50,
        onMessagesUpdate: async (newMessages, metadata) => {
          // Fetch usernames and avatars for all messages
          const userIds = newMessages.map(m => m.userId).filter(Boolean);
          try {
            const usernames = await getUsernames(userIds);
            // Fetch avatars for users we don't have cached
            const avatarPromises = userIds
              .filter(uid => !userAvatars[uid] && uid !== user?.uid)
              .map(async (uid) => {
                const avatar = await getUserAvatar(uid);
                return { uid, avatar };
              });
            const avatarResults = await Promise.all(avatarPromises);
            const newAvatars = {};
            avatarResults.forEach(({ uid, avatar }) => {
              newAvatars[uid] = avatar;
            });
            if (Object.keys(newAvatars).length > 0) {
              setUserAvatars(prev => ({ ...prev, ...newAvatars }));
            }
            
            // Get current user's avatar
            const currentUserAvatar = user?.photoURL || await getUserAvatar(user?.uid);
            if (currentUserAvatar && user?.uid) {
              setUserAvatars(prev => ({ ...prev, [user.uid]: currentUserAvatar }));
            }
            
            const messagesWithUsernames = newMessages.map(msg => ({
              ...msg,
              userName: usernames[msg.userId] || msg.userName || 'User',
              userAvatar: msg.userAvatar || userAvatars[msg.userId] || newAvatars[msg.userId] || null,
            }));
            setMessages(messagesWithUsernames);
          } catch (error) {
            console.error('Error fetching usernames/avatars:', error);
            // Fallback to original messages
            setMessages(newMessages);
          }
          // Check if we have more messages to load
          setHasMoreMessages(newMessages.length >= 50);
        },
        onError: (error) => {
          console.error('Message listener error:', error);
        },
      }
    );

    messageListenerRef.current = listener;

    // Cleanup
    return () => {
      if (typingUnsubscribeRef.current) {
        typingUnsubscribeRef.current();
        typingUnsubscribeRef.current = null;
      }
      listener.unsubscribe();
      if (typingManagerRef.current) {
        typingManagerRef.current.cleanup();
        typingManagerRef.current = null;
      }
      if (lastSeenTrackerRef.current) {
        lastSeenTrackerRef.current.stopTracking();
        lastSeenTrackerRef.current = null;
      }
    };
  }, [chatGroupId, user]);
  
  // Note: Real-time message updates are handled by the onSnapshot above (lines 186-247)
  // Duplicate listener removed to prevent duplicate subscriptions and key conflicts

  // Auto-scroll
  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 200);
    }
  }, [messages]);

  // --- 4. Send System Message for Match Events ---
  const sendSystemMessage = async (event) => {
    if (!chatGroupId) return;
    
    try {
      let messageText = '';
      
      // Format message based on event type
      if (event.type === 'score_change') {
        messageText = `⚽ ${event.message || `${matchInfo.homeTeam} ${event.homeScore} - ${event.awayScore} ${matchInfo.awayTeam}`}`;
      } else if (event.type === 'status_change') {
        messageText = `🔄 ${event.message || `Match status: ${event.status}`}`;
      } else if (event.type === 'match_event') {
        // Format match events (goals, cards, etc.)
        const eventEmoji = event.eventType === 'Goal' ? '⚽' : 
                          event.eventType === 'Card' ? '🟨' : 
                          event.eventType === 'Var' ? '📺' : '📌';
        const playerName = event.player || 'Player';
        const teamName = event.team || '';
        const time = event.time ? `${event.time}'` : '';
        messageText = `${eventEmoji} ${playerName}${teamName ? ` (${teamName})` : ''}${time ? ` - ${time}` : ''}`;
        if (event.detail) {
          messageText += ` - ${event.detail}`;
        }
      } else {
        // Generic event
        messageText = `📢 ${event.message || 'Match update'}`;
      }
      
      // Send system message to chat
      await addDoc(collection(db, `matchChats/${chatGroupId}/messages`), {
        text: messageText,
        createdAt: serverTimestamp(),
        type: 'system',
        eventData: event,
      });
    } catch (error) {
      console.error('Error sending system message:', error);
      // Non-critical - don't block match updates if system message fails
    }
  };

  // --- 5. Send Message with Typing Indicator ---
  const sendMessage = async () => {
    if (inputText.trim().length === 0) return;
    if (!user?.uid) {
      Alert.alert('Error', 'You must be logged in to send messages');
      return;
    }

    const messageText = inputText.trim();
    setInputText(''); // Clear input immediately for better UX

    // Stop typing indicator
    if (typingManagerRef.current) {
      typingManagerRef.current.stopTyping();
    }

    try {
      // Auto-join chat as participant when sending first message
      // This ensures the chat appears in ChatsScreen
      if (chatGroupId && user.uid) {
        try {
          await joinMatchChat(user.uid, chatGroupId);
        } catch (joinError) {
          // Non-critical - continue even if join fails
          console.warn('Error joining chat (non-critical):', joinError);
        }
      }

      // Get username from user profile
      const username = await getUsername(user.uid);
      
      await addDoc(collection(db, `matchChats/${chatGroupId}/messages`), {
        text: messageText,
        createdAt: serverTimestamp(),
        userId: user.uid,
        userName: username, // Use username instead of email
        userAvatar: user.photoURL || null,
        type: 'user', 
      });
    } catch (error) {
      console.error('Error sending message:', error);
      
      // Show user-friendly error message
      let errorMessage = 'Failed to send message. Please try again.';
      
      if (error.code === 'resource-exhausted' || error.message?.includes('quota')) {
        errorMessage = 'Rate limit exceeded. Please wait a moment before sending another message.';
      } else if (error.code === 'permission-denied') {
        errorMessage = 'You do not have permission to send messages.';
      } else if (error.code === 'unavailable' || error.message?.includes('offline')) {
        errorMessage = 'No internet connection. Your message will be sent when online.';
        // Restore input text so user can try again
        setInputText(messageText);
      }
      
      Alert.alert('Error', errorMessage);
    }
  };

  // Handle typing indicator
  const handleInputChange = (text) => {
    setInputText(text);
    
    // Start typing indicator when user types
    if (text.length > 0 && typingManagerRef.current) {
      typingManagerRef.current.startTyping();
    } else if (text.length === 0 && typingManagerRef.current) {
      typingManagerRef.current.stopTyping();
    }
  };

  // Load older messages (pagination)
  const loadOlderMessages = async () => {
    if (loadingOlder || !hasMoreMessages || messages.length === 0) return;

    setLoadingOlder(true);
    try {
      const oldestMessage = messages[0];
      const result = await messageListenerRef.current?.loadOlderMessages(oldestMessage);
      
      if (result && result.messages.length > 0) {
        setMessages(prev => [...result.messages, ...prev]);
        setHasMoreMessages(result.hasMore);
      } else {
        setHasMoreMessages(false);
      }
    } catch (error) {
      console.error('Error loading older messages:', error);
    } finally {
      setLoadingOlder(false);
    }
  };

  // --- Helper: Format Time for Header ---
  const getDisplayTime = () => {
    if (['NS', 'TBD'].includes(matchInfo.status)) return 'Upcoming';
    if (['FT', 'AET', 'PEN'].includes(matchInfo.status)) return 'Full Time';
    if (['1H', '2H', 'ET'].includes(matchInfo.status)) return `${matchInfo.time}'`;
    return matchInfo.status; // e.g., HT, P, SUSP
  };

  // --- Renderers ---
  const renderMessage = ({ item }) => {
    const isMe = item.userId === user?.uid;
    const avatarUrl = item.userAvatar || userAvatars[item.userId] || (isMe ? user?.photoURL : null);
    
    if (item.type === 'system') {
      return (
        <View style={styles.systemMessageContainer}>
          <Text style={styles.systemMessageText}>{item.text}</Text>
        </View>
      );
    }

    return (
      <View style={[styles.messageRow, isMe ? styles.messageRowMe : styles.messageRowOther]}>
        <View style={[styles.avatarContainer, isMe ? styles.avatarContainerMe : styles.avatarContainerOther]}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.messageAvatar} />
          ) : (
            <Ionicons name="person-circle" size={32} color={theme?.subtleText} />
          )}
        </View>
        <View style={[
          styles.messageBubble,
          isMe ? styles.messageBubbleMe : styles.messageBubbleOther,
          isMe ? { backgroundColor: theme?.primary } : { backgroundColor: theme?.cardBackground, borderColor: theme?.border }
        ]}>
          {!isMe && <Text style={[styles.senderName, { color: theme?.subtleText }]}>{item.userName}</Text>}
          <Text style={[styles.messageText, isMe ? { color: '#fff' } : { color: theme?.text }]}>
            {item.text}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme?.background }] }>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />

      {/* HEADER */}
      <View style={[styles.header, { backgroundColor: theme?.cardBackground, borderBottomColor: theme?.border }] }>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme?.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme?.text }]} numberOfLines={1}>
          {matchInfo.homeTeam} vs {matchInfo.awayTeam}
        </Text>
        <TouchableOpacity style={styles.searchButton}>
          <Ionicons name="search-outline" size={24} color={theme?.subtleText} />
        </TouchableOpacity>
      </View>

      {/* MATCH SCOREBOARD */}
      <View style={[styles.scoreboardContainer, { backgroundColor: theme?.cardBackground, borderBottomColor: theme?.border }] }>
        <View style={styles.bellContainer}>
          <Ionicons name="notifications-outline" size={20} color={theme?.subtleText} />
        </View>
        
        {/* Filter Chips */}
        <View style={styles.filterContainer}>
          <FlatList 
            horizontal 
            data={FILTERS}
            renderItem={({item}) => (
              <TouchableOpacity 
                style={[styles.filterChip, { backgroundColor: theme?.subtleBackground }, item === activeFilter && { backgroundColor: theme?.primary }]}
                onPress={() => setActiveFilter(item)}
              >
                <Text style={[styles.filterText, item === activeFilter && { color: theme?.cardBackground }]}>{item}</Text>
              </TouchableOpacity>
            )}
            keyExtractor={item => item}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingVertical: 10, paddingHorizontal: 5 }}
          />
        </View>

        {/* Score Strip */}
          <View style={[styles.scoreStrip, { backgroundColor: 'transparent' }]}>
          <View style={styles.teamBlock}>
            <Image source={{ uri: matchInfo.homeLogo }} style={styles.teamLogo} />
            <Text style={[styles.teamName, { color: theme?.text }]} numberOfLines={1}>{matchInfo.homeTeam}</Text>
          </View>

          <View style={styles.scoreBlock}>
            <Text style={[styles.scoreText, { color: theme?.primary }]}>
              {matchInfo.homeScore} - {matchInfo.awayScore}
            </Text>
            <Text style={[styles.timeText, { color: theme?.subtleText }]}>{getDisplayTime()}</Text>
          </View>

          <View style={styles.teamBlock}>
            <Text style={[styles.teamName, { color: theme?.text }]} numberOfLines={1}>{matchInfo.awayTeam}</Text>
            <Image source={{ uri: matchInfo.awayLogo }} style={styles.teamLogo} />
          </View>
        </View>
      </View>

      {/* CHAT AREA */}
      <KeyboardAvoidingView 
        style={[styles.chatArea, { backgroundColor: theme?.background }]} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined} 
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        {/* Load older messages button - shown at top */}
        {hasMoreMessages && !loadingOlder && messages.length > 0 && (
          <TouchableOpacity 
            style={styles.loadOlderButton}
            onPress={loadOlderMessages}
          >
            <Text style={styles.loadOlderButtonText}>Load older messages</Text>
          </TouchableOpacity>
        )}
        
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.chatContent}
          ListEmptyComponent={
            <View style={styles.emptyChat}>
              <Text style={[styles.emptyChatText, { color: theme?.subtleText }]}>No messages yet. Start the chant!</Text>
            </View>
          }
          ListHeaderComponent={
            loadingOlder && hasMoreMessages ? (
              <View style={styles.loadingOlder}>
                <ActivityIndicator size="small" color={theme?.primary} />
                <Text style={[styles.loadingText, { color: theme?.subtleText }]}>Loading older messages...</Text>
              </View>
            ) : null
          }
        />

        {/* INPUT BAR */}
        <View style={[styles.inputContainer, { backgroundColor: theme?.cardBackground, borderTopColor: theme?.border }] }>
          <TouchableOpacity style={styles.iconButton}>
            <Ionicons name="add" size={28} color={theme?.text} />
          </TouchableOpacity>
          
          <TextInput
            style={styles.textInput}
            placeholder="Write a message"
            placeholderTextColor={theme?.placeholderText}
            value={inputText}
            onChangeText={handleInputChange}
            multiline
          />
          
          {/* Typing Indicator */}
          {Object.keys(typingUsers).length > 0 && (
            <View style={styles.typingIndicator}>
              <Text style={[styles.typingText, { color: theme?.subtleText }]}>
                {Object.values(typingUsers)
                  .map(u => u.userName || 'Someone')
                  .join(', ')} {Object.keys(typingUsers).length === 1 ? 'is' : 'are'} typing...
              </Text>
            </View>
          )}
          
          <TouchableOpacity style={styles.iconButton} onPress={sendMessage}>
            <Ionicons name="send" size={24} color={theme?.primary} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background, // Updated to use Colors
  },
  header: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border, // Updated to use Colors
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.light.textPrimary, // Updated to use Colors
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 10,
  },

  // Scoreboard Area
  scoreboardContainer: {
    backgroundColor: Colors.light.cardBackground, // Updated to use Colors
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border, // Updated to use Colors
  },
  bellContainer: { alignItems: 'center', paddingVertical: 5 },
  filterContainer: { marginBottom: 5, paddingLeft: 10 },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: Colors.light.chipBackground, // Updated to use Colors
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: Colors.light.primary, // Updated to use Colors
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.light.textSecondary, // Updated to use Colors
  },
  filterTextActive: {
    color: Colors.light.textOnPrimary, // Updated to use Colors
  },

  // Score Strip
  scoreStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',

    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  teamBlock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  teamLogo: {
    width: 28,
    height: 28,
    resizeMode: 'contain',
  },
  teamName: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.light.textPrimary, // Updated to use Colors
    marginHorizontal: 8,
  },
  scoreBlock: { alignItems: 'center', minWidth: 60 },
  scoreText: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.light.primary, // Updated to use Colors
  },
  timeText: {
    fontSize: 12,
    color: Colors.light.textSecondary, // Updated to use Colors
    marginTop: 2,
  },

  // Chat
  chatArea: { flex: 1, backgroundColor: '#f9f9f9' },
  chatContent: { padding: 15, paddingBottom: 20 },
  emptyChat: { marginTop: 50, alignItems: 'center' },
  emptyChatText: { color: '#ccc', fontSize: 16 },

  // Messages
  messageRow: { flexDirection: 'row', marginBottom: 12, alignItems: 'flex-end' },
  messageRowMe: { justifyContent: 'flex-end' },
  messageRowOther: { justifyContent: 'flex-start' },
  avatarContainer: { width: 32, height: 32 },
  avatarContainerMe: { marginLeft: 8, marginRight: 0 },
  avatarContainerOther: { marginRight: 8, marginLeft: 0 },
  messageAvatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#ddd' },
  
  messageBubble: { maxWidth: '75%', padding: 12, borderRadius: 18 },
  messageBubbleMe: { backgroundColor: Colors.light.primary, borderBottomRightRadius: 4 },
  messageBubbleOther: { backgroundColor: '#fff', borderBottomLeftRadius: 4, borderWidth: 1, borderColor: '#eee' },
  
  senderName: { fontSize: 11, color: '#888', marginBottom: 4, marginLeft: 2 },
  messageText: { fontSize: 15 },
  messageTextMe: { color: '#fff' },
  messageTextOther: { color: '#333' },

  // System Message
  systemMessageContainer: {
    alignSelf: 'center',
    backgroundColor: '#eef',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginVertical: 10,
    padding: 10,
    backgroundColor: 'transparent',
    borderRadius: 20,
    marginHorizontal: 5,
    flex: 1,
  },
  guestMessageText: {
    color: 'transparent',
    fontSize: 14,
    flex: 1,
  },
  
  // Typing Indicator
  typingIndicator: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    marginTop: 4,
  },
  typingText: {
    fontSize: 12,
    fontStyle: 'italic',
    color: '#999',
  },
  
  // Loading Older Messages
  loadingOlder: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 8,
  },
  loadingText: {
    fontSize: 12,
    color: '#999',
  },
  loadOlderButton: {
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: Colors.light.primary,
    borderRadius: 20,
    marginTop: 10,
  },
  loadOlderButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  signUpButton: {
    backgroundColor: 'transparent', // Will be overridden by inline style with theme.primary
    borderRadius: 15,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  signUpButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  emojiPickerContainer: {
    backgroundColor: 'transparent',
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    alignItems: 'center',
  },
  emojiPickerText: {
    color: 'transparent',
    fontSize: 14,
    marginBottom: 10,
  },
  emojiPickerClose: {
    color: 'transparent',
    fontSize: 14,
    fontWeight: '600',
  },
  matchDetailsContainer: {
    backgroundColor: 'transparent',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    maxHeight: 400,
  },
  matchDetailsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  matchDetailsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'transparent',
  },
  matchDetailsContent: {
    maxHeight: 350,

  },
  systemMessageText: { fontSize: 12, color: '#666', textAlign: 'center' },

  // Input
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  iconButton: { padding: 8 },
  textInput: {
    flex: 1,
    backgroundColor: '#f2f2f2',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 8,
    fontSize: 16,
    maxHeight: 100,
    marginHorizontal: 5,
  },
});