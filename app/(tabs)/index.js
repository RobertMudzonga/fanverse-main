// app/(tabs)/index.js

import { Link, useRouter } from 'expo-router';
import { useEffect, useState, useMemo, useCallback } from 'react';
import { memo } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Dimensions,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../src/constants/Colors';
import { useTheme } from '../../src/context/ThemeContext';
import { useAuth } from '../../src/context/AuthContext';
import { fetchFixtures, getCurrentSeasonForSport } from '../../src/services/sportsApiService';
import { getFixtureById } from '../../src/services/apiFootball';
import { fetchNewsFromApi } from '../../src/services/newsApi';
import { fetchCommunityHighlights, fetchLatestChat, fetchRecentChats } from '../../src/services/communityService';
import { getFeaturedMatch } from '../../src/services/matchChatService';
import { getBlogPosts } from '../../src/services/blogService';
import SportsSelector from '../../src/components/SportsSelector';
import { safeParseDate, formatElapsedTime, formatTime } from '../../src/utils/dateUtils';
import PredictionModal from '../../src/components/PredictionModal';
import { Alert } from 'react-native';
import { t } from '../../src/utils/i18n';
import { SkeletonMatchCard, SkeletonNewsCard, SkeletonCard } from '../../src/components/SkeletonLoader';
import { collection, query, orderBy, limit, onSnapshot, Timestamp } from 'firebase/firestore';
import { db } from '../../src/config/_firebaseConfig';

const { width } = Dimensions.get('window');

// --- Utility Functions/Mock Data ---

const fetchCommunityData = async () => {
    const blogComments = [
        { id: 'c1', type: 'blog', user: 'Tech Analyst', time: '1 hour ago', post: 'Great read! I agree that data analytics is revolutionizing player scouting.', likes: 15, comments: 3, sourceTitle: 'New Blog Post' },
        { id: 'c2', type: 'blog', user: 'Mia Fan', time: '8 hours ago', post: 'Does anyone else think the coach needs to rotate the midfield more?', likes: 7, comments: 1, sourceTitle: 'Midfield Talk' },
    ];

    const newsComments = [
        { id: 'c3', type: 'news', user: 'News Hound', time: '3 hours ago', post: 'Incredible scoop! I didn\'t expect that transfer to go through this window.', likes: 30, comments: 10, sourceTitle: 'Transfer Rumor' },
    ];

    const matchChats = [
        { id: 'c4', type: 'chat', user: 'Sarah Johnson', time: '2 hours ago', post: 'Thoughts on yesterday\'s tactical changes? The new formation seems to be working...', likes: 24, comments: 12, sourceTitle: 'MAN vs REA Chat' },
        { id: 'c5', type: 'chat', user: 'Football Fanatic', time: '5 hours ago', post: 'Great match today! The intensity was amazing. Who was your MVP?', likes: 45, comments: 8, sourceTitle: 'Team A vs Team B Chat' },
    ];

    const combinedData = [...blogComments, ...newsComments, ...matchChats].sort((a, b) => {
        const timeToNum = (t) => {
            const [num, unit] = t.split(' ');
            if (unit.startsWith('hour')) return parseInt(num);
            if (unit.startsWith('minute')) return 0;
            return 100;
        };
        return timeToNum(a.time) - timeToNum(b.time);
    }).reverse();

    return combinedData.slice(0, 5);
};

// --- Components ---

const LiveMatchCard = memo(({ item, theme, router, onPredict }) => {
  const isLive = ['1H', '2H', 'HT', 'ET', 'P', 'LIVE', 'BT'].includes(item.status);
  const isUpcoming = ['NS', 'TBD', 'PST', 'CANC'].includes(item.status);
  const canPredict = isUpcoming && !isLive;
  const timeDisplay = isLive
    ? item.time !== null ? formatElapsedTime(item.time, item.kickOffTime) : 'LIVE'
    : formatTime(item.kickOffTime, { hour: '2-digit', minute: '2-digit', hour12: true }) || 'TBD';
  const leagueDisplay = item.leagueName || 'Match';
  const statusColor = isLive ? '#FF3B30' : theme.primary; // Red for live, primary for upcoming

  const handlePress = () => {
    router.push({
      pathname: '/(tabs)/MatchDetailScreen',
      params: {
        fixtureId: item.id,
        sport: item.sport || 'football',
      },
    });
  };
  
  const handleChatPress = (e) => {
    e.stopPropagation();
    router.push({
      pathname: '/(tabs)/MatchChatScreen',
      params: {
        fixtureId: item.id,
        chatGroupId: `match_${item.id}`,
      },
    });
  };
  
  const handlePredictPress = (e) => {
    e.stopPropagation();
    if (onPredict) {
      onPredict(item);
    }
  };

  // Get team abbreviations (first 3 letters, uppercase)
  const getTeamAbbr = (teamName) => {
    if (!teamName) return 'TBD';
    const words = teamName.split(' ');
    if (words.length >= 2) {
      return (words[0].substring(0, 3) + words[1].substring(0, 1)).toUpperCase();
    }
    return teamName.substring(0, 3).toUpperCase();
  };

  return (
    <TouchableOpacity
      style={[styles.liveMatchCard, { backgroundColor: theme.primary }]}
      onPress={handlePress}
      activeOpacity={0.9}
    >
      <View style={styles.leagueHeader}>
        {isLive && <Text style={styles.liveIndicator}>LIVE</Text>}
        <Text style={styles.liveMatchLeague}>{leagueDisplay}</Text>
      </View>
      
      <View style={styles.scoreBoard}>
        {/* Home Team */}
        <View style={styles.teamScoreBlock}>
          {item.homeTeamLogo ? (
            <Image 
              source={{ uri: item.homeTeamLogo }} 
              style={styles.teamLogo}
              resizeMode="contain"
            />
          ) : (
            <View style={[styles.teamLogoPlaceholder, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
              <Text style={styles.teamLogoPlaceholderText}>{getTeamAbbr(item.homeTeam)}</Text>
            </View>
          )}
          <Text style={styles.teamNameFull} numberOfLines={1}>{item.homeTeam}</Text>
        </View>

        {/* Center: Scores and Time */}
        <View style={styles.scoreCenter}>
          <View style={styles.scoresRow}>
            <Text style={styles.liveScore}>{item.homeScore ?? '0'}</Text>
            <Text style={styles.scoreDivider}>-</Text>
            <Text style={styles.liveScore}>{item.awayScore ?? '0'}</Text>
          </View>
          <Text style={styles.timeText}>{timeDisplay}</Text>
        </View>

        {/* Away Team */}
        <View style={styles.teamScoreBlock}>
          {item.awayTeamLogo ? (
            <Image 
              source={{ uri: item.awayTeamLogo }} 
              style={styles.teamLogo}
              resizeMode="contain"
            />
          ) : (
            <View style={[styles.teamLogoPlaceholder, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
              <Text style={styles.teamLogoPlaceholderText}>{getTeamAbbr(item.awayTeam)}</Text>
            </View>
          )}
          <Text style={styles.teamNameFull} numberOfLines={1}>{item.awayTeam}</Text>
        </View>
      </View>

      <View style={styles.liveMatchActions}>
        <TouchableOpacity 
          style={[styles.actionButton, styles.chatActionButton]} 
          onPress={handleChatPress}
          activeOpacity={0.8}
        >
          <Ionicons name="chatbox-outline" size={16} color={theme.primary} />
          <Text style={[styles.actionButtonText, { color: theme.primary }]}>Join Chat</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.actionButton, isLive ? styles.liveActionButton : styles.predictActionButton, !isLive && !canPredict && styles.actionButtonDisabled]} 
          onPress={handlePredictPress}
          disabled={!isLive && !canPredict}
          activeOpacity={0.8}
        >
          <Ionicons name={isLive ? "radio-button-on" : "stats-chart-outline"} size={16} color="rgba(255,255,255,0.95)" />
          <Text style={styles.actionButtonText}>{isLive ? 'Live' : canPredict ? 'Predict' : 'Finished'}</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
});

const MatchListItem = memo(({ item, theme, router, onPredict }) => {
  const isLive = ['1H', '2H', 'HT', 'ET', 'P', 'LIVE', 'BT'].includes(item.status);
  const isUpcoming = ['NS', 'TBD', 'PST', 'CANC'].includes(item.status);
  const canPredict = isUpcoming && !isLive;
  const timeDisplay = isLive
    ? item.time !== null ? formatElapsedTime(item.time, item.kickOffTime) : 'LIVE'
    : formatTime(item.kickOffTime, { hour: '2-digit', minute: '2-digit', hour12: true });

  const handlePress = () => {
    router.push({
      pathname: '/(tabs)/MatchDetailScreen',
      params: {
        fixtureId: item.id,
        sport: item.sport || 'football',
      },
    });
  };

  const handleChatPress = (e) => {
    e.stopPropagation();
    router.push({
      pathname: '/(tabs)/MatchChatScreen',
      params: {
        fixtureId: item.id,
        chatGroupId: `match_${item.id}`,
      },
    });
  };

  const handlePredictPress = (e) => {
    e.stopPropagation();
    if (onPredict) {
      onPredict(item);
    }
  };

  return (
    <View style={[styles.matchListItem, { backgroundColor: theme.cardBackground }]}>
      <TouchableOpacity
        style={styles.matchListItemContent}
        onPress={handlePress}
      >
        <View style={styles.matchListItemTeams}>
          <View style={styles.matchListItemTeamRow}>
            <Image 
              source={{ uri: item.homeTeamLogo }} 
              style={styles.matchListItemLogo}
              resizeMode="contain"
            />
            <Text style={[styles.matchListItemTeamName, { color: theme.text }]} numberOfLines={1}>{item.homeTeam}</Text>
            <Text style={[styles.matchListItemScore, { color: isLive ? theme.primary : theme.text }]}>{item.homeScore ?? (isLive ? '' : '-')}</Text>
          </View>
          <View style={styles.matchListItemTeamRow}>
            <Image 
              source={{ uri: item.awayTeamLogo }} 
              style={styles.matchListItemLogo}
              resizeMode="contain"
            />
            <Text style={[styles.matchListItemTeamName, { color: theme.text }]} numberOfLines={1}>{item.awayTeam}</Text>
            <Text style={[styles.matchListItemScore, { color: isLive ? theme.primary : theme.text }]}>{item.awayScore ?? (isLive ? '' : '-')}</Text>
          </View>
        </View>
        <View style={styles.matchListItemTime}>
          <Text style={[styles.matchListItemTimeText, { color: isLive ? theme.error : theme.subtleText, fontWeight: isLive ? 'bold' : 'normal' }]}>
            {timeDisplay}
          </Text>
          <Text style={[styles.matchListItemLeagueText, { color: theme.subtleText }]} numberOfLines={1}>
            {item.leagueName}
          </Text>
        </View>
      </TouchableOpacity>
      
      <View style={styles.matchListItemActions}>
        <TouchableOpacity 
          style={[styles.matchListActionButton, { backgroundColor: theme.primary }]} 
          onPress={handleChatPress}
          activeOpacity={0.8}
        >
          <Ionicons name="chatbox-outline" size={14} color="#fff" />
          <Text style={styles.matchListActionButtonText}>Chat</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.matchListActionButton, { backgroundColor: canPredict ? theme.secondary : theme.subtleBackground }, !canPredict && styles.matchListActionButtonDisabled]} 
          onPress={handlePredictPress}
          disabled={!canPredict}
          activeOpacity={0.8}
        >
          <Ionicons name="stats-chart-outline" size={14} color={canPredict ? theme.text : theme.subtleText} />
          <Text style={[styles.matchListActionButtonText, { color: canPredict ? theme.text : theme.subtleText }]}>
            {canPredict ? 'Predict' : isLive ? 'Live' : 'Ended'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
});

const HorizontalNewsItem = memo(({ item, theme, router }) => {
  const handlePress = () => {
    if (item.url && typeof item.url === 'string' && item.url.trim() !== '') {
      router.push({
        pathname: '/(tabs)/NewsDetailScreen',
        params: {
          newsItem: JSON.stringify(item),
        },
      });
    }
  };

  return (
    <TouchableOpacity onPress={handlePress} style={[styles.newsCard, { backgroundColor: theme.cardBackground }]}>
      {item.imageUrl ? (
        <Image 
          source={{ uri: item.imageUrl }} 
          style={styles.newsImage}
          resizeMode="cover"
        />
      ) : (
        <View style={[styles.newsImagePlaceholder, { backgroundColor: theme.subtleBackground }]}>
          <Ionicons name="image-outline" size={30} color={theme.subtleText} />
        </View>
      )}
      <View style={styles.newsContent}>
        <Text style={[styles.newsTitle, { color: theme.text }]} numberOfLines={3}>{item.title}</Text>
        <Text style={[styles.newsSource, { color: theme.subtleText }]}>{item.source}</Text>
      </View>
    </TouchableOpacity>
  );
});

const HorizontalBlogItem = memo(({ item, theme, router }) => {
  const handlePress = () => {
    router.push({
      pathname: '/(tabs)/BlogDetailScreen',
      params: { postId: item.id },
    });
  };

  return (
    <TouchableOpacity onPress={handlePress} style={[styles.newsCard, { backgroundColor: theme.cardBackground }]}>
      {item.imageUrl ? (
        <Image 
          source={{ uri: item.imageUrl }} 
          style={styles.newsImage}
          resizeMode="cover"
        />
      ) : (
        <View style={[styles.newsImagePlaceholder, { backgroundColor: theme.subtleBackground }]}>
          <Ionicons name="document-text-outline" size={30} color={theme.subtleText} />
        </View>
      )}
      <View style={styles.newsContent}>
        <Text style={[styles.newsTitle, { color: theme.text }]} numberOfLines={3}>{item.title}</Text>
        <View style={styles.blogMeta}>
          <Text style={[styles.newsSource, { color: theme.subtleText }]}>{item.author || 'User'}</Text>
          <View style={styles.blogActions}>
            <Ionicons name="heart-outline" size={12} color={theme.subtleText} />
            <Text style={[styles.blogActionCount, { color: theme.subtleText }]}>{item.likes || 0}</Text>
            <Ionicons name="chatbubble-outline" size={12} color={theme.subtleText} style={{ marginLeft: 8 }} />
            <Text style={[styles.blogActionCount, { color: theme.subtleText }]}>{item.comments || 0}</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
});

// Compact card view for horizontal scrolling
const RecentChatCard = memo(({ item, theme, router }) => {
  const isLive = item.status && ['1H', '2H', 'HT', 'ET', 'P', 'LIVE', 'BT'].includes(item.status);
  
  const handlePress = () => {
    router.push({
      pathname: '/(tabs)/MatchChatScreen',
      params: {
        chatGroupId: item.chatGroupId,
        fixtureId: item.fixtureId,
        homeTeam: item.homeTeam,
        awayTeam: item.awayTeam,
        homeTeamLogo: item.homeTeamLogo,
        awayTeamLogo: item.awayTeamLogo,
        status: item.status,
      },
    });
  };

  const getLastMessage = () => {
    if (item.lastMessage) {
      return item.lastMessage.length > 40 
        ? `${item.lastMessage.substring(0, 40)}...` 
        : item.lastMessage;
    }
    return 'Tap to join';
  };

  return (
    <TouchableOpacity
      style={[
        styles.recentChatCard, 
        { 
          backgroundColor: theme.cardBackground, 
          borderColor: isLive ? theme.error + '40' : theme.border,
          ...(isLive && { borderWidth: 2 })
        }
      ]}
      onPress={handlePress}
      activeOpacity={0.85}
    >
      {/* Gradient overlay for live matches */}
      {isLive && (
        <View style={[styles.chatCardLiveOverlay, { backgroundColor: theme.error + '10' }]} />
      )}
      
      {/* Team Logos Section */}
      <View style={styles.chatCardLogos}>
        {item.homeTeamLogo ? (
          <View style={[styles.chatCardLogoContainer, { backgroundColor: theme.subtleBackground }]}>
            <Image 
              source={{ uri: item.homeTeamLogo }} 
              style={styles.chatCardLogo}
              resizeMode="contain"
            />
          </View>
        ) : (
          <View style={[styles.chatCardLogoContainer, styles.chatCardLogoPlaceholder, { backgroundColor: theme.inputBorder }]}>
            <Ionicons name="football" size={28} color={theme.primary} />
          </View>
        )}
        <View style={[styles.chatCardDivider, { backgroundColor: theme.border }]} />
        {item.awayTeamLogo ? (
          <View style={[styles.chatCardLogoContainer, { backgroundColor: theme.subtleBackground }]}>
            <Image 
              source={{ uri: item.awayTeamLogo }} 
              style={styles.chatCardLogo}
              resizeMode="contain"
            />
          </View>
        ) : (
          <View style={[styles.chatCardLogoContainer, styles.chatCardLogoPlaceholder, { backgroundColor: theme.inputBorder }]}>
            <Ionicons name="football" size={28} color={theme.primary} />
          </View>
        )}
        {isLive && (
          <View style={[styles.chatCardLiveBadge, { backgroundColor: theme.error }]}>
            <View style={styles.chatCardLiveDot} />
            <Text style={styles.chatCardLiveText}>LIVE</Text>
          </View>
        )}
      </View>

      {/* Match Info */}
      <View style={styles.chatCardInfo}>
        <Text style={[styles.chatCardTeams, { color: theme.text }]} numberOfLines={2}>
          {item.homeTeam || 'Team'} vs {item.awayTeam || 'Team'}
        </Text>
        {item.leagueName && (
          <View style={styles.chatCardLeagueContainer}>
            <Ionicons name="trophy-outline" size={12} color={theme.subtleText} />
            <Text style={[styles.chatCardLeague, { color: theme.subtleText }]} numberOfLines={1}>
              {item.leagueName}
            </Text>
          </View>
        )}
        <View style={styles.chatCardMessageContainer}>
          <Ionicons name="chatbubble-ellipses-outline" size={14} color={theme.subtleText} style={{ marginRight: 6 }} />
          <Text style={[styles.chatCardMessage, { color: theme.subtleText }]} numberOfLines={2}>
            {item.userName}: {getLastMessage()}
          </Text>
        </View>
        <View style={styles.chatCardFooter}>
          <Ionicons name="time-outline" size={12} color={theme.subtleText} />
          <Text style={[styles.chatCardTime, { color: theme.subtleText }]}>
            {item.time}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
});

RecentChatCard.displayName = 'RecentChatCard';

const CommunityHighlightCard = ({ highlight, theme, router }) => {
    let iconName, sourceLink;
    let sourceColor = theme.subtleText;

    switch (highlight.type) {
        case 'blog':
            iconName = 'document-text-outline';
            sourceLink = highlight.sourceTitle;
            sourceColor = theme.secondary;
            break;
        case 'news':
            iconName = 'newspaper-outline';
            sourceLink = highlight.sourceTitle;
            sourceColor = theme.error;
            break;
        case 'chat':
        default:
            iconName = 'chatbubble-ellipses-outline';
            sourceLink = highlight.sourceTitle;
            sourceColor = theme.primary;
            break;
    }

    const handlePress = () => {
        if (highlight.type === 'blog' && highlight.postId) {
            // Navigate to blog detail screen
            router.push({
                pathname: '/(tabs)/BlogDetailScreen',
                params: { postId: highlight.postId },
            });
        } else if (highlight.type === 'chat' && highlight.chatGroupId) {
            // Navigate to match chat screen
            router.push({
                pathname: '/(tabs)/MatchChatScreen',
                params: {
                    chatGroupId: highlight.chatGroupId,
                    fixtureId: highlight.fixtureId,
                },
            });
        }
        // News highlights don't navigate (they're just previews)
    };

    return (
        <TouchableOpacity 
            style={[styles.communityCard, { backgroundColor: theme.cardBackground }]}
            onPress={handlePress}
            activeOpacity={highlight.type === 'blog' || highlight.type === 'chat' ? 0.7 : 1}
            disabled={highlight.type === 'news'}
        >
            <View style={styles.communityHeader}>
                <Ionicons name="person-circle-outline" size={24} color={theme.text} />
                <View style={styles.communityHeaderText}>
                    <Text style={[styles.communityUser, { color: theme.text }]}>{highlight.user}</Text>
                    <Text style={[styles.communityTime, { color: theme.subtleText }]}>{highlight.time}</Text>
                </View>
                <View style={[styles.sourcePill, { borderColor: sourceColor, backgroundColor: sourceColor + '10' }]}>
                    <Ionicons name={iconName} size={12} color={sourceColor} />
                    <Text style={[styles.sourceText, { color: sourceColor }]}>{sourceLink}</Text>
                </View>
            </View>
            <Text style={[styles.communityPost, { color: theme.text }]}>{highlight.post}</Text>
            <View style={styles.communityActions}>
                <View style={styles.actionItem}>
                    <Ionicons name="heart-outline" size={18} color={theme.subtleText} />
                    <Text style={[styles.actionCount, { color: theme.subtleText }]}>{highlight.likes}</Text>
                </View>
                <View style={styles.actionItem}>
                    <Ionicons name="chatbubble-outline" size={18} color={theme.subtleText} />
                    <Text style={[styles.actionCount, { color: theme.subtleText }]}>{highlight.comments}</Text>
                </View>
            </View>
        </TouchableOpacity>
    );
};

// --- Main HomeScreen Component ---

const HomeScreen = () => {
  const router = useRouter();
  const { theme } = useTheme();
  const { isGuest, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [latestNews, setLatestNews] = useState([]);
  const [blogHighlights, setBlogHighlights] = useState([]);
  const [footballMatches, setFootballMatches] = useState({ live: [], upcoming: [] });
  const [latestChat, setLatestChat] = useState(null);
  const [recentChats, setRecentChats] = useState([]);
  const [communityHighlights, setCommunityHighlights] = useState([]);
  const [selectedSport, setSelectedSport] = useState('football');
  const [errorText, setErrorText] = useState(null);
  const [predictionModalVisible, setPredictionModalVisible] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [featuredMatch, setFeaturedMatch] = useState(null);
  const [activeTab, setActiveTab] = useState('news'); // 'news' or 'blogs'
  
  const handlePredict = useCallback((match) => {
    // Only allow predictions on upcoming matches
    const isUpcoming = ['NS', 'TBD', 'PST', 'CANC'].includes(match.status);
    const isLive = ['1H', '2H', 'HT', 'ET', 'P', 'LIVE', 'BT'].includes(match.status);
    const isFinished = match.status === 'FT' || match.status === 'AET' || match.status === 'PEN';
    
    if (isLive || isFinished) {
      Alert.alert(
        'Predictions Closed',
        isLive 
          ? 'This match is already in progress. Predictions are only available for upcoming matches.'
          : 'This match has finished. Predictions are only available for upcoming matches.'
      );
      return;
    }
    
    if (!isUpcoming) {
      Alert.alert('Predictions Closed', 'Predictions are only available for upcoming matches.');
      return;
    }
    
    if (!user || isGuest) {
      Alert.alert(
        'Sign Up Required',
        'Please sign up to make predictions and compete on the leaderboard!',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign Up', onPress: () => router.push('/(tabs)/SignUpScreen') },
        ]
      );
      return;
    }
    
    setSelectedMatch(match);
    setPredictionModalVisible(true);
  }, [user, isGuest, router]);
  
  const handlePredictionSubmitted = useCallback(() => {
    setPredictionModalVisible(false);
    setSelectedMatch(null);
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setErrorText(null);
    
    try {
      // Fetch match data
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const endDate = new Date(today);
      endDate.setDate(today.getDate() + 14);

      // Parallel fetching for better performance
      // Include featured match fetch (only for football)
      const fetchPromises = [
        fetchRecentChats(5), // Fetch enough chats to ensure we have at least 3 valid ones after filtering
        fetchNewsFromApi({ limit: 20 }),
        getBlogPosts({ limitCount: 5 }).catch(() => ({ success: false, posts: [] })),
        fetchFixtures({ live: 'all' }, selectedSport).catch(() => []),
        fetchFixtures({
          season: getCurrentSeasonForSport(selectedSport),
          from: today.toISOString().split('T')[0],
          to: endDate.toISOString().split('T')[0],
        }, selectedSport).catch(() => []),
        fetchCommunityHighlights(5).catch(() => []), // Fetch community highlights
      ];
      
      // Only fetch featured match for football
      if (selectedSport === 'football') {
        fetchPromises.push(getFeaturedMatch().catch(() => null));
      }
      
      const results = await Promise.allSettled(fetchPromises);
      const [recentChatsData, newsData, blogData, liveMatches, upcomingMatchesData, communityHighlightsData] = results;
      // featuredMatchData is only present when selectedSport === 'football'
      // Always ensure featuredMatchData is defined to prevent undefined errors
      const featuredMatchData = (selectedSport === 'football' && results.length > 6 && results[6]) 
        ? results[6] 
        : { status: 'rejected', value: null };
      
      // Process community highlights
      if (communityHighlightsData.status === 'fulfilled' && Array.isArray(communityHighlightsData.value)) {
        setCommunityHighlights(communityHighlightsData.value);
      } else {
        setCommunityHighlights([]);
      }

      // Process recent chats
      if (recentChatsData.status === 'fulfilled' && Array.isArray(recentChatsData.value)) {
        const chats = recentChatsData.value;
        setRecentChats(chats);
        // Set latest chat as first one for backward compatibility
        setLatestChat(chats.length > 0 ? chats[0] : null);
      } else {
        setRecentChats([]);
        setLatestChat(null);
      }

      // Process news data
      if (newsData.status === 'fulfilled') {
        const normalizedNews = newsData.value
          .filter(article => article.title && article.url && article.title !== '[Removed]')
          .slice(0, 10)
          .map(article => {
            const publishedDate = safeParseDate(article.publishedAt);
            return {
              id: article.url,
              title: article.title,
              url: article.url,
              imageUrl: article.urlToImage,
              source: article.source?.name || 'Unknown Source',
              createdAt: publishedDate || new Date(),
              type: 'news',
            };
          });
        setLatestNews(normalizedNews);
      } else {
        setLatestNews([]);
      }

      // Process blog data
      if (blogData.status === 'fulfilled' && blogData.value?.success && blogData.value?.posts) {
        setBlogHighlights(blogData.value.posts.slice(0, 5));
      } else {
        setBlogHighlights([]);
      }

      // Check for rate limit errors
      const checkRateLimit = (result) => {
        if (result.status === 'fulfilled' && result.value?.rateLimitExceeded) {
          return true;
        }
        if (result.status === 'rejected' && result.reason?.rateLimitExceeded) {
          return true;
        }
        return false;
      };

      const hasRateLimit = checkRateLimit(liveMatches) || checkRateLimit(upcomingMatchesData);
      if (hasRateLimit) {
        setErrorText('API daily limit reached. The limit resets at midnight UTC. Please try again later or upgrade your plan at https://dashboard.api-football.com');
      }

      // Process match data
      const mapMatchData = (match) => {
        const fixtureDate = match.fixture?.date || match.date;
        const parsedDate = safeParseDate(fixtureDate) || new Date();

        return {
          id: (match.fixture?.id || match.id)?.toString() || Math.random().toString(),
          homeTeam: match.teams?.home?.name || match.homeTeam?.name || 'TBD',
          awayTeam: match.teams?.away?.name || match.awayTeam?.name || 'TBD',
          homeScore: match.goals?.home ?? match.score?.home ?? null,
          awayScore: match.goals?.away ?? match.score?.away ?? null,
          homeTeamLogo: match.teams?.home?.logo || match.homeTeam?.logo || 'https://via.placeholder.com/40x40?text=Home',
          awayTeamLogo: match.teams?.away?.logo || match.awayTeam?.logo || 'https://via.placeholder.com/40x40?text=Away',
          leagueName: match.league?.name || match.leagueName || 'Unknown',
          leagueId: (match.league?.id || match.leagueId)?.toString(),
          status: match.fixture?.status?.short || match.status?.short || 'NS',
          kickOffTime: parsedDate,
          time: (() => {
            // Get elapsed time - try multiple paths
            let elapsed = match.fixture?.status?.elapsed || match.status?.elapsed || null;
            
            // If elapsed is 90 but match is still live (not FT), check for extra time
            if (elapsed === 90) {
              const statusShort = match.fixture?.status?.short || match.status?.short || '';
              if (['ET', 'PEN', 'AET', '2H'].includes(statusShort)) {
                // Match might be in extra time - try to get actual elapsed time
                const extraTime = match.fixture?.status?.extra || match.status?.extra || null;
                if (extraTime) {
                  elapsed = 90 + extraTime;
                } else if (match.fixture?.date || match.date) {
                  // Calculate from kickoff time
                  const kickoffDate = new Date(match.fixture?.date || match.date);
                  const now = new Date();
                  const diffMinutes = Math.floor((now - kickoffDate) / 60000);
                  if (diffMinutes > 90 && diffMinutes < 150) {
                    elapsed = diffMinutes;
                  }
                }
              }
            }
            
            return elapsed;
          })(),
          sport: selectedSport,
        };
      };

      // Ensure we have an array - handle both direct arrays and objects with data property
      const liveMatchesRaw = liveMatches.status === 'fulfilled'
        ? (Array.isArray(liveMatches.value) 
            ? liveMatches.value 
            : (liveMatches.value?.data || []))
        : [];
      
      const processedLive = liveMatchesRaw.map(mapMatchData);

      const now = new Date();
      // Ensure we have an array - handle both direct arrays and objects with data property
      const upcomingMatchesRaw = upcomingMatchesData.status === 'fulfilled' 
        ? (Array.isArray(upcomingMatchesData.value) 
            ? upcomingMatchesData.value 
            : (upcomingMatchesData.value?.data || []))
        : [];
      
      const processedUpcoming = upcomingMatchesRaw
        .filter(match => {
          const status = match.fixture?.status?.short || match.status?.short || 'NS';
          const matchDate = safeParseDate(match.fixture?.date || match.date);
          return status === 'NS' && matchDate && matchDate > now;
        })
        .map(mapMatchData)
        .sort((a, b) => a.kickOffTime - b.kickOffTime);
        // Removed match limit - showing all upcoming matches

      setFootballMatches({ live: processedLive, upcoming: processedUpcoming });
      
      // Set featured match (only for football)
      if (selectedSport === 'football' && featuredMatchData && featuredMatchData.status === 'fulfilled' && featuredMatchData.value) {
        setFeaturedMatch(featuredMatchData.value);
      } else {
        setFeaturedMatch(null);
      }

    } catch (e) {
      console.error("Failed to fetch data: ", e);
      // We don't want to break the whole screen if just one part fails
      if (e.message.includes('403')) {
        setErrorText('Some data could not be loaded (API Limit).');
      } else {
        setErrorText('Failed to load some data.');
      }
      // Ensure we have empty states if fetch failed
      if (!latestNews) setLatestNews([]);
      setFeaturedMatch(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    
    // For live matches, refresh data every 15 seconds
    const intervalId = setInterval(() => {
      fetchData();
    }, 15000); // Refresh every 15 seconds to keep live match data updated
    
    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [selectedSport]);

  // Real-time subscription to chat updates - detect when chats are updated
  useEffect(() => {
    if (isGuest || !user) return;

    // Subscribe to the most recently updated chats to detect new messages
    const matchChatsRef = collection(db, 'matchChats');
    const matchChatsQuery = query(
      matchChatsRef,
      orderBy('lastMessageAt', 'desc'),
      limit(10) // Monitor top 10 most recent chats
    );

    const unsubscribe = onSnapshot(
      matchChatsQuery,
      async (snapshot) => {
        // When chats are updated, refresh recent chats to get the latest order
        try {
          const chats = await fetchRecentChats(5);
          if (chats && Array.isArray(chats)) {
            // Update recent chats - this will trigger mainMatchToDisplay recalculation
            setRecentChats(chats);
            // Update latest chat
            setLatestChat(chats.length > 0 ? chats[0] : null);
            
            // If the most recent chat has a live match, fetch updated match data
            if (chats.length > 0 && chats[0].fixtureId) {
              const chatMatch = chats[0];
              const isLive = ['1H', '2H', 'HT', 'ET', 'P', 'LIVE', 'BT'].includes(chatMatch.status);
              
              if (isLive) {
                // Fetch latest match data for the chat's match
                try {
                  const updatedFixture = await getFixtureById(chatMatch.fixtureId);
                  if (updatedFixture) {
                    // Update the chat's match data in recentChats
                    setRecentChats(prevChats => 
                      prevChats.map(chat => 
                        chat.fixtureId === chatMatch.fixtureId
                          ? {
                              ...chat,
                              homeScore: updatedFixture.goals?.home ?? updatedFixture.score?.fulltime?.home ?? chat.homeScore,
                              awayScore: updatedFixture.goals?.away ?? updatedFixture.score?.fulltime?.away ?? chat.awayScore,
                              status: updatedFixture.fixture?.status?.short || updatedFixture.status?.short || chat.status,
                              time: updatedFixture.fixture?.status?.elapsed || updatedFixture.status?.elapsed || chat.time,
                            }
                          : chat
                      )
                    );
                  }
                } catch (matchError) {
                  console.warn('Error fetching updated match data for chat:', matchError);
                }
              }
            }
          }
        } catch (error) {
          console.warn('Error refreshing chats on update:', error);
        }
      },
      (error) => {
        console.warn('Error subscribing to chat updates:', error);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [user, isGuest]);

  // Memoize sport change handler to prevent unnecessary re-renders
  const handleSportChange = useCallback((sport) => {
    setSelectedSport(sport);
    // Data will be refetched automatically via useEffect
  }, []);

  // Determine which match to display prominently
  // Priority: Most recent chat's match > Most recent live match > Most recent upcoming match
  // Filter out old matches (only show matches from today onwards)
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  // Filter live matches - only show truly live matches, sorted by most recent (by time/status)
  const currentLiveMatches = footballMatches.live
    .filter(match => {
      const isLive = ['1H', '2H', 'HT', 'ET', 'P', 'LIVE', 'BT'].includes(match.status);
      return isLive;
    })
    .sort((a, b) => {
      // Sort by time (elapsed minutes) - higher time = more recent
      const timeA = a.time ?? 0;
      const timeB = b.time ?? 0;
      if (timeA !== timeB) return timeB - timeA;
      // If same time, sort by status priority (2H > 1H > HT > ET > P)
      const statusPriority = { '2H': 5, '1H': 4, 'HT': 3, 'ET': 2, 'P': 1, 'LIVE': 6, 'BT': 7 };
      return (statusPriority[b.status] || 0) - (statusPriority[a.status] || 0);
    });
  
  // Get most recent chat's match info (if chat exists and is recent)
  const mostRecentChat = recentChats.length > 0 ? recentChats[0] : null;
  const recentChatMatch = mostRecentChat && mostRecentChat.fixtureId ? {
    id: mostRecentChat.fixtureId,
    homeTeam: mostRecentChat.homeTeam,
    awayTeam: mostRecentChat.awayTeam,
    homeTeamLogo: mostRecentChat.homeTeamLogo,
    awayTeamLogo: mostRecentChat.awayTeamLogo,
    leagueName: mostRecentChat.leagueName,
    status: mostRecentChat.status || 'NS',
    homeScore: mostRecentChat.homeScore ?? null,
    awayScore: mostRecentChat.awayScore ?? null,
    time: mostRecentChat.time ?? null,
    kickOffTime: mostRecentChat.kickOffTime || new Date(),
    lastMessageAt: mostRecentChat.lastMessageAt,
    sport: 'football',
    chatGroupId: mostRecentChat.chatGroupId,
  } : null;
  
  // Check if recent chat match is actually live (need to check against current live matches)
  const recentChatMatchIsLive = recentChatMatch && ['1H', '2H', 'HT', 'ET', 'P', 'LIVE', 'BT'].includes(recentChatMatch.status);
  const recentChatMatchInLiveList = recentChatMatch && currentLiveMatches.some(m => m.id === recentChatMatch.id);
  
  // If recent chat match is live, use the data from live matches instead (more up-to-date)
  const recentChatMatchToUse = recentChatMatchIsLive && recentChatMatchInLiveList
    ? currentLiveMatches.find(m => m.id === recentChatMatch.id) || recentChatMatch
    : recentChatMatch;
  
  // Filter upcoming matches - only show matches from today onwards
  const currentUpcomingMatches = footballMatches.upcoming.filter(match => {
    if (!match.kickOffTime) return false;
    const matchDate = match.kickOffTime instanceof Date ? match.kickOffTime : new Date(match.kickOffTime);
    return matchDate >= today;
  });
  
  // Determine main match to display
  // Priority: Most recent chat's match > Most recent live match > Most recent upcoming match
  let mainMatchToDisplay = null;
  
  // Priority 1: Most recent chat's match (if chat updated in last 24h)
  if (recentChatMatchToUse && mostRecentChat?.lastMessageAt) {
    const chatUpdateTime = mostRecentChat.lastMessageAt instanceof Date 
      ? mostRecentChat.lastMessageAt 
      : new Date(mostRecentChat.lastMessageAt);
    const hoursSinceUpdate = (now - chatUpdateTime) / (1000 * 60 * 60);
    
    if (hoursSinceUpdate < 24) {
      // Show most recent chat's match if updated in last 24h
      mainMatchToDisplay = recentChatMatchToUse;
    }
  }
  
  // Priority 2: Most recent live match (if no recent chat)
  if (!mainMatchToDisplay && currentLiveMatches.length > 0) {
    // Show most recent live match (already sorted by most recent)
    mainMatchToDisplay = currentLiveMatches[0];
  }
  
  // Priority 3: Most recent upcoming match (if no chat and no live match)
  if (!mainMatchToDisplay && currentUpcomingMatches.length > 0) {
    // Show most recent upcoming match (already sorted by kickOffTime)
    mainMatchToDisplay = currentUpcomingMatches[0];
  }
  
  // Upcoming matches to display (exclude the main match if it's upcoming)
  const upcomingMatchesToDisplay = currentUpcomingMatches
    .filter(match => !mainMatchToDisplay || match.id !== mainMatchToDisplay.id)
    .slice(0, mainMatchToDisplay ? 3 : 4);

  // Update live match card in real-time
  useEffect(() => {
    if (!mainMatchToDisplay?.id) return;
    
    const isLive = ['1H', '2H', 'HT', 'ET', 'P', 'LIVE', 'BT'].includes(mainMatchToDisplay.status);
    if (!isLive) return;
    
    const updateLiveMatch = async () => {
      try {
        const updatedFixture = await getFixtureById(mainMatchToDisplay.id);
        if (updatedFixture) {
          // Get elapsed time - try multiple possible paths, same as MatchDetailScreen
          let elapsedTime = updatedFixture.fixture?.status?.elapsed || 
                            updatedFixture.status?.elapsed || 
                            updatedFixture.fixture?.status?.minute || 
                            updatedFixture.status?.minute || 
                            null;
          
          // If elapsed is 90 but match is still live (not FT), check if there's extra time
          // Some APIs cap elapsed at 90 for regular time, but the match might be in extra time
          if (elapsedTime === 90) {
            const statusShort = updatedFixture.fixture?.status?.short || updatedFixture.status?.short || '';
            if (statusShort !== 'FT' && ['ET', 'PEN', 'AET', '2H'].includes(statusShort)) {
              // Match is in extra time or second half with injury time - try to get actual elapsed time
              // Calculate from kickoff time if available
              const kickoffTime = updatedFixture.fixture?.date || updatedFixture.date;
              if (kickoffTime) {
                const kickoffDate = new Date(kickoffTime);
                const now = new Date();
                const diffMinutes = Math.floor((now - kickoffDate) / 60000);
                if (diffMinutes > 90 && diffMinutes < 150) { // Between 90 and 150 minutes (reasonable for extra time)
                  elapsedTime = diffMinutes;
                }
              }
            }
          }
          
          const updatedMatch = {
            id: (updatedFixture.fixture?.id || updatedFixture.id)?.toString() || mainMatchToDisplay.id,
            homeTeam: updatedFixture.teams?.home?.name || mainMatchToDisplay.homeTeam,
            awayTeam: updatedFixture.teams?.away?.name || mainMatchToDisplay.awayTeam,
            homeScore: updatedFixture.goals?.home ?? updatedFixture.score?.fulltime?.home ?? mainMatchToDisplay.homeScore,
            awayScore: updatedFixture.goals?.away ?? updatedFixture.score?.fulltime?.away ?? mainMatchToDisplay.awayScore,
            homeTeamLogo: updatedFixture.teams?.home?.logo || mainMatchToDisplay.homeTeamLogo,
            awayTeamLogo: updatedFixture.teams?.away?.logo || mainMatchToDisplay.awayTeamLogo,
            leagueName: updatedFixture.league?.name || mainMatchToDisplay.leagueName,
            status: updatedFixture.fixture?.status?.short || updatedFixture.status?.short || mainMatchToDisplay.status,
            time: elapsedTime,
            kickOffTime: mainMatchToDisplay.kickOffTime,
            sport: mainMatchToDisplay.sport || 'football',
          };
          
          // Update in footballMatches
          setFootballMatches(prev => ({
            ...prev,
            live: prev.live.map(match => 
              match.id === mainMatchToDisplay.id ? updatedMatch : match
            ),
          }));
          
          // Also update featuredMatch if it matches
          if (featuredMatch && featuredMatch.id === mainMatchToDisplay.id) {
            setFeaturedMatch(updatedMatch);
          }
          
          // Note: mainMatchToDisplay is computed from footballMatches state,
          // so updating footballMatches above will cause it to recalculate on next render
        }
      } catch (error) {
        console.warn('Error updating live match:', error);
        // Non-critical - continue with existing data
      }
    };
    
    // Update immediately, then every 10 seconds
    updateLiveMatch();
    const intervalId = setInterval(updateLiveMatch, 10000);
    
    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [mainMatchToDisplay?.id, mainMatchToDisplay?.status, featuredMatch?.id]);

  // Show skeleton loaders for initial load - never show blank screen
  const showSkeletons = loading && footballMatches.live.length === 0 && footballMatches.upcoming.length === 0 && latestNews.length === 0;

  return (
    <>
    <ScrollView style={[styles.container, { backgroundColor: theme.background }]} showsVerticalScrollIndicator={false}>

      {/* Sign In/Sign Up Banner for Guest Users */}
      {isGuest && (
        <View style={[styles.authBanner, { backgroundColor: theme.primary }]}>
          <View style={styles.authBannerContent}>
            <Ionicons name="person-circle-outline" size={32} color="#fff" />
            <View style={styles.authBannerText}>
              <Text style={styles.authBannerTitle}>Join Fanverse Sports</Text>
              <Text style={styles.authBannerSubtitle}>Sign in to chat, predict, and more!</Text>
            </View>
          </View>
          <View style={styles.authBannerButtons}>
            <TouchableOpacity
              style={[styles.authButton, styles.authButtonSecondary]}
              onPress={() => router.push('/(tabs)/SignInScreen')}
            >
              <Text style={styles.authButtonSecondaryText}>Sign In</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.authButton, styles.authButtonPrimary]}
              onPress={() => router.push('/(tabs)/SignUpScreen')}
            >
              <Text style={styles.authButtonPrimaryText}>Sign Up</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
      
      {/* Main featured / live / upcoming match card (rendered below as featured) */}

      {/* Sport Selector */}
      <SportsSelector selectedSport={selectedSport} onSportChange={handleSportChange} />

      {/* Error Display */}
      {errorText && (
        <View style={[styles.errorContainer, { backgroundColor: theme.error + '10', borderColor: theme.error }]}>
          <Text style={[styles.errorText, { color: theme.error }]}>{errorText}</Text>
          <TouchableOpacity onPress={fetchData} style={[styles.retryButton, { backgroundColor: theme.error }]}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Featured/Live Match Card - Prominently displayed at the top */}
      {mainMatchToDisplay && (
        <LiveMatchCard 
          item={mainMatchToDisplay} 
          theme={theme} 
          router={router} 
          onPredict={handlePredict}
        />
      )}

      {/* Recent Chats Section - Only show if main match card is not from a chat */}
      {recentChats.length > 0 && (!mainMatchToDisplay || !mostRecentChat || mainMatchToDisplay.id !== mostRecentChat.fixtureId) && (
        <>
          <View style={[styles.sectionHeaderContainer, styles.recentChatsHeaderContainer]}>
            <View style={styles.sectionHeaderLeft}>
              <Ionicons name="chatbubbles" size={22} color={theme.primary} />
              <Text style={[styles.sectionHeader, { color: theme.text, marginLeft: 8 }]}>Recent Chats</Text>
            </View>
            <TouchableOpacity
              style={styles.viewAllButton}
              onPress={() => router.push('/(tabs)/ChatsScreen')}
            >
              <Text style={[styles.viewAllText, { color: theme.primary }]}>View All</Text>
              <Ionicons name="chevron-forward" size={16} color={theme.primary} />
            </TouchableOpacity>
          </View>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.recentChatsHorizontalContainer}
            style={styles.recentChatsScrollView}
          >
            {recentChats
              .filter(chat => !mainMatchToDisplay || chat.fixtureId !== mainMatchToDisplay.id)
              .slice(0, 3)
              .map((chat) => (
                <RecentChatCard 
                  key={chat.id} 
                  item={chat} 
                  theme={theme} 
                  router={router} 
                />
              ))}
            {recentChats.filter(chat => !mainMatchToDisplay || chat.fixtureId !== mainMatchToDisplay.id).length > 3 && (
              <TouchableOpacity
                style={[styles.viewMoreChatCard, { backgroundColor: theme.cardBackground, borderColor: theme.border }]}
                onPress={() => router.push('/(tabs)/ChatsScreen')}
                activeOpacity={0.7}
              >
                <Ionicons name="ellipsis-horizontal" size={32} color={theme.primary} />
                <Text style={[styles.viewMoreText, { color: theme.text }]}>View More</Text>
                <Text style={[styles.viewMoreCount, { color: theme.subtleText }]}>
                  +{recentChats.filter(chat => !mainMatchToDisplay || chat.fixtureId !== mainMatchToDisplay.id).length - 3} more
                </Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </>
      )}
      
      {/* Quick Actions */}
      <View style={styles.quickActionsContainer}>
        <TouchableOpacity
          style={[styles.quickActionButton, { backgroundColor: theme.cardBackground }]}
          onPress={() => router.push('/(tabs)/MatchesScreen')}
        >
          <Ionicons name="calendar-outline" size={24} color={theme.primary} />
          <Text style={[styles.quickActionText, { color: theme.text }]}>Fixtures</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.quickActionButton, { backgroundColor: theme.cardBackground }]}
          onPress={() => router.push('/(tabs)/LeaguesScreen')}
        >
          <Ionicons name="trophy-outline" size={24} color={theme.primary} />
          <Text style={[styles.quickActionText, { color: theme.text }]}>Leagues</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.quickActionButton, { backgroundColor: theme.cardBackground }]}
          onPress={() => router.push('/(tabs)/TopScorersScreen')}
        >
          <Ionicons name="star-outline" size={24} color={theme.primary} />
          <Text style={[styles.quickActionText, { color: theme.text }]}>Stats</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.quickActionButton, { backgroundColor: theme.cardBackground }]}
          onPress={() => router.push('/(tabs)/FavoritesScreen')}
        >
          <Ionicons name="heart-outline" size={24} color={theme.primary} />
          <Text style={[styles.quickActionText, { color: theme.text }]}>Favorites</Text>
        </TouchableOpacity>
      </View>

      {/* Upcoming Matches Section */}
      {upcomingMatchesToDisplay.length > 0 && (
        <>
          <View style={styles.sectionHeaderContainer}>
            <Text style={[styles.sectionHeader, { color: theme.text }]}>Upcoming Matches</Text>
            <TouchableOpacity
              style={styles.viewAllButton}
              onPress={() => router.push('/(tabs)/MatchesScreen')}
            >
              <Text style={[styles.viewAllText, { color: theme.primary }]}>View All</Text>
              <Ionicons name="chevron-forward" size={16} color={theme.primary} />
            </TouchableOpacity>
          </View>
          <FlatList
            data={upcomingMatchesToDisplay}
            renderItem={({ item }) => <MatchListItem item={item} theme={theme} router={router} onPredict={handlePredict} />}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.matchListContent}
            scrollEnabled={false}
          />
        </>
      )}
      
      {/* News & Blogs Section */}
      <View style={styles.sectionHeaderContainer}>
        <Text style={[styles.sectionHeader, { color: theme.text }]}>News & Blogs</Text>
        <TouchableOpacity
          style={styles.viewAllButton}
          onPress={() => router.push(activeTab === 'news' ? '/(tabs)/NewsScreen' : '/(tabs)/BlogScreen')}
        >
          <Text style={[styles.viewAllText, { color: theme.primary }]}>View All</Text>
          <Ionicons name="chevron-forward" size={16} color={theme.primary} />
        </TouchableOpacity>
      </View>
      
      <View style={[styles.newsBlogNav, { backgroundColor: theme.cardBackground }]}>
        <TouchableOpacity
            style={[styles.newsBlogButton, activeTab === 'news' && styles.activeNewsBlogButton, activeTab === 'news' && { backgroundColor: theme.primary }]}
            onPress={() => setActiveTab('news')}
        >
            <Text style={activeTab === 'news' ? styles.activeNewsBlogButtonText : [styles.newsBlogButtonText, { color: theme.text }]}>News</Text>
        </TouchableOpacity>
        <TouchableOpacity
            style={[styles.newsBlogButton, activeTab === 'blogs' && styles.activeNewsBlogButton, activeTab === 'blogs' && { backgroundColor: theme.primary }]}
            onPress={() => setActiveTab('blogs')}
        >
            <Text style={activeTab === 'blogs' ? styles.activeNewsBlogButtonText : [styles.newsBlogButtonText, { color: theme.text }]}>Blogs</Text>
        </TouchableOpacity>
      </View>

      {/* News List - Only renders if data exists */}
      {activeTab === 'news' && (
        latestNews.length > 0 ? (
          <FlatList
            data={latestNews.slice(0, 5)}
            renderItem={({ item }) => <HorizontalNewsItem item={item} theme={theme} router={router} />}
            keyExtractor={(item, index) => {
              if (item?.id) return String(item.id);
              if (item?.url) return `news-${item.url}`;
              return `news-${index}-${Date.now()}`;
            }}
            contentContainerStyle={styles.newsListContent}
            horizontal={true}
            showsHorizontalScrollIndicator={false}
          />
        ) : (
          <View style={{ paddingHorizontal: 15, paddingBottom: 10 }}>
            <Text style={{ color: theme.subtleText, fontStyle: 'italic' }}>
              {errorText ? 'News preview currently unavailable.' : 'No latest news found.'}
            </Text>
          </View>
        )
      )}

      {/* Blog Highlights shown on Home (when on News tab) */}
      {activeTab === 'news' && blogHighlights.length > 0 && (
        <>
          <View style={styles.sectionHeaderContainer}>
            <View style={styles.sectionHeaderLeft}>
              <Ionicons name="document-text" size={22} color={theme.primary} />
              <Text style={[styles.sectionHeader, { color: theme.text, marginLeft: 8 }]}>Blog Highlights</Text>
            </View>
            <TouchableOpacity
              style={styles.viewAllButton}
              onPress={() => router.push('/(tabs)/BlogScreen')}
            >
              <Text style={[styles.viewAllText, { color: theme.primary }]}>View All</Text>
              <Ionicons name="chevron-forward" size={16} color={theme.primary} />
            </TouchableOpacity>
          </View>
          <FlatList
            data={blogHighlights}
            renderItem={({ item }) => <HorizontalBlogItem item={item} theme={theme} router={router} />}
            keyExtractor={(item) => `blog-${item.id}`}
            contentContainerStyle={styles.newsListContent}
            horizontal={true}
            showsHorizontalScrollIndicator={false}
          />
        </>
      )}

      {/* Blog Highlights List */}
      {activeTab === 'blogs' && (
        blogHighlights.length > 0 ? (
          <FlatList
            data={blogHighlights}
            renderItem={({ item }) => <HorizontalBlogItem item={item} theme={theme} router={router} />}
            keyExtractor={(item) => `blog-${item.id}`}
            contentContainerStyle={styles.newsListContent}
            horizontal={true}
            showsHorizontalScrollIndicator={false}
          />
        ) : (
          <View style={{ paddingHorizontal: 15, paddingBottom: 10 }}>
            <Text style={{ color: theme.subtleText, fontStyle: 'italic' }}>
              No blog posts found.
            </Text>
          </View>
        )
      )}

      {/* Latest Blogs removed per tester request */}

    </ScrollView>
    <PredictionModal
      visible={predictionModalVisible}
      onClose={() => {
        setPredictionModalVisible(false);
        setSelectedMatch(null);
      }}
      match={selectedMatch}
      user={user}
      onPredictionSubmitted={handlePredictionSubmitted}
    />
  </>
  );
};

// --- Styles ---

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorContainer: {
    margin: 15,
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 8,
  },
  retryButton: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 6,
    marginTop: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  infoBlock: {
    marginHorizontal: 15,
    padding: 15,
    borderRadius: 10,
    marginTop: 10,
    alignItems: 'center',
  },
  infoText: {
    fontSize: 16,
    textAlign: 'center',
  },
  sectionHeaderContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    marginHorizontal: 15,
    marginBottom: 12,
  },
  recentChatsHeaderContainer: {
    marginTop: 10, // Less top margin since it's at the top
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionHeader: { 
    fontSize: 22, 
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  viewAllButton: { 
    flexDirection: 'row', 
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  viewAllText: { 
    fontSize: 14, 
    fontWeight: '700', 
    marginRight: 4,
  },
  recentChatsScrollView: {
    marginBottom: 8,
  },
  
  // News/Blog Navigation Styles
  newsBlogNav: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 15,
    marginBottom: 15,
    borderRadius: 12,
    padding: 4,
  },
  newsBlogButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 10,
  },
  activeNewsBlogButton: {
    // Background color set in inline styles
  },
  newsBlogButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  activeNewsBlogButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  
  // Live Match Card Styles - Prominent blue card design
  liveMatchCard: {
    marginHorizontal: 15,
    padding: 24,
    borderRadius: 16,
    marginTop: 10,
    marginBottom: 20,
    // backgroundColor set inline via theme.primary
    ...(Platform.OS === 'web' ? {
      boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.15)',
    } : {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.2,
      shadowRadius: 8,
      elevation: 5,
    }),
  },
  leagueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  liveMatchLeague: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    flex: 1,
  },
  liveIndicator: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#fff',
    backgroundColor: '#FF3B30',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: 'hidden',
  },
  scoreBoard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
    paddingVertical: 8,
  },
  teamScoreBlock: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  teamLogo: {
    width: 50,
    height: 50,
    marginBottom: 8,
  },
  teamLogoPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginBottom: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  teamLogoPlaceholderText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
  },
  teamAbbr: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 6,
    letterSpacing: 1,
  },
  teamNameFull: {
    fontSize: 12,
    fontWeight: '500',
    color: '#fff',
    opacity: 0.95,
    textAlign: 'center',
  },
  scoreCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  scoresRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  liveScore: {
    fontSize: 56,
    fontWeight: 'bold',
    color: '#fff',
    letterSpacing: 2,
  },
  scoreDivider: {
    fontSize: 32,
    fontWeight: '300',
    color: '#fff',
    opacity: 0.7,
    marginHorizontal: 12,
  },
  timeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
    opacity: 0.9,
  },
  liveMatchActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 4,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 0,
  },
  chatActionButton: {
    backgroundColor: '#ffffff',
  },
  liveActionButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  predictActionButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  actionButtonDisabled: {
    opacity: 0.4,
  },
  actionButtonText: {
    color: 'rgba(255, 255, 255, 0.95)',
    marginLeft: 8,
    fontWeight: '700',
    fontSize: 14,
  },

  // Match List Item Styles
  matchListContent: { paddingHorizontal: 15 },
  matchListItem: {
    borderRadius: 10,
    padding: 15,
    marginBottom: 8,
  },
  matchListItemContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  matchListItemTeams: {
    flex: 3,
  },
  matchListItemTime: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginLeft: 10,
  },
  matchListItemTeamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  matchListItemLogo: {
    width: 20,
    height: 20,
    marginRight: 8,
  },
  matchListItemTeamName: {
    flex: 1,
    fontSize: 15,
  },
  matchListItemScore: {
    fontSize: 16,
    fontWeight: 'bold',
    minWidth: 20,
    textAlign: 'right',
  },
  matchListItemTimeText: {
    fontSize: 13,
  },
  matchListItemLeagueText: {
    fontSize: 11,
    marginTop: 2,
    maxWidth: '100%',
  },
  matchListItemActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(128, 128, 128, 0.2)',
  },
  matchListActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    gap: 6,
  },
  matchListActionButtonDisabled: {
    opacity: 0.5,
  },
  matchListActionButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },

  // Quick Actions
  quickActionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    marginVertical: 15,
  },
  quickActionButton: {
    alignItems: 'center',
    borderRadius: 10,
    padding: 15,
    width: '23%', 
  },
  quickActionText: {
    marginTop: 8,
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },

  // Latest News Styles
  newsListContent: { paddingHorizontal: 15, paddingBottom: 20 },
  newsCard: {
    width: Dimensions.get('window').width * 0.45, 
    borderRadius: 10,
    overflow: 'hidden',
    marginRight: 15,
    marginBottom: 5,
  },
  newsImage: {
    width: '100%',
    height: 100,
  },
  newsImagePlaceholder: {
    width: '100%',
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  newsContent: { padding: 10 },
  newsTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
    minHeight: 50,
  },
  newsSource: { fontSize: 11, fontStyle: 'italic' },
  blogMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  blogActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  blogActionCount: {
    fontSize: 10,
    marginLeft: 4,
  },

  // Community Highlights
  communityListContent: { paddingHorizontal: 15, paddingBottom: 20 },
  
  // Recent Chats - Horizontal Scroll
  recentChatsHorizontalContainer: { 
    paddingHorizontal: 15, 
    paddingBottom: 20,
    paddingRight: 15,
  },
  recentChatCard: {
    width: width * 0.85,
    marginRight: 12,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1.5,
    position: 'relative',
    overflow: 'hidden',
    ...(Platform.OS === 'web'
      ? {
          boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.12)',
        }
      : {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 3 },
          shadowOpacity: 0.12,
          shadowRadius: 6,
          elevation: 4,
        }),
  },
  chatCardLiveOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 18,
  },
  chatCardLogos: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    position: 'relative',
    paddingHorizontal: 8,
  },
  chatCardLogoContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 4,
  },
  chatCardLogo: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  chatCardLogoPlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  chatCardDivider: {
    width: 1,
    height: 40,
    marginHorizontal: 8,
  },
  chatCardLiveBadge: {
    position: 'absolute',
    top: -6,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 5,
    ...(Platform.OS === 'web'
      ? {
          boxShadow: '0px 2px 6px rgba(255, 59, 48, 0.4)',
        }
      : {
          shadowColor: '#FF3B30',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.4,
          shadowRadius: 3,
          elevation: 3,
        }),
  },
  chatCardLiveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#fff',
  },
  chatCardLiveText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  chatCardInfo: {
    alignItems: 'center',
  },
  chatCardTeams: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 6,
    minHeight: 42,
    letterSpacing: -0.2,
  },
  chatCardLeagueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    gap: 4,
  },
  chatCardLeague: {
    fontSize: 11,
    textAlign: 'center',
    fontWeight: '600',
  },
  chatCardMessageContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    width: '100%',
    marginBottom: 8,
    paddingHorizontal: 4,
    minHeight: 36,
  },
  chatCardMessage: {
    fontSize: 12,
    textAlign: 'left',
    flex: 1,
    lineHeight: 16,
  },
  chatCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    marginTop: 4,
  },
  chatCardTime: {
    fontSize: 11,
    textAlign: 'center',
    fontWeight: '500',
  },
  liveScoreContainer: {
    marginVertical: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 59, 48, 0.1)',
  },
  liveScoreText: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 1,
  },
  viewMoreChatCard: {
    width: width * 0.85,
    marginRight: 12,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    ...(Platform.OS === 'web'
      ? {
          boxShadow: '0px 2px 8px rgba(0, 0, 0, 0.05)',
        }
      : {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.05,
          shadowRadius: 4,
          elevation: 2,
        }),
  },
  viewMoreText: {
    fontSize: 15,
    fontWeight: '600',
    marginTop: 8,
  },
  viewMoreCount: {
    fontSize: 12,
    marginTop: 4,
  },
  recentChatsContainer: { 
    paddingHorizontal: 15, 
    paddingBottom: 20,
  },
  recentChatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 0,
    borderBottomWidth: 1,
    marginBottom: 0,
  },
  recentChatAvatarContainer: {
    position: 'relative',
    marginRight: 12,
  },
  recentChatAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  liveBadgeSmall: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  liveDotSmall: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#fff',
  },
  recentChatInfo: {
    flex: 1,
    marginRight: 8,
  },
  recentChatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  recentChatName: {
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  recentChatTime: {
    fontSize: 12,
  },
  recentChatLastMessage: {
    fontSize: 13,
    marginBottom: 2,
  },
  recentChatLeague: {
    fontSize: 11,
    marginTop: 2,
  },
  communityCard: {
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
  },
  communityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    justifyContent: 'space-between', 
  },
  communityHeaderText: {
    marginLeft: 10,
    flex: 1, 
  },
  communityUser: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  communityTime: {
    fontSize: 11,
  },
  communityPost: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 12,
  },
  communityActions: {
    flexDirection: 'row',
    gap: 20,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionCount: {
    marginLeft: 4,
    fontSize: 12,
  },
  sourcePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 15,
    borderWidth: 1,
  },
  sourceText: {
    fontSize: 10,
    marginLeft: 4,
    fontWeight: '600',
  },

  // Auth Banner Styles
  authBanner: {
    marginHorizontal: 15,
    marginTop: 15,
    marginBottom: 10,
    borderRadius: 12,
    padding: 16,
    ...(Platform.OS === 'web' ? {
      boxShadow: '0px 2px 4px rgba(0, 0, 0, 0.1)',
    } : {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3,
    }),
  },
  authBannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  authBannerText: {
    flex: 1,
    marginLeft: 12,
  },
  authBannerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  authBannerSubtitle: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.9,
  },
  authBannerButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  authButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authButtonPrimary: {
    backgroundColor: '#fff',
  },
  authButtonSecondary: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 1,
    borderColor: '#fff',
  },
  authButtonPrimaryText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  authButtonSecondaryText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default HomeScreen;