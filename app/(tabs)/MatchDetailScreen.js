// MatchDetailScreen.jsx
import React, { useEffect, useState, useMemo } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Dimensions,
  TextInput,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors } from '../../src/constants/Colors';
import { useTheme } from '../../src/context/ThemeContext';
import favoritesStore from '../../src/config/favoritesStore';
import {
  getFixtureById,
  getFixtureEvents,
  getFixtureLineups,
  getFixtureStatistics,
  getPredictions,
  getInjuries,
} from '../../src/services/apiFootball';
import { formatDate, formatTime, formatElapsedTime } from '../../src/utils/dateUtils';

const { width } = Dimensions.get('window');

const PREDICTION_STORAGE_PREFIX = '@match_prediction:'; // AsyncStorage key prefix

const MatchDetailScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  const fixtureId = params.fixtureId;
  const sport = params.sport || 'football';

  const isFavorite = favoritesStore((state) => state.isFavorite);
  const addFavorite = favoritesStore((state) => state.addFavorite);
  const removeFavorite = favoritesStore((state) => state.removeFavorite);

  const [fixture, setFixture] = useState(null);
  const [events, setEvents] = useState([]);
  const [lineups, setLineups] = useState([]);
  const [statistics, setStatistics] = useState([]);
  const [predictions, setPredictions] = useState(null);
  const [injuries, setInjuries] = useState([]);

  // Prediction UI state
  const [predHome, setPredHome] = useState('0'); // strings for TextInput compatibility
  const [predAway, setPredAway] = useState('0');
  const [locked, setLocked] = useState(false); // lock when match starts
  const [pointsEarned, setPointsEarned] = useState(null); // 0 or 1 after match finish

  useEffect(() => {
    loadMatchData();
    
    // For live matches, refresh data every 10 seconds
    const isLive = ['1H', '2H', 'HT', 'ET', 'P', 'LIVE', 'BT'].includes(fixture?.status?.short || fixture?.status?.long || '');
    let intervalId;
    
    if (isLive) {
      intervalId = setInterval(() => {
        loadMatchData();
      }, 10000); // Refresh every 10 seconds for live matches
    }
    
    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fixtureId, sport, fixture?.status?.short]);

  useEffect(() => {
    // When fixture is loaded, restore prediction and compute lock/state
    if (fixture) {
      restorePrediction();
      updateLockState();
      // compute points if finished and we have a saved prediction
      computePointsIfFinished();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fixture]);

  // Poll fixture status periodically could be added - kept simple here (reload on mount)
  const loadMatchData = async () => {
    if (!fixtureId) return;
    setLoading(true);
    try {
      const fixtureData = await getFixtureById(fixtureId);
      setFixture(fixtureData);

      // fetch others in parallel (non-blocking)
      Promise.allSettled([
        getFixtureEvents(fixtureId)
          .then((d) => setEvents(Array.isArray(d) ? d : []))
          .catch((err) => {
            console.warn('Failed to load events:', err);
            setEvents([]);
          }),
        getFixtureLineups(fixtureId)
          .then((d) => setLineups(Array.isArray(d) ? d : []))
          .catch((err) => {
            console.warn('Failed to load lineups:', err);
            setLineups([]);
          }),
        getFixtureStatistics(fixtureId)
          .then((d) => {
            // Handle both array and object responses
            if (Array.isArray(d)) {
              setStatistics(d);
            } else if (d && typeof d === 'object') {
              // If it's an object with response property
              const statsArray = d.response || d.data || [];
              setStatistics(Array.isArray(statsArray) ? statsArray : []);
            } else {
              setStatistics([]);
            }
          })
          .catch((err) => {
            console.warn('Failed to load statistics:', err);
            setStatistics([]);
          }),
        getPredictions(fixtureId)
          .then((p) => setPredictions(Array.isArray(p) ? p[0] : p))
          .catch((err) => {
            console.warn('Failed to load predictions:', err);
            setPredictions(null);
          }),
        getInjuries(fixtureId)
          .then((d) => setInjuries(Array.isArray(d) ? d : []))
          .catch((err) => {
            console.warn('Failed to load injuries:', err);
            setInjuries([]);
          }),
      ]);
    } catch (error) {
      console.error('Failed to load match data:', error);
      Alert.alert('Error', 'Failed to load match details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const restorePrediction = async () => {
    try {
      const key = `${PREDICTION_STORAGE_PREFIX}${fixtureKey()}`;
      const raw = await AsyncStorage.getItem(key);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        setPredHome(String(parsed.home ?? '0'));
        setPredAway(String(parsed.away ?? '0'));
        setPointsEarned(typeof parsed.points === 'number' ? parsed.points : null);
      }
    } catch (e) {
      console.warn('Failed to restore prediction', e);
    }
  };

  const savePrediction = async (home, away, points = null) => {
    try {
      const key = `${PREDICTION_STORAGE_PREFIX}${fixtureKey()}`;
      const payload = { home: Number(home), away: Number(away), points };
      await AsyncStorage.setItem(key, JSON.stringify(payload));
    } catch (e) {
      console.warn('Failed to save prediction', e);
    }
  };

  const fixtureKey = () => {
    // derive a stable id for fixture
    return fixture?.fixture?.id ?? fixture?.id ?? fixtureId;
  };

  const updateLockState = () => {
    // lock if fixture status indicates started or date/time passed
    const statusShort = fixture?.status?.short || fixture?.status?.long || '';
    const startedShorts = ['LIVE', '1H', '2H', 'HT', 'ET', 'P', 'AET', 'BT']; // include many variations
    if (startedShorts.includes(String(statusShort).toUpperCase())) {
      setLocked(true);
      return;
    }

    // fallback: if current datetime >= kickoff datetime -> lock
    const kickoffStr = fixture?.fixture?.date || fixture?.date;
    if (kickoffStr) {
      try {
        const kickoff = new Date(kickoffStr).getTime();
        const now = Date.now();
        if (now >= kickoff) {
          setLocked(true);
          return;
        }
      } catch (e) {
        // ignore parse errors
      }
    }
    setLocked(false);
  };

  const computePointsIfFinished = async () => {
    // Only compute points if match is actually finished
    const statusShort = fixture?.status?.short || '';
    const finishedShorts = ['FT', 'AET', 'PEN'];
    if (!finishedShorts.includes(String(statusShort).toUpperCase())) {
      // Match not finished - clear points earned if set incorrectly
      setPointsEarned(null);
      return;
    }

    // Match is finished - compute points
    try {
      const key = `${PREDICTION_STORAGE_PREFIX}${fixtureKey()}`;
      const raw = await AsyncStorage.getItem(key);
      if (!raw) {
        setPointsEarned(null);
        return;
      }
      const parsed = JSON.parse(raw);
      const predictedHome = Number(parsed.home ?? NaN);
      const predictedAway = Number(parsed.away ?? NaN);

      // actual score from fixture object
      const actualHome = Number(fixture?.goals?.home ?? NaN);
      const actualAway = Number(fixture?.goals?.away ?? NaN);

      // Only compute if we have valid scores for both prediction and actual
      if (Number.isFinite(predictedHome) && Number.isFinite(predictedAway) &&
          Number.isFinite(actualHome) && Number.isFinite(actualAway)) {
        const points = (predictedHome === actualHome && predictedAway === actualAway) ? 1 : 0;
        setPointsEarned(points);
        // persist points to storage
        await savePrediction(predictedHome, predictedAway, points);
      } else {
        // Invalid scores - clear points
        setPointsEarned(null);
      }
    } catch (e) {
      console.warn('Failed to compute points', e);
      setPointsEarned(null);
    }
  };

  const handleSubmitPrediction = async () => {
    if (locked) {
      Alert.alert('Prediction locked', 'Predictions are locked once the match starts.');
      return;
    }

    // sanitize inputs
    const h = parseInt(predHome, 10);
    const a = parseInt(predAway, 10);
    if (Number.isNaN(h) || Number.isNaN(a) || h < 0 || a < 0) {
      Alert.alert('Invalid prediction', 'Please enter valid non-negative integers for both scores.');
      return;
    }

    try {
      await savePrediction(h, a, null);
      Alert.alert('Prediction saved', `You predicted ${h} - ${a}. Good luck!`);
      setPredHome(String(h));
      setPredAway(String(a));
      // Recompute lock state in case match started between load and submit
      updateLockState();
    } catch (e) {
      console.warn('Failed to save prediction', e);
      Alert.alert('Error', 'Failed to save prediction. Try again.');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.loadingText}>Loading match details...</Text>
      </View>
    );
  }

  if (!fixture) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.header, { backgroundColor: theme.cardBackground }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Match Details</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Match not found</Text>
        </View>
      </View>
    );
  }

  const homeTeam = fixture.teams?.home;
  const awayTeam = fixture.teams?.away;
  const status = fixture.status || {};
  const isLive =
    status?.short === 'LIVE' || status?.short === 'HT' || status?.short === '1H' || status?.short === '2H' || status?.short === 'ET' || status?.short === 'P';
  const isFinished = status?.short === 'FT' || status?.short === 'AET' || status?.short === 'PEN';

  // Get elapsed time - try multiple possible paths
  let elapsedTime = fixture.status?.elapsed || fixture.status?.minute || 0;
  const kickoffTime = fixture.fixture?.date || fixture.date;
  
  // Check if match has a score (indicating it's ongoing or finished)
  const hasScore = (fixture.goals?.home !== null && fixture.goals?.home !== undefined) || 
                   (fixture.goals?.away !== null && fixture.goals?.away !== undefined);
  
  // If we have a score but no elapsed time, calculate it from kickoff time
  if (hasScore && elapsedTime === 0 && !isFinished) {
    if (kickoffTime) {
      const kickoffDate = new Date(kickoffTime);
      const now = new Date();
      const diffMinutes = Math.floor((now - kickoffDate) / 60000);
      if (diffMinutes > 0 && diffMinutes < 120) { // Between 0 and 120 minutes
        elapsedTime = diffMinutes;
      }
    }
  }
  
  // Format elapsed time with seconds for live matches
  const elapsedTimeDisplay = isLive && elapsedTime > 0 
    ? formatElapsedTime(elapsedTime, kickoffTime)
    : elapsedTime > 0 
      ? `${elapsedTime}'`
      : null;
  
  // If match has started (has score) but status says "Not Started", treat as Live
  const effectiveIsLive = isLive || (hasScore && !isFinished && elapsedTime > 0);

  const tabs = [
    { id: 'overview', label: 'Overview', icon: 'information-circle-outline' },
    { id: 'events', label: 'Events', icon: 'flash-outline' },
    { id: 'lineups', label: 'Lineups', icon: 'people-outline' },
    { id: 'stats', label: 'Statistics', icon: 'stats-chart-outline' },
  ];

  // Helper: small scorers summary
  const buildBriefScorers = (events = [], homeId, awayId) => {
    try {
      const goals = events.filter((e) => e.type === 'Goal' || (e.detail || '').toLowerCase().includes('goal'));
      const home = goals.filter((g) => g.team?.id === homeId).slice(0, 2).map((g) => `${shortenName(g.player?.name)} ${g.time?.elapsed || g.minute}'`);
      const away = goals.filter((g) => g.team?.id === awayId).slice(0, 2).map((g) => `${shortenName(g.player?.name)} ${g.time?.elapsed || g.minute}'`);
      const parts = [];
      if (home.length) parts.push(home.join(', '));
      if (away.length) parts.push('— ' + away.join(', '));
      return parts.join(' ');
    } catch (e) {
      return '';
    }
  };
  const shortenName = (name = '') => {
    if (!name) return '';
    const parts = name.split(' ');
    if (parts.length === 1) return name;
    return parts[0] + ' ' + parts[parts.length - 1].charAt(0) + '.';
  };

  const renderHeaderArea = () => {
    const matchDate = fixture.fixture?.date || fixture.date;
    return (
      <View style={[styles.matchHeader, { backgroundColor: theme.cardBackground }]}>
        <Text style={[styles.matchDate, { color: Colors.light.subtleText }]}>
          {formatDate(matchDate, { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })} • {formatTime(matchDate)}
        </Text>

        <View style={styles.teamsRow}>
          <View style={styles.teamColumn}>
            <Image source={{ uri: homeTeam?.logo }} style={styles.headerLogo} resizeMode="contain" />
            <Text style={[styles.headerTeamName, { color: theme.text }]} numberOfLines={1}>
              {homeTeam?.name}
            </Text>
          </View>

          <View style={styles.scoreColumn}>
            <Text style={[styles.scoreNumber, { color: theme.text }]}>
              {fixture.goals?.home ?? '-'} - {fixture.goals?.away ?? '-'}
            </Text>
            <Text style={[styles.matchStatus, { color: Colors.light.primary }]}>
              {isFinished ? 'Finished' : effectiveIsLive ? `Live - ${elapsedTimeDisplay || elapsedTime + "'"}` : status?.long || 'Scheduled'}
            </Text>

            <View style={styles.scorersRow}>
              <Text style={[styles.scorersText, { color: Colors.light.subtleText }]} numberOfLines={2}>
                {events && events.length > 0 ? buildBriefScorers(events, homeTeam?.id, awayTeam?.id) : fixture.league?.name || ''}
              </Text>
            </View>
          </View>

          <View style={styles.teamColumn}>
            <Image source={{ uri: awayTeam?.logo }} style={styles.headerLogo} resizeMode="contain" />
            <Text style={[styles.headerTeamName, { color: theme.text }]} numberOfLines={1}>
              {awayTeam?.name}
            </Text>
          </View>
        </View>

        {/* action icons */}
        <View style={styles.headerActions}>
          <TouchableOpacity
            hitSlop={8}
            onPress={async () => {
              const actualFixtureId = fixture.fixture?.id || fixture.id || fixtureId;
              const matchData = {
                id: actualFixtureId,
                homeTeam: homeTeam?.name,
                awayTeam: awayTeam?.name,
                leagueName: fixture.league?.name,
                kickOffTime: fixture.fixture?.date || fixture.date,
                sport,
              };
              if (isFavorite('matches', actualFixtureId)) {
                removeFavorite('matches', actualFixtureId);
              } else {
                addFavorite('matches', matchData);
              }
            }}
            style={styles.iconWrap}
          >
            <Ionicons
              name={isFavorite('matches', fixture.fixture?.id || fixture.id || fixtureId) ? 'heart' : 'heart-outline'}
              size={20}
              color={isFavorite('matches', fixture.fixture?.id || fixture.id || fixtureId) ? '#ff4444' : theme.text}
            />
          </TouchableOpacity>

          <TouchableOpacity
            hitSlop={8}
            style={styles.iconWrap}
            onPress={async () => {
              try {
                const actualFixtureId = fixture.fixture?.id || fixture.id || fixtureId;
                if (!actualFixtureId) return;
                const { getOrCreateMatchChat } = await import('../../src/services/chatService');
                const chatId = await getOrCreateMatchChat(actualFixtureId, {
                  matchName: `${homeTeam?.name} vs ${awayTeam?.name}`,
                  homeTeam: homeTeam?.name,
                  awayTeam: awayTeam?.name,
                  homeTeamLogo: homeTeam?.logo,
                  awayTeamLogo: awayTeam?.logo,
                  leagueName: fixture.league?.name,
                  leagueId: fixture.league?.id,
                  status: status?.short,
                  kickOffTime: fixture.fixture?.date || fixture.date,
                });
                router.push({
                  pathname: '/(tabs)/MatchChatScreen',
                  params: {
                    chatGroupId: chatId,
                    matchName: `${homeTeam?.name} vs ${awayTeam?.name}`,
                    fixtureId: actualFixtureId,
                  },
                });
              } catch (e) {
                console.error('Failed to open chat', e);
                Alert.alert('Error', 'Failed to open chat. Please try again.');
              }
            }}
          >
            <Ionicons name="chatbubble-ellipses-outline" size={20} color={theme.text} />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderTabs = () => (
    <View style={[styles.tabsWrapper, { backgroundColor: theme.cardBackground }]}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 10 }}>
        {tabs.map((t) => {
          const active = activeTab === t.id;
          return (
            <TouchableOpacity
              key={t.id}
              onPress={() => setActiveTab(t.id)}
              style={[styles.pill, active && styles.pillActive]}
              activeOpacity={0.85}
            >
              <Ionicons name={t.icon} size={16} color={active ? '#fff' : Colors.light.subtleText} />
              <Text style={[styles.pillText, active && styles.pillTextActive]}>{t.label}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );

  const renderOverview = () => (
    <View style={styles.overviewContainer}>
      {/* League chip */}
      <View style={[styles.leagueChip, { backgroundColor: Colors.light.cardBackground }]}>
        {fixture.league?.logo ? <Image source={{ uri: fixture.league.logo }} style={styles.leagueLogo} /> : null}
        <Text style={[styles.leagueText, { color: Colors.light.text }]} numberOfLines={1}>
          {fixture.league?.name} {fixture.league?.round ? `• ${fixture.league.round}` : ''}
        </Text>
      </View>

      {/* SCORELINE PREDICTION CARD - Option A (Classic Inputs) */}
      <View style={[styles.predictionCard, { backgroundColor: Colors.light.cardBackground }]}>
        <Text style={[styles.sectionTitle, { color: Colors.light.text }]}>Predict Full Scoreline</Text>

        <View style={styles.scorelineRow}>
          <View style={styles.scoreInputBlock}>
            <Text style={[styles.scoreLabel, { color: Colors.light.subtleText }]}>{homeTeam?.name}</Text>

            <View style={styles.inlineInputRow}>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => !locked && setPredHome((prev) => String(Math.max(0, parseInt(prev || '0', 10) - 1)))}
              >
                <Ionicons name="remove" size={18} color={locked ? Colors.light.inputBorder : Colors.light.text} />
              </TouchableOpacity>

              <TextInput
                value={predHome}
                onChangeText={(v) => {
                  // allow only digits
                  const sanitized = v.replace(/[^0-9]/g, '');
                  setPredHome(sanitized === '' ? '0' : sanitized);
                }}
                keyboardType={Platform.OS === 'ios' ? 'number-pad' : 'numeric'}
                editable={!locked}
                style={[styles.scoreInput, { color: Colors.light.text, borderColor: Colors.light.inputBorder }]}
              />

              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => !locked && setPredHome((prev) => String(Math.max(0, parseInt(prev || '0', 10) + 1)))}
              >
                <Ionicons name="add" size={18} color={locked ? Colors.light.inputBorder : Colors.light.text} />
              </TouchableOpacity>
            </View>
          </View>

          <Text style={[styles.vsStatic, { color: Colors.light.subtleText }]}> - </Text>

          <View style={styles.scoreInputBlock}>
            <Text style={[styles.scoreLabel, { color: Colors.light.subtleText }]}>{awayTeam?.name}</Text>

            <View style={styles.inlineInputRow}>
              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => !locked && setPredAway((prev) => String(Math.max(0, parseInt(prev || '0', 10) - 1)))}
              >
                <Ionicons name="remove" size={18} color={locked ? Colors.light.inputBorder : Colors.light.text} />
              </TouchableOpacity>

              <TextInput
                value={predAway}
                onChangeText={(v) => {
                  const sanitized = v.replace(/[^0-9]/g, '');
                  setPredAway(sanitized === '' ? '0' : sanitized);
                }}
                keyboardType={Platform.OS === 'ios' ? 'number-pad' : 'numeric'}
                editable={!locked}
                style={[styles.scoreInput, { color: Colors.light.text, borderColor: Colors.light.inputBorder }]}
              />

              <TouchableOpacity
                style={styles.stepBtn}
                onPress={() => !locked && setPredAway((prev) => String(Math.max(0, parseInt(prev || '0', 10) + 1)))}
              >
                <Ionicons name="add" size={18} color={locked ? Colors.light.inputBorder : Colors.light.text} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.predictionActions}>
          <TouchableOpacity
            onPress={handleSubmitPrediction}
            style={[styles.submitBtn, locked && styles.disabledBtn]}
            disabled={locked}
          >
            <Text style={[styles.submitBtnText, locked && styles.disabledBtnText]}>
              {locked ? 'Locked' : 'Submit Prediction'}
            </Text>
          </TouchableOpacity>

          {/* Show points earned if match finished */}
          {pointsEarned !== null && isFinished ? (
            <View style={styles.pointsBox}>
              <Text style={[styles.pointsText, { color: Colors.light.text }]}>Points: {pointsEarned}</Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Basic match info card */}
      <View style={[styles.infoCard, { backgroundColor: Colors.light.cardBackground }]}>
        <Text style={[styles.cardTitle, { color: Colors.light.text }]}>Match Info</Text>
        {fixture.league?.name ? <Text style={[styles.infoText, { color: Colors.light.subtleText }]}>League: {fixture.league.name}</Text> : null}
        {fixture.league?.round ? <Text style={[styles.infoText, { color: Colors.light.subtleText }]}>Round: {fixture.league.round}</Text> : null}
        {fixture.fixture?.venue?.name ? <Text style={[styles.infoText, { color: Colors.light.subtleText }]}>Venue: {fixture.fixture.venue.name}</Text> : null}
      </View>
    </View>
  );

  const renderEvents = () => {
    if (!events || events.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: Colors.light.subtleText }]}>No events available</Text>
        </View>
      );
    }
    return (
      <View style={styles.eventsContainer}>
        {events.map((event, idx) => {
          const isHome = event.team?.id === homeTeam?.id;
          return (
            <View key={idx} style={styles.eventItem}>
              <View style={styles.eventTime}>
                <Text style={[styles.eventTimeText, { color: Colors.light.subtleText }]}>{event.time?.elapsed || event.minute}'</Text>
              </View>

              <View style={styles.eventContent}>
                <View style={[styles.eventIcon, isHome ? styles.eventHome : styles.eventAway]}>
                  <Ionicons
                    name={
                      event.type === 'Goal' ? 'football' :
                        event.type === 'Card' ? 'alert-circle' :
                          event.type === 'subst' ? 'swap-horizontal' : 'flag'
                    }
                    size={16}
                    color="#fff"
                  />
                </View>

                <View style={styles.eventDetails}>
                  <Text style={[styles.eventPlayer, { color: Colors.light.text }]}>{event.player?.name}</Text>
                  <Text style={[styles.eventType, { color: Colors.light.subtleText }]}>{event.type} {event.detail || ''}</Text>
                </View>
              </View>
            </View>
          );
        })}
      </View>
    );
  };

  const renderLineups = () => {
    if (!lineups || lineups.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: Colors.light.subtleText }]}>Lineups not available</Text>
        </View>
      );
    }
    const homeLineup = lineups.find((l) => l.team?.id === homeTeam?.id) || lineups[0];
    const awayLineup = lineups.find((l) => l.team?.id === awayTeam?.id) || lineups[1];

    return (
      <View style={styles.lineupsContainer}>
        <View style={styles.lineupPair}>
          {homeLineup && (
            <View style={styles.lineupBlock}>
              <Text style={[styles.lineupTitle, { color: Colors.light.text }]}>{homeTeam?.name}</Text>
              <Text style={[styles.lineupFormation, { color: Colors.light.subtleText }]}>Formation: {homeLineup.formation || 'N/A'}</Text>
              <View style={[styles.lineupPlayers, { backgroundColor: Colors.light.cardBackground }]}>
                {homeLineup.startXI?.map((p, i) => (
                  <View key={i} style={[styles.playerItem, { borderBottomColor: Colors.light.inputBorder }]}>
                    <Text style={[styles.playerNumber, { color: Colors.light.primary }]}>{p.player?.number}</Text>
                    <Text style={[styles.playerName, { color: Colors.light.text }]}>{p.player?.name}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {awayLineup && (
            <View style={styles.lineupBlock}>
              <Text style={[styles.lineupTitle, { color: Colors.light.text }]}>{awayTeam?.name}</Text>
              <Text style={[styles.lineupFormation, { color: Colors.light.subtleText }]}>Formation: {awayLineup.formation || 'N/A'}</Text>
              <View style={[styles.lineupPlayers, { backgroundColor: Colors.light.cardBackground }]}>
                {awayLineup.startXI?.map((p, i) => (
                  <View key={i} style={[styles.playerItem, { borderBottomColor: Colors.light.inputBorder }]}>
                    <Text style={[styles.playerNumber, { color: Colors.light.primary }]}>{p.player?.number}</Text>
                    <Text style={[styles.playerName, { color: Colors.light.text }]}>{p.player?.name}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>
      </View>
    );
  };

  const renderStatistics = () => {
    if (!statistics || statistics.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: Colors.light.subtleText }]}>Statistics not available</Text>
        </View>
      );
    }

    const homeStats = statistics.find((s) => s.team?.id === homeTeam?.id) || statistics[0];
    const awayStats = statistics.find((s) => s.team?.id === awayTeam?.id) || statistics[1];

    if (!homeStats || !awayStats) {
      return (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: Colors.light.subtleText }]}>Statistics not available</Text>
        </View>
      );
    }

    return (
      <View style={styles.statisticsContainer}>
        {homeStats.statistics?.map((stat, idx) => {
          const awayStat = awayStats.statistics?.[idx];
          if (!awayStat) return null;
          const a = parseInt(stat.value) || 0;
          const b = parseInt(awayStat.value) || 0;
          const pct = a + b === 0 ? 50 : Math.round((a / (a + b)) * 100);
          return (
            <View key={idx} style={styles.statRow}>
              <View style={styles.statHome}>
                <Text style={[styles.statValue, { color: Colors.light.text }]}>{stat.value}</Text>
                <Text style={[styles.statLabel, { color: Colors.light.subtleText }]}>{stat.type}</Text>
              </View>

              <View style={styles.statBar}>
                <View style={[styles.statBarFill, { width: `${pct}%`, backgroundColor: Colors.light.primary }]} />
              </View>

              <View style={styles.statAway}>
                <Text style={[styles.statValue, { color: Colors.light.text }]}>{awayStat.value}</Text>
                <Text style={[styles.statLabel, { color: Colors.light.subtleText }]}>{awayStat.type}</Text>
              </View>
            </View>
          );
        })}
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {renderHeaderArea()}
      {renderTabs()}

      {/* Join Chat button below tabs (from earlier design) */}
      <TouchableOpacity
        style={[styles.joinChatButton, { backgroundColor: Colors.light.primary }]}
        onPress={async () => {
          try {
            const actualFixtureId = fixture.fixture?.id || fixture.id || fixtureId;
            if (!actualFixtureId) return;
            const { getOrCreateMatchChat } = await import('../../src/services/chatService');
            const chatId = await getOrCreateMatchChat(actualFixtureId, {
              matchName: `${homeTeam?.name} vs ${awayTeam?.name}`,
              homeTeam: homeTeam?.name,
              awayTeam: awayTeam?.name,
              homeTeamLogo: homeTeam?.logo,
              awayTeamLogo: awayTeam?.logo,
              leagueName: fixture.league?.name,
              leagueId: fixture.league?.id,
              status: status?.short,
              kickOffTime: fixture.fixture?.date || fixture.date,
            });
            router.push({
              pathname: '/(tabs)/MatchChatScreen',
              params: {
                chatGroupId: chatId,
                matchName: `${homeTeam?.name} vs ${awayTeam?.name}`,
                fixtureId: actualFixtureId,
              },
            });
          } catch (e) {
            console.error('Failed to open chat', e);
            Alert.alert('Error', 'Failed to open chat. Please try again.');
          }
        }}
      >
        <Text style={[styles.joinChatText, { color: '#fff' }]}>Join Chat</Text>
      </TouchableOpacity>

      <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 40 }}>
        {activeTab === 'overview' && renderOverview()}
        {activeTab === 'events' && renderEvents()}
        {activeTab === 'lineups' && renderLineups()}
        {activeTab === 'stats' && renderStatistics()}
      </ScrollView>
    </View>
  );
};

/* ---------- Styles ---------- */
const styles = StyleSheet.create({
  container: {
    flex: 1,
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

  // header
  matchHeader: {
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.inputBorder,
  },
  matchDate: {
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 8,
  },
  teamsRow: {
    flexDirection: 'row',
    width: '100%',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  teamColumn: {
    alignItems: 'center',
    flex: 1,
  },
  headerLogo: {
    width: 56,
    height: 56,
    marginBottom: 6,
  },
  headerTeamName: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  scoreColumn: {
    flex: 1,
    alignItems: 'center',
  },
  scoreNumber: {
    fontSize: 34,
    fontWeight: '800',
  },
  matchStatus: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: '700',
  },
  scorersRow: {
    marginTop: 8,
    paddingHorizontal: 6,
  },
  scorersText: {
    fontSize: 12,
    textAlign: 'center',
  },

  headerActions: {
    position: 'absolute',
    right: 10,
    top: 10,
    flexDirection: 'row',
  },
  iconWrap: {
    padding: 6,
    marginLeft: 8,
  },

  // tabs as pills
  tabsWrapper: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.inputBorder,
  },
  pill: {
    marginRight: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: Colors.light.background,
    flexDirection: 'row',
    alignItems: 'center',
  },
  pillActive: {
    backgroundColor: Colors.light.primary,
  },
  pillText: {
    marginLeft: 8,
    fontSize: 14,
    color: Colors.light.subtleText,
  },
  pillTextActive: {
    color: '#fff',
    fontWeight: '700',
  },

  // join chat button
  joinChatButton: {
    marginHorizontal: 16,
    marginTop: 12,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  joinChatText: {
    fontSize: 15,
    fontWeight: '700',
  },

  content: {
    flex: 1,
  },

  overviewContainer: {
    padding: 16,
  },

  // league chip
  leagueChip: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    marginBottom: 16,
  },
  leagueLogo: { width: 28, height: 28, marginRight: 10 },
  leagueText: {
    fontSize: 13,
    fontWeight: '600',
  },

  // prediction card
  predictionCard: {
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 8,
  },

  scorelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scoreInputBlock: {
    flex: 1,
    alignItems: 'center',
  },
  scoreLabel: {
    fontSize: 12,
    marginBottom: 8,
    textAlign: 'center',
  },
  inlineInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  scoreInput: {
    width: 48,
    height: 40,
    borderWidth: 1,
    borderRadius: 8,
    textAlign: 'center',
    fontSize: 18,
    marginHorizontal: 6,
    paddingVertical: 0,
  },
  vsStatic: {
    fontSize: 20,
    paddingHorizontal: 8,
  },

  predictionActions: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  submitBtn: {
    flex: 1,
    marginRight: 12,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: Colors.light.primary,
    alignItems: 'center',
  },
  disabledBtn: {
    backgroundColor: Colors.light.inputBorder,
  },
  submitBtnText: {
    color: '#fff',
    fontWeight: '700',
  },
  disabledBtnText: {
    color: Colors.light.subtleText,
  },

  pointsBox: {
    minWidth: 80,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.light.cardBackground,
    borderWidth: 1,
    borderColor: Colors.light.inputBorder,
  },
  pointsText: {
    fontSize: 14,
    fontWeight: '700',
  },

  infoCard: {
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 13,
    marginBottom: 4,
  },

  // events
  eventsContainer: {
    padding: 16,
  },
  eventItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  eventTime: {
    width: 44,
    alignItems: 'center',
  },
  eventTimeText: {
    fontSize: 12,
  },
  eventContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  eventIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    backgroundColor: Colors.light.primary,
  },
  eventHome: {
    backgroundColor: Colors.light.primary,
  },
  eventAway: {
    backgroundColor: Colors.light.subtleText,
  },
  eventDetails: {
    flex: 1,
  },
  eventPlayer: {
    fontSize: 14,
    fontWeight: '700',
  },
  eventType: {
    fontSize: 12,
    marginTop: 2,
  },

  // lineups
  lineupsContainer: {
    padding: 16,
  },
  lineupPair: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  lineupBlock: {
    flex: 1,
  },
  lineupTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
  },
  lineupFormation: {
    fontSize: 13,
    marginBottom: 10,
  },
  lineupPlayers: {
    borderRadius: 10,
    padding: 10,
  },
  playerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  playerNumber: {
    width: 36,
    fontSize: 14,
    fontWeight: '700',
  },
  playerName: {
    flex: 1,
    fontSize: 14,
  },

  // stats
  statisticsContainer: {
    padding: 16,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  statHome: {
    width: 80,
    alignItems: 'flex-end',
  },
  statAway: {
    width: 80,
    alignItems: 'flex-start',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 10,
    marginTop: 2,
  },
  statBar: {
    flex: 1,
    height: 18,
    backgroundColor: Colors.light.inputBorder,
    borderRadius: 10,
    marginHorizontal: 10,
    overflow: 'hidden',
  },
  statBarFill: {
    height: '100%',
    backgroundColor: Colors.light.primary,
  },

  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
  },

  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: Colors.light.subtleText,
  },

  placeholder: {
    width: 34,
  },
});

export default MatchDetailScreen;
