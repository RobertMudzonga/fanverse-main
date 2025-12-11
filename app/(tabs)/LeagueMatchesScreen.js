// app/(tabs)/LeagueMatchesScreen.js

import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, StyleSheet, Text, TouchableOpacity, View, Platform, Alert } from 'react-native';
import { fetchMatchesByLeague, fetchUpcomingMatchesByLeague } from '../../src/services/footballApi';
import { Colors } from '../../src/constants/Colors';
import { useAuth } from '../../src/context/AuthContext';
import PredictionModal from '../../src/components/PredictionModal';
import { formatTime } from '../../src/utils/dateUtils';

const LeagueMatchesScreen = () => {
  const params = useLocalSearchParams();
  const router = useRouter();
  const { leagueId, leagueName, leagueLogo, chatGroupId } = params;
  const { user, isGuest } = useAuth();

  const [matches, setMatches] = useState([]);
  const [upcomingMatches, setUpcomingMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('today'); // 'today' or 'upcoming'
  const [predictionModalVisible, setPredictionModalVisible] = useState(false);
  const [selectedMatch, setSelectedMatch] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      if (!leagueId) return;
      
      setLoading(true);
      try {
        const todayMatches = await fetchMatchesByLeague(leagueId);
        const upcoming = await fetchUpcomingMatchesByLeague(leagueId);
        
        setMatches(todayMatches);
        setUpcomingMatches(upcoming);
      } catch (error) {
        console.error('Failed to fetch league matches:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [leagueId]);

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
    setPredictionModalVisible(false);
    setSelectedMatch(null);
  };

  const renderMatchItem = ({ item }) => {
    const isLive = item.status && item.status !== 'NS' && item.status !== 'FT';
    const isUpcoming = ['NS', 'TBD', 'PST', 'CANC'].includes(item.status);
    const canPredict = isUpcoming && !isLive;
    const scoreDisplay = item.homeScore !== null && item.awayScore !== null 
      ? `${item.homeScore} - ${item.awayScore}` 
      : formatTime(item.kickOffTime, { hour: '2-digit', minute: '2-digit', hour12: true });

    return (
      <TouchableOpacity
        style={styles.matchCard}
        onPress={() => {
          router.push({
            pathname: 'MatchChatScreen',
            params: {
              chatGroupId: item.chatGroupId,
              matchName: `${item.homeTeam} vs ${item.awayTeam}`,
            },
          });
        }}
      >
        <View style={styles.matchHeader}>
          {isLive && <Text style={styles.liveBadge}>LIVE</Text>}
          {item.status === 'FT' && <Text style={styles.ftBadge}>FT</Text>}
          <Text style={styles.matchTime}>
            {item.status === 'NS' 
              ? formatTime(item.kickOffTime, { hour: '2-digit', minute: '2-digit', hour12: true })
              : item.time ? `${item.time}'` : item.status}
          </Text>
        </View>

        <View style={styles.matchDetails}>
          <View style={styles.team}>
            <Image source={{ uri: item.homeTeamLogo }} style={styles.teamLogo} />
            <Text style={styles.teamName} numberOfLines={2}>{item.homeTeam}</Text>
          </View>

          <View style={styles.scoreSection}>
            <Text style={styles.score}>{scoreDisplay}</Text>
            {item.venue && <Text style={styles.venue}>{item.venue}</Text>}
          </View>

          <View style={styles.team}>
            <Image source={{ uri: item.awayTeamLogo }} style={styles.teamLogo} />
            <Text style={styles.teamName} numberOfLines={2}>{item.awayTeam}</Text>
          </View>
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={styles.joinChatButton}
            onPress={() => {
              router.push({
                pathname: 'MatchChatScreen',
                params: {
                  chatGroupId: item.chatGroupId,
                  matchName: `${item.homeTeam} vs ${item.awayTeam}`,
                },
              });
            }}
          >
            <Ionicons name="chatbubbles-outline" size={16} color="#fff" />
            <Text style={styles.joinChatButtonText}>Join Chat</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.predictButton, !canPredict && styles.predictButtonDisabled]} 
            onPress={() => handlePredict(item)}
            disabled={!canPredict}
          >
            <Ionicons 
              name="stats-chart-outline" 
              size={16} 
              color={canPredict ? Colors.light.text : Colors.light.subtleText} 
            />
            <Text style={[styles.predictButtonText, !canPredict && styles.predictButtonTextDisabled]}>
              {canPredict ? 'Predict' : isLive ? 'Live' : 'Finished'}
            </Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.loadingText}>Loading matches...</Text>
      </View>
    );
  }

  const displayMatches = activeTab === 'today' ? matches : upcomingMatches;
  const emptyMessage = activeTab === 'today' 
    ? 'No matches scheduled for today.' 
    : 'No upcoming matches in the next 7 days.';

  return (
    <>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={Colors.light.text} />
          </TouchableOpacity>
          {leagueLogo && (
            <Image source={{ uri: leagueLogo }} style={styles.leagueLogo} />
          )}
          <Text style={styles.headerTitle} numberOfLines={1}>{leagueName || 'League Matches'}</Text>
        </View>

        {/* Tab Selector */}
        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'today' && styles.activeTab]}
            onPress={() => setActiveTab('today')}
          >
            <Text style={[styles.tabText, activeTab === 'today' && styles.activeTabText]}>Today</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'upcoming' && styles.activeTab]}
            onPress={() => setActiveTab('upcoming')}
          >
            <Text style={[styles.tabText, activeTab === 'upcoming' && styles.activeTabText]}>Upcoming</Text>
          </TouchableOpacity>
        </View>

        {/* Matches List */}
        <FlatList
          data={displayMatches}
          renderItem={renderMatchItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="football-outline" size={64} color={Colors.light.subtleText} />
            <Text style={styles.emptyText}>{emptyMessage}</Text>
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
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.light.background,
  },
  loadingText: {
    marginTop: 10,
    color: Colors.light.subtleText,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    backgroundColor: Colors.light.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  backButton: {
    marginRight: 10,
  },
  leagueLogo: {
    width: 32,
    height: 32,
    marginRight: 10,
    resizeMode: 'contain',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.light.text,
    flex: 1,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.light.cardBackground,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
    marginHorizontal: 5,
  },
  activeTab: {
    backgroundColor: Colors.light.primary,
  },
  tabText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.subtleText,
  },
  activeTabText: {
    color: '#fff',
  },
  listContent: {
    padding: 15,
  },
  matchCard: {
    backgroundColor: Colors.light.cardBackground,
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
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
  matchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  liveBadge: {
    backgroundColor: '#e74c3c',
    color: '#fff',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
    marginRight: 8,
    fontSize: 12,
    fontWeight: 'bold',
  },
  ftBadge: {
    backgroundColor: Colors.light.subtleText,
    color: '#fff',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 5,
    marginRight: 8,
    fontSize: 12,
    fontWeight: 'bold',
  },
  matchTime: {
    fontSize: 12,
    color: Colors.light.subtleText,
    fontWeight: '600',
  },
  matchDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  team: {
    alignItems: 'center',
    flex: 1,
  },
  teamLogo: {
    width: 50,
    height: 50,
    resizeMode: 'contain',
    marginBottom: 5,
  },
  teamName: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
    textAlign: 'center',
  },
  scoreSection: {
    alignItems: 'center',
    flex: 1,
    paddingHorizontal: 10,
  },
  score: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.light.text,
    marginBottom: 5,
  },
  venue: {
    fontSize: 10,
    color: Colors.light.subtleText,
    textAlign: 'center',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  joinChatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.primary,
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 20,
    flex: 1,
    marginRight: 10,
    justifyContent: 'center',
  },
  joinChatButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    marginLeft: 5,
  },
  predictButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eee',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 20,
    flex: 1,
    justifyContent: 'center',
  },
  predictButtonDisabled: {
    backgroundColor: '#E5E5EA',
    opacity: 0.6,
  },
  predictButtonText: {
    color: Colors.light.text,
    fontWeight: 'bold',
    marginLeft: 5,
  },
  predictButtonTextDisabled: {
    color: Colors.light.subtleText,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    marginTop: 20,
    fontSize: 16,
    color: Colors.light.subtleText,
    textAlign: 'center',
  },
});

export default LeagueMatchesScreen;

