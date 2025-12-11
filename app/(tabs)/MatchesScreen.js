// app/(tabs)/MatchesScreen.js

import React, { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Image, 
  TouchableOpacity, 
  ActivityIndicator,
  RefreshControl,
  SectionList,
  ScrollView,
  Animated,
  Dimensions,
  Platform,
  Alert,
  LayoutAnimation,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

// --- IMPORTS ---
import { Colors } from '../../src/constants/Colors'; 
import { fetchLeagues, fetchFixtures, getCurrentSeasonForSport } from '../../src/services/sportsApiService';
import { fetchFixturesByDateRange } from '../../src/services/footballApi';
import { safeParseDate, formatElapsedTime, formatTime } from '../../src/utils/dateUtils';
import { getOrCreateMatchChat } from '../../src/services/chatService';
import { useAuth } from '../../src/context/AuthContext';
import SportsSelector from '../../src/components/SportsSelector';
import PredictionModal from '../../src/components/PredictionModal';
import { SkeletonMatchCard, SkeletonLoader } from '../../src/components/SkeletonLoader';
import { useTheme } from '../../src/context/ThemeContext';

const { width } = Dimensions.get('window');

// --- MATCH CARD COMPONENT ---
const MatchCard = React.memo(({ item, onCardPress, onJoinChat, onPredict, isLive, isLoadingChat, theme }) => {
  // Check if match is upcoming (can predict) or finished/live (cannot predict)
  const isUpcoming = ['NS', 'TBD', 'PST', 'CANC'].includes(item.status);
  const canPredict = isUpcoming && !isLive;
  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, []);

  const matchTimeDisplay = useMemo(() => {
    if (['NS', 'PST', 'TBD'].includes(item.status)) {
      return formatTime(item.kickOffTime, { hour: '2-digit', minute: '2-digit', hour12: true });
    }
    if (item.status === 'FT') return 'FT';
    const isLive = ['1H', '2H', 'HT', 'ET', 'P', 'LIVE', 'BT'].includes(item.status);
    return item.time ? (isLive ? formatElapsedTime(item.time, item.kickOffTime) : `${item.time}'`) : item.status;
  }, [item.status, item.kickOffTime, item.time]);

  return (
    <Animated.View style={{ opacity: fadeAnim }}>
      <TouchableOpacity 
        style={[
          styles.matchCard,
          isLive && styles.liveMatchCard,
          { backgroundColor: theme?.cardBackground, borderColor: (theme?.primary || '#000') + '20' }
        ]}
        onPress={() => onCardPress(item)}
        activeOpacity={0.9}
      >
        <View style={styles.cardHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {isLive && (
              <View style={[styles.liveBadge, { backgroundColor: theme?.error || '#FF3B30' }]}>
                <Text style={[styles.liveBadgeText, { color: theme?.cardBackground || '#fff' }]}>LIVE</Text>
              </View>
            )}
            <Text style={[styles.leagueName, { color: theme?.subtleText }]} numberOfLines={1}>
              {item.leagueName}
            </Text>
          </View>
          <Text style={[styles.matchTime, isLive && styles.liveTimeText, { color: isLive ? theme?.error : theme?.subtleText }]}>
            {matchTimeDisplay}
          </Text>
        </View>

        <View style={styles.cardBody}>
          <View style={styles.teamColumn}>
            <Image 
              source={{ uri: item.homeTeamLogo || 'https://via.placeholder.com/50' }} 
              style={styles.teamLogo}
              resizeMode="contain"
            />
            <Text style={[styles.teamName, { color: theme?.text }]} numberOfLines={2}>{item.homeTeam}</Text>
          </View>

          <View style={styles.scoreColumn}>
            {item.homeScore !== null && item.awayScore !== null ? (
              <View style={styles.scoreRow}>
                <Text style={[styles.scoreText, { color: theme?.text }]}>{item.homeScore}</Text>
                <Text style={[styles.scoreDivider, { color: theme?.subtleText }]}>-</Text>
                <Text style={[styles.scoreText, { color: theme?.text }]}>{item.awayScore}</Text>
              </View>
            ) : (
              <Text style={[styles.vsText, { color: theme?.subtleText }]}>VS</Text>
            )}
          </View>

          <View style={styles.teamColumn}>
            <Image 
              source={{ uri: item.awayTeamLogo || 'https://via.placeholder.com/50' }} 
              style={styles.teamLogo}
              resizeMode="contain"
            />
            <Text style={styles.teamName} numberOfLines={2}>{item.awayTeam}</Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          <TouchableOpacity 
            style={[styles.chatButton, { backgroundColor: theme?.primary }] } 
            onPress={() => onJoinChat(item)}
            disabled={isLoadingChat}
          >
            {isLoadingChat ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={[styles.chatButtonText, { color: '#fff' }]}>Join Chat</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.predictButton, !canPredict && styles.predictButtonDisabled, { backgroundColor: canPredict ? (theme?.secondary || '#ccc') : undefined }]} 
            onPress={() => onPredict(item)}
            disabled={!canPredict}
          >
            <Text style={[styles.predictButtonText, !canPredict && styles.predictButtonTextDisabled, { color: theme?.text }]}>
              {canPredict ? 'Predict' : isLive ? 'Live' : 'Finished'}
            </Text>
          </TouchableOpacity>
        </View>

      </TouchableOpacity>
    </Animated.View>
  );
});

MatchCard.displayName = 'MatchCard';

// --- MAIN SCREEN ---
export default function MatchesScreen() {
  const router = useRouter();
  const { user, isGuest } = useAuth();
  const { theme } = useTheme(); 
  
  // Debugging theme values
  console.log('Theme object:', theme);

  const dynamicStyles = useMemo(() => StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
    },
    leagueHeader: {
      backgroundColor: theme.cardBackground,
      borderColor: theme.primary + '40',
      ...Platform.select({
        web: {
          boxShadow: `0px 2px 12px ${theme.primary}20`,
        },
        default: {
          shadowColor: theme.primary,
        },
      }),
    },
    leagueTitle: {
      color: theme.text,
    },
    matchCard: {
      backgroundColor: theme.cardBackground,
      borderColor: theme.primary + '20',
    },
    teamName: {
      color: theme.text,
    },
    chatButton: {
      backgroundColor: theme.primary,
    },
    chatButtonText: {
      color: theme.text,
    },
    predictButton: {
      backgroundColor: theme.secondary,
    },
    predictButtonText: {
      color: theme.text,
    },
  }), [theme]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [matchesByLeague, setMatchesByLeague] = useState({});
  const [selectedSport, setSelectedSport] = useState('football');
  const [expandedLeagues, setExpandedLeagues] = useState(new Set());
  const [expandedMatches, setExpandedMatches] = useState(new Set()); // Track which leagues show all matches
  const [loadingChatId, setLoadingChatId] = useState(null);
  const [predictionModalVisible, setPredictionModalVisible] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const isLoadingRef = useRef(false);
  
  const INITIAL_MATCHES_PER_SECTION = 2; // Show 2-3 matches per section initially to save API calls

  const mapMatchData = useCallback((m, league) => {
    const fixtureDate = m.fixture?.date || m.date;
    const parsedDate = safeParseDate(fixtureDate) || new Date();
    
    return {
      id: (m.fixture?.id || m.id)?.toString() || Math.random().toString(),
      homeTeam: m.teams?.home?.name || 'TBD',
      awayTeam: m.teams?.away?.name || 'TBD',
      homeScore: m.goals?.home ?? null,
      awayScore: m.goals?.away ?? null,
      homeTeamLogo: m.teams?.home?.logo,
      awayTeamLogo: m.teams?.away?.logo,
      leagueName: m.league?.name || league.name,
      leagueId: (m.league?.id || league.id)?.toString(),
      status: m.fixture?.status?.short || m.status?.short || 'NS',
      kickOffTime: parsedDate,
      time: m.fixture?.status?.elapsed ?? m.status?.elapsed ?? null,
      venue: m.fixture?.venue?.name || 'TBD',
    };
  }, []);

  // Load Data Logic - Fast loading like Predict.js using date range queries
  const loadData = useCallback(async () => {
    // Prevent multiple simultaneous loads using ref
    if (isLoadingRef.current) {
      console.log('Load already in progress, skipping...');
      return;
    }

    try {
      isLoadingRef.current = true;
      setLoading(true);
      setMatchesByLeague({}); // Clear previous data
      
      const today = new Date();
      const endDate = new Date(today);
      endDate.setDate(today.getDate() + 14); // Next 14 days
      
      const formattedStartDate = today.toISOString().split('T')[0];
      const formattedEndDate = endDate.toISOString().split('T')[0];
      
      // Fetch all matches for date range at once (much faster like Predict.js)
      let allMatches = [];
      
      // 1. Fetch live matches
      let liveMatches = [];
      try {
        const liveData = await fetchFixtures({ live: 'all' }, selectedSport);
        if (Array.isArray(liveData)) {
          liveMatches = liveData.map(m => {
            const league = {
              id: m.league?.id || m.leagueId,
              name: m.league?.name || m.leagueName || 'Unknown',
              logo: m.league?.logo,
              country: m.league?.country,
            };
            return mapMatchData(m, league);
          });
        }
      } catch (error) {
        console.warn('Failed to fetch live matches:', error);
      }
      
      // 2. Fetch upcoming matches using date range (like Predict.js) - much faster!
      let upcomingMatches = [];
      try {
        // fetchFixturesByDateRange already returns mapped matches with proper structure
        upcomingMatches = await fetchFixturesByDateRange(formattedStartDate, formattedEndDate, selectedSport);
        console.log(`✅ Fetched ${upcomingMatches.length} upcoming matches from date range`);
      } catch (error) {
        console.warn('fetchFixturesByDateRange failed, trying fallback:', error);
        // Fallback: Use sportsApiService with proper parameters and season
        try {
          const currentSeason = getCurrentSeasonForSport(selectedSport);
          const fallbackData = await fetchFixtures({
            from: formattedStartDate,
            to: formattedEndDate,
            season: currentSeason,
          }, selectedSport);
          
          if (Array.isArray(fallbackData)) {
            upcomingMatches = fallbackData.map(m => {
              const league = {
                id: m.league?.id || m.leagueId,
                name: m.league?.name || m.leagueName || 'Unknown',
                logo: m.league?.logo,
                country: m.league?.country,
              };
              return mapMatchData(m, league);
            });
          }
        } catch (fallbackError) {
          console.error('Fallback also failed:', fallbackError);
        }
      }
      
      // Remove duplicates between live and upcoming
      const liveIds = new Set(liveMatches.map(m => m.id));
      const uniqueUpcoming = upcomingMatches.filter(m => !liveIds.has(m.id));
      allMatches = [...liveMatches, ...uniqueUpcoming];
      
      // 3. Get leagues to group matches properly
      const leaguesData = await fetchLeagues(selectedSport);
      const leaguesMap = {};
      (leaguesData || []).forEach(league => {
        leaguesMap[league.id] = league;
      });
      
      // 4. Group matches by league
      const matchesMap = {};
      allMatches.forEach(match => {
        const leagueId = match.leagueId;
        if (!leagueId) return;
        
        // Get league info from map or create basic one
        const league = leaguesMap[leagueId] || {
          id: leagueId,
          name: match.leagueName || 'Unknown',
          logo: null,
          country: null,
        };
        
        if (!matchesMap[leagueId]) {
          matchesMap[leagueId] = {
            league,
            matches: []
          };
        }
        
        matchesMap[leagueId].matches.push(match);
      });
      
      // Sort matches within each league by date
      Object.values(matchesMap).forEach(({ matches }) => {
        matches.sort((a, b) => {
          const dateA = a.kickOffTime?.getTime() || 0;
          const dateB = b.kickOffTime?.getTime() || 0;
          return dateA - dateB;
        });
      });
      
      // Show matches immediately
      setMatchesByLeague(matchesMap);
      setLoading(false);
      
    } catch (error) {
      console.error('Data Load Error:', error);
      setMatchesByLeague({});
    } finally {
      isLoadingRef.current = false;
      setLoading(false);
    }
  }, [mapMatchData, selectedSport]);

  useEffect(() => {
    // Only load if not already loading
    if (!isLoadingRef.current) {
      loadData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSport]); // Only depend on selectedSport, loadData is stable

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  // --- ACTIONS ---

  const handleMatchPress = (match) => {
    router.push({
      pathname: '/(tabs)/MatchDetailScreen',
      params: { 
        fixtureId: match.id,
        sport: selectedSport
      },
    });
  };

  const handleJoinChat = async (match) => {
    try {
      setLoadingChatId(match.id);
      
      // 1. Create or get the chat group in Firebase
      const chatId = await getOrCreateMatchChat(match.id, {
        matchName: `${match.homeTeam} vs ${match.awayTeam}`,
        homeTeam: match.homeTeam,
        awayTeam: match.awayTeam,
        homeTeamLogo: match.homeTeamLogo,
        awayTeamLogo: match.awayTeamLogo,
        leagueName: match.leagueName,
        leagueId: match.leagueId,
        status: match.status,
        kickOffTime: match.kickOffTime,
      });

      // 2. Navigate AND pass all visual details to the Chat Screen
      router.push({
        pathname: '/(tabs)/MatchChatScreen',
        params: {
          chatGroupId: chatId,
          fixtureId: match.id,
          // Pass visual data so header populates immediately
          homeTeam: match.homeTeam,
          awayTeam: match.awayTeam,
          homeTeamLogo: match.homeTeamLogo,
          awayTeamLogo: match.awayTeamLogo,
          homeScore: match.homeScore ?? '0', // Default to 0 if null
          awayScore: match.awayScore ?? '0',
          status: match.status,
          time: match.time,
        },
      });
    } catch (error) {
      console.error('Chat Error:', error);
      Alert.alert(
        'Unable to Open Chat',
        error.message || 'There was an error opening the chat. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setLoadingChatId(null);
    }
  };

  const handlePredict = (match) => {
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
  };
  
  const handlePredictionSubmitted = () => {
    // Refresh data if needed
    setPredictionModalVisible(false);
    setSelectedMatch(null);
  };

  const toggleLeague = (leagueId) => {
    // Enable layout animation for smooth expand/collapse
    if (Platform.OS !== 'web') {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    }
    setExpandedLeagues(prev => {
      const next = new Set(prev);
      if (next.has(leagueId)) next.delete(leagueId);
      else next.add(leagueId);
      return next;
    });
  };

  const toggleViewAllMatches = (leagueId) => {
    // Enable layout animation for smooth expand/collapse
    if (Platform.OS !== 'web') {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    }
    setExpandedMatches(prev => {
      const next = new Set(prev);
      if (next.has(leagueId)) {
        next.delete(leagueId);
      } else {
        next.add(leagueId);
      }
      return next;
    });
  };

  // --- PREPARE SECTIONS ---
  const sections = useMemo(() => {
    return Object.values(matchesByLeague)
      .filter(({ matches }) => matches && matches.length > 0)
      .map(({ league, matches }) => {
        // Live: 1H, 2H, HT, ET, P, LIVE
        const live = matches.filter(m => ['1H', '2H', 'HT', 'ET', 'P', 'LIVE', 'BT'].includes(m.status));
        
        // Upcoming: NS (Not Started), TBD, PST (Postponed)
        // We specifically exclude 'FT' (Full Time) from upcoming
        const upcoming = matches.filter(m => ['NS', 'TBD', 'PST', 'CANC'].includes(m.status));
        
        const isExpanded = expandedMatches.has(league.id);
        
        let data = [];
        const totalMatches = live.length + upcoming.length;
        const hasMoreThanInitial = totalMatches > INITIAL_MATCHES_PER_SECTION;
        
        // Always show Live matches first if they exist
        if (live.length > 0) {
          data.push({ type: 'header', title: 'Live', leagueId: league.id });
          // Show max 2 live matches initially, all if expanded
          const maxLiveToShow = isExpanded ? live.length : Math.min(2, live.length);
          const liveToShow = live.slice(0, maxLiveToShow);
          data.push(...liveToShow.map(m => ({ ...m, type: 'match', isLive: true })));
        }
        
        if (upcoming.length > 0) {
          data.push({ type: 'header', title: 'Upcoming', leagueId: league.id });
          // If not expanded, show remaining slots (up to 3 total matches shown)
          const shownSoFar = Math.min(2, live.length);
          const remainingSlots = Math.max(0, 3 - shownSoFar);
          const upcomingToShow = isExpanded ? upcoming : upcoming.slice(0, remainingSlots);
          data.push(...upcomingToShow.map(m => ({ ...m, type: 'match', isLive: false })));
        }
        
        // Add "Load More" button if there are more matches than shown
        const shownLive = isExpanded ? live.length : Math.min(2, live.length);
        const shownUpcoming = isExpanded ? upcoming.length : Math.max(0, 3 - Math.min(2, live.length));
        const shownMatches = shownLive + Math.min(shownUpcoming, upcoming.length);
        const remaining = totalMatches - shownMatches;
        
        if (remaining > 0 && !isExpanded) {
          data.push({ 
            type: 'viewAll', 
            leagueId: league.id, 
            section: 'all',
            remaining 
          });
        } else if (isExpanded && remaining > 0) {
          // Show "Show Less" button when expanded and has matches
          data.push({ 
            type: 'viewAll', 
            leagueId: league.id, 
            section: 'all',
            remaining: 0 
          });
        }
        
        return { 
          league, 
          data, 
          liveCount: live.length, 
          upcomingCount: upcoming.length,
          totalMatches: live.length + upcoming.length,
          hasMoreMatches: (live.length + upcoming.length) > INITIAL_MATCHES_PER_SECTION * 2 // Rough estimate
        };
      })
      .filter(s => s.data.some(i => i.type === 'match'))
      .sort((a, b) => {
        // Sort by: Live matches first, then by total match count, then alphabetically
        if (a.liveCount > 0 && b.liveCount === 0) return -1;
        if (a.liveCount === 0 && b.liveCount > 0) return 1;
        const aTotal = a.liveCount + a.upcomingCount;
        const bTotal = b.liveCount + b.upcomingCount;
        if (aTotal !== bTotal) return bTotal - aTotal; // More matches first
        return a.league.name.localeCompare(b.league.name); // Alphabetically
      });
  }, [matchesByLeague, expandedMatches]);

  // Initial Expand Logic - only run once when sections are first loaded
  const hasInitializedRef = useRef(false);
  useEffect(() => {
    if (sections.length > 0 && expandedLeagues.size === 0 && !loading && !hasInitializedRef.current) {
      const initialLeagues = new Set(sections.slice(0, 3).map(s => s.league.id));
      setExpandedLeagues(initialLeagues);
      hasInitializedRef.current = true;
    }
    // Reset initialization flag when sport changes
    if (loading && hasInitializedRef.current) {
      hasInitializedRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sections.length, loading]);

  // --- RENDERING ---

  const renderSectionHeader = ({ section }) => {
    const isExpanded = expandedLeagues.has(section.league.id);
    const liveCount = section.liveCount || 0;
    const upcomingCount = section.upcomingCount || 0;
    const totalMatches = liveCount + upcomingCount;
    
    return (
      <View style={styles.leagueSectionContainer}>
        <TouchableOpacity 
          style={[styles.leagueHeader, dynamicStyles.leagueHeader, isExpanded && styles.leagueHeaderExpanded]} 
          onPress={() => toggleLeague(section.league.id)}
          activeOpacity={0.8}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
            {section.league.logo ? (
              <Image 
                source={{ uri: section.league.logo }} 
                style={styles.leagueIcon}
                resizeMode="contain"
              />
            ) : (
              <View style={[styles.leagueIcon, styles.leagueIconPlaceholder]}>
                <Ionicons name="trophy-outline" size={22} color={theme.subtleText} />
              </View>
            )}
            <View style={{ flex: 1, marginLeft: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                <Text style={[styles.leagueTitle, dynamicStyles.leagueTitle]} numberOfLines={1}>
                  {section.league.name}
                </Text>
                {section.league.country && (
                  <Text style={[styles.leagueCountry, { color: theme.subtleText }]} numberOfLines={1}>
                    {section.league.country}
                  </Text>
                )}
              </View>
              <View style={styles.leagueStats}>
                {totalMatches > 0 && (
                  <Text style={[styles.totalMatchesText, { color: theme.subtleText }] }>
                    {totalMatches} match{totalMatches !== 1 ? 'es' : ''}
                  </Text>
                )}
                {liveCount > 0 && (
                  <View style={[styles.statBadge, styles.liveStatBadge, { backgroundColor: theme.subtleBackground }] }>
                    <View style={[styles.liveDot, { backgroundColor: theme.error }]} />
                    <Text style={[styles.statText, { color: theme.error }]}>{liveCount} Live</Text>
                  </View>
                )}
                {upcomingCount > 0 && (
                  <View style={[styles.statBadge, styles.upcomingStatBadge, { backgroundColor: theme.subtleBackground }]}>
                    <Ionicons name="time-outline" size={12} color={theme.primary} style={{ marginRight: 4 }} />
                    <Text style={[styles.statText, { color: theme.primary }]}>{upcomingCount} Upcoming</Text>
                  </View>
                )}
                {totalMatches === 0 && (
                  <Text style={[styles.statText, { color: theme.subtleText }]}>No matches available</Text>
                )}
              </View>
            </View>
          </View>
          <View style={styles.chevronContainer}>
            <Ionicons 
              name={isExpanded ? "chevron-up" : "chevron-down"} 
              size={22} 
              color={theme.primary} 
            />
          </View>
        </TouchableOpacity>
      </View>
    );
  };

  const renderItem = ({ item, section }) => {
    if (!expandedLeagues.has(section.league.id)) return null;

    if (item.type === 'header') {
      const isLiveHeader = item.title === 'Live';
      const isUpcomingHeader = item.title === 'Upcoming';
      const sectionData = section.data || [];
      const headerIndex = sectionData.findIndex(i => i.type === 'header' && i.title === item.title);
      const matchCount = sectionData.slice(headerIndex + 1).filter(i => i.type === 'match').length;
      
      return (
        <View style={[
          styles.subHeader, 
          isLiveHeader && styles.subHeaderLive,
          isUpcomingHeader && styles.subHeaderUpcoming
        ]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
            {isLiveHeader && <View style={styles.liveDot} />}
            {isUpcomingHeader && <Ionicons name="time-outline" size={14} color="#007AFF" style={{ marginRight: 6 }} />}
            <Text style={[
              styles.subHeaderText, 
              isLiveHeader && styles.subHeaderTextLive,
              isUpcomingHeader && styles.subHeaderTextUpcoming
            ]}>
              {item.title}
            </Text>
            {matchCount > 0 && (
              <View style={[
                styles.subHeaderCountBadge, 
                isLiveHeader && styles.subHeaderCountBadgeLive,
                isUpcomingHeader && styles.subHeaderCountBadgeUpcoming
              ]}>
                <Text style={[
                  styles.subHeaderCountText, 
                  isLiveHeader && styles.subHeaderCountTextLive,
                  isUpcomingHeader && styles.subHeaderCountTextUpcoming
                ]}>
                  {matchCount}
                </Text>
              </View>
            )}
            <View style={styles.subHeaderDivider} />
          </View>
        </View>
      );
    }

    if (item.type === 'viewAll') {
      const isExpanded = expandedMatches.has(item.leagueId);
      return (
        <TouchableOpacity
          style={[styles.viewAllButton, { backgroundColor: theme.subtleBackground, borderColor: theme.border }]}
          onPress={() => toggleViewAllMatches(item.leagueId)}
          activeOpacity={0.7}
        >
          <Text style={[styles.viewAllButtonText, { color: theme.primary }] }>
            {isExpanded 
              ? 'Show Less' 
              : `Load More (${item.remaining} match${item.remaining > 1 ? 'es' : ''})`}
          </Text>
          <Ionicons 
            name={isExpanded ? "chevron-up" : "chevron-down"} 
            size={16} 
            color={theme.primary} 
          />
        </TouchableOpacity>
      );
    }

    // Determine if this is the last match in the section
    const sectionData = section.data.filter(i => i.type === 'match');
    const isLastMatch = sectionData[sectionData.length - 1]?.id === item.id;
    
    return (
      <View style={[styles.matchesGroup, isLastMatch && styles.lastMatchInGroup]}>
        <MatchCard 
          item={item} 
          isLive={item.isLive} 
          onCardPress={handleMatchPress} 
          onJoinChat={handleJoinChat} 
          onPredict={handlePredict}
          isLoadingChat={loadingChatId === item.id}
          theme={theme}
        />
      </View>
    );
  };

  // Render skeleton loaders while initial loading
  const renderSkeletonSection = () => {
    return (
      <View style={{ paddingHorizontal: 15 }}>
        {[1, 2, 3].map((leagueIndex) => (
          <View key={leagueIndex} style={{ marginBottom: 20 }}>
            {/* League Header Skeleton */}
            <View style={[styles.leagueHeader, { marginBottom: 12 }]}>
              <SkeletonLoader variant="circular" width={32} height={32} />
              <View style={{ flex: 1, marginLeft: 12 }}>
                <SkeletonLoader width="40%" height={18} style={{ marginBottom: 6 }} />
                <SkeletonLoader width="30%" height={14} />
              </View>
            </View>
            {/* Match Cards Skeleton */}
            {[1, 2, 3].map((matchIndex) => (
              <SkeletonMatchCard key={matchIndex} style={{ marginBottom: 12 }} />
            ))}
          </View>
        ))}
      </View>
    );
  };

  return (
    <>
      <View style={dynamicStyles.container}>
        <SportsSelector 
          selectedSport={selectedSport} 
          onSportChange={(sport) => {
            setSelectedSport(sport);
            setMatchesByLeague({}); // Clear previous data
            setExpandedLeagues(new Set()); // Reset expanded leagues
            hasInitializedRef.current = false; // Reset initialization flag
            isLoadingRef.current = false; // Reset loading ref
          }} 
        />
        
        <SectionList
          sections={sections}
          keyExtractor={(item, index) => {
            if (item?.id) return String(item.id);
            if (item?.type === 'header' && item?.title && item?.leagueId) {
              return `header-${item.leagueId}-${item.title}`;
            }
            return `item-${index}-${Date.now()}`;
          }}
          renderItem={renderItem}
          renderSectionHeader={renderSectionHeader}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          contentContainerStyle={{ paddingBottom: 40 }}
          stickySectionHeadersEnabled={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="calendar-outline" size={48} color="#ccc" />
              <Text style={styles.emptyText}>No matches found</Text>
              <Text style={styles.emptySubtext}>
                {loading ? 'Loading matches...' : 'Try selecting a different sport or check back later'}
              </Text>
            </View>
          }
        />
      </View>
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
}

// --- STYLES ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA', 
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  leagueSectionContainer: {
    marginTop: 12,
    marginBottom: 4,
  },
  leagueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingVertical: 16,
    paddingHorizontal: 16,
    marginHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E8E8ED',
    ...(Platform.OS === 'web' ? {
      boxShadow: '0px 2px 12px rgba(0, 0, 0, 0.06)',
    } : {
      shadowColor: '#000',
      shadowOpacity: 0.06,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
      elevation: 3,
    }),
  },
  leagueHeaderExpanded: {
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderBottomWidth: 0,
    marginBottom: 0,
    borderColor: Colors.light.primary + '40',
    backgroundColor: '#FAFBFC',
  },
  leagueIcon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#F8F8F8',
  },
  leagueIconPlaceholder: {
    backgroundColor: '#F0F0F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  leagueTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1D1D1F',
    flex: 1,
    marginRight: 8,
    letterSpacing: -0.3,
  },
  leagueCountry: {
    fontSize: 12,
    color: '#8E8E93',
    fontWeight: '600',
    maxWidth: 80,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  totalMatchesText: {
    fontSize: 13,
    color: '#666',
    fontWeight: '600',
    marginRight: 8,
  },

  // Sub Header (Live/Upcoming)
  subHeader: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 12,
    backgroundColor: '#fff',
    borderLeftWidth: 3,
    borderLeftColor: '#FF3B30',
    marginHorizontal: 12,
    marginTop: 2,
    marginBottom: 8,
    borderRadius: 8,
    ...(Platform.OS === 'web' ? {
      boxShadow: '0px 1px 4px rgba(0, 0, 0, 0.04)',
    } : {
      shadowColor: '#000',
      shadowOpacity: 0.04,
      shadowRadius: 3,
      shadowOffset: { width: 0, height: 1 },
      elevation: 2,
    }),
  },
  subHeaderText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1D1D1F',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginLeft: 4,
  },
  subHeaderDivider: {
    flex: 1,
    height: 1.5,
    backgroundColor: '#E8E8ED',
    marginLeft: 12,
    borderRadius: 1,
  },
  subHeaderLive: {
    borderLeftColor: '#FF3B30',
    backgroundColor: '#FFF5F5',
  },
  subHeaderUpcoming: {
    borderLeftColor: '#007AFF',
    backgroundColor: '#F0F7FF',
  },
  subHeaderTextLive: {
    color: '#FF3B30',
  },
  subHeaderTextUpcoming: {
    color: '#007AFF',
  },
  subHeaderCountBadge: {
    backgroundColor: '#F0F0F0',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    marginLeft: 8,
  },
  subHeaderCountBadgeLive: {
    backgroundColor: '#FFEBEC',
  },
  subHeaderCountBadgeUpcoming: {
    backgroundColor: '#E5F2FF',
  },
  subHeaderCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#666',
  },
  subHeaderCountTextLive: {
    color: '#FF3B30',
  },
  subHeaderCountTextUpcoming: {
    color: '#007AFF',
  },
  leagueStats: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    flexWrap: 'wrap',
    gap: 6,
  },
  statBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F0F0',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
    marginRight: 6,
  },
  liveStatBadge: {
    backgroundColor: '#FFF0F0',
    borderWidth: 1,
    borderColor: '#FFE5E5',
  },
  liveStatText: {
    color: '#FF3B30',
    fontSize: 12,
    fontWeight: '700',
  },
  upcomingStatBadge: {
    backgroundColor: '#F0F7FF',
    borderWidth: 1,
    borderColor: '#E5F2FF',
  },
  upcomingStatText: {
    color: '#007AFF',
    fontSize: 12,
    fontWeight: '700',
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#FF3B30',
    marginRight: 5,
  },
  chevronContainer: {
    marginLeft: 12,
    padding: 4,
  },
  statText: {
    fontSize: 11,
    color: '#666',
    fontWeight: '600',
  },

  // Match Wrapper - Container for matches when league is expanded
  matchesGroup: {
    marginHorizontal: 12,
    marginVertical: 4,
  },
  lastMatchInGroup: {
    paddingBottom: 0,
  },
  // Match Card Container
  matchCard: {
    backgroundColor: '#fff',
    marginHorizontal: 0,
    marginVertical: 6,
    borderRadius: 14,
    borderLeftWidth: 4,
    borderLeftColor: 'transparent',
    padding: 18,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    ...(Platform.OS === 'web' ? {
      boxShadow: '0px 2px 8px rgba(0, 0, 0, 0.06)',
    } : {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 6,
      elevation: 3,
    }),
  },
  liveMatchCard: {
    borderWidth: 1.5,
    borderColor: '#FFEBEC',
    borderLeftWidth: 4,
    borderLeftColor: '#FF3B30',
    backgroundColor: '#FFFBFB',
    ...(Platform.OS === 'web' ? {
      boxShadow: '0px 2px 8px rgba(255, 59, 48, 0.12)',
    } : {
      shadowColor: '#FF3B30',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.12,
      shadowRadius: 6,
      elevation: 4,
    }),
  },

  // Card Header (League + Time)
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  liveBadge: {
    backgroundColor: '#FF3B30',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 8,
  },
  liveBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
  },
  leagueName: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
    maxWidth: width * 0.5,
  },
  matchTime: {
    fontSize: 12,
    color: '#999',
    fontWeight: '500',
  },
  liveTimeText: {
    color: '#FF3B30',
    fontWeight: '700',
  },

  // Card Body (Teams)
  cardBody: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  teamColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  teamLogo: {
    width: 48,
    height: 48,
    marginBottom: 8,
  },
  teamName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    lineHeight: 18,
  },
  scoreColumn: {
    width: 80,
    alignItems: 'center',
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scoreText: {
    fontSize: 24,
    fontWeight: '800',
    color: '#333',
  },
  scoreDivider: {
    fontSize: 20,
    color: '#ccc',
    marginHorizontal: 6,
  },
  vsText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ddd',
  },

  // Card Footer (Buttons)
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  chatButton: {
    flex: 1,
    backgroundColor: '#007AFF', 
    paddingVertical: 12,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  predictButton: {
    flex: 1,
    backgroundColor: '#F2F2F7', 
    paddingVertical: 12,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  predictButtonDisabled: {
    backgroundColor: '#E5E5EA',
    opacity: 0.6,
  },
  predictButtonText: {
    color: '#333',
    fontSize: 14,
    fontWeight: '600',
  },
  predictButtonTextDisabled: {
    color: '#999',
  },

  // Empty State
  emptyContainer: {
    alignItems: 'center',
    padding: 40,
    marginTop: 40,
  },
  emptyText: {
    color: '#999',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 16,
  },
  emptySubtext: {
    color: '#bbb',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },

  // View All Button
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginVertical: 8,
    marginHorizontal: 12,
    backgroundColor: '#F8F9FA',
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#E8E8ED',
    borderStyle: 'dashed',
  },
  viewAllButtonText: {
    color: Colors.light.primary,
    fontSize: 14,
    fontWeight: '700',
    marginRight: 6,
    letterSpacing: -0.2,
  },
});