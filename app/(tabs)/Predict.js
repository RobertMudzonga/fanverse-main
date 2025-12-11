// app/(tabs)/PredictScreen.js

import { useEffect, useState, useCallback, useMemo, memo } from 'react';
import { ActivityIndicator, FlatList, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View, Alert, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../src/context/ThemeContext';
import { fetchMatchesFromApi, fetchPredictions, fetchFixturesByDateRange } from '../../src/services/footballApi';
import { fetchFixtures, getCurrentSeasonForSport } from '../../src/services/sportsApiService';
import { useAuth } from '../../src/context/AuthContext';
import { getTopPredictors } from '../../src/services/predictionService';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../../src/config/_firebaseConfig';
import PredictionModal from '../../src/components/PredictionModal';
import { useRouter } from 'expo-router';
import { safeParseDate, formatTime } from '../../src/utils/dateUtils';
import SkeletonLoader, { SkeletonMatchCard } from '../../src/components/SkeletonLoader';
import { getCache, setCache } from '../../src/services/apiCache';

const getDayName = (date) => {
  const today = new Date();
  if (date.getDate() === today.getDate()) return 'TODAY';
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  if (date.getDate() === tomorrow.getDate()) return 'TOMORROW';
  return date.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
};

const getFormattedDate = (date) => {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}`;
};

const PredictScreen = () => {
  const { isGuest, user } = useAuth();
  const { theme } = useTheme();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [matches, setMatches] = useState({ live: [], upcoming: [] });
  
  // Initialize selectedDate with today's date properly
  const getTodayDateString = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  
  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [predictionModalVisible, setPredictionModalVisible] = useState(false);

  const dates = Array.from({ length: 5 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return d;
  });

  const [topPredictors, setTopPredictors] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      // Try to load from cache first for instant display
      const cacheKey = `predict_matches_${selectedDate}`;
      const cached = await getCache('predictions', { date: selectedDate }, 'UPCOMING_MATCHES');
      
      if (cached && !cached.stale) {
        setMatches(cached.data);
        setLoading(false);
        // Still fetch fresh data in background
      } else if (cached?.stale) {
        // Show stale data immediately
        setMatches(cached.data);
        setLoading(false);
      } else {
        setLoading(true);
      }
      
      try {
        // Fetch upcoming matches for selected date and next 7 days
        // Parse the selected date string properly
        const [year, month, day] = selectedDate.split('-').map(Number);
        const selectedDateObj = new Date(year, month - 1, day);
        selectedDateObj.setHours(0, 0, 0, 0);
        
        // Validate date
        if (isNaN(selectedDateObj.getTime())) {
          console.error('Invalid selected date:', selectedDate);
          setMatches({ live: [], upcoming: [] });
          setLoading(false);
          return;
        }
        
        // For predictions, we want matches on the selected date only
        // Fetch a small range to ensure we get matches, then filter to selected date
        const endDate = new Date(selectedDateObj);
        endDate.setDate(selectedDateObj.getDate() + 1); // Look 1 day ahead to ensure we get matches
        
        const formattedStartDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const formattedEndDate = `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, '0')}-${String(endDate.getDate()).padStart(2, '0')}`;
        
        console.log('🔍 Fetching upcoming matches for predictions from', formattedStartDate, 'to', formattedEndDate, 'for selected date:', formattedStartDate);
        
        // Fetch matches for the extended date range
        // Use the fixtures endpoint with date range filter per API-Football documentation
        // GET /fixtures?from={date}&to={date}&season={season}
        let upcomingData = [];
        try {
          // Try primary method: fetchFixturesByDateRange (includes season parameter)
          const rawData = await fetchFixturesByDateRange(formattedStartDate, formattedEndDate, 'football');
          console.log('✅ Fetched matches from fetchFixturesByDateRange:', rawData.length);
          
          // Map raw API data to our match structure with kickOffTime
          if (Array.isArray(rawData) && rawData.length > 0) {
            upcomingData = rawData.map(match => {
              const fixtureDate = match.fixture?.date || match.date;
              const parsedDate = safeParseDate(fixtureDate);
              if (!parsedDate) {
                console.warn('Invalid date for match:', match.id);
                return null;
              }
              
              // Normalize date to match selectedDate format
              const matchDateStr = `${parsedDate.getFullYear()}-${String(parsedDate.getMonth() + 1).padStart(2, '0')}-${String(parsedDate.getDate()).padStart(2, '0')}`;
              
              return {
                id: (match.fixture?.id || match.id)?.toString() || Math.random().toString(),
                homeTeam: match.teams?.home?.name || 'TBD',
                awayTeam: match.teams?.away?.name || 'TBD',
                homeScore: match.goals?.home ?? null,
                awayScore: match.goals?.away ?? null,
                homeTeamLogo: match.teams?.home?.logo,
                awayTeamLogo: match.teams?.away?.logo,
                leagueName: match.league?.name || 'Unknown',
                leagueId: (match.league?.id)?.toString(),
                status: match.fixture?.status?.short || match.status?.short || 'NS',
                kickOffTime: parsedDate,
                date: fixtureDate,
                dateStr: matchDateStr,
                time: match.fixture?.status?.elapsed ?? null,
              };
            }).filter(Boolean);
          }
          
          // If still no matches, try fetching from specific leagues using individual date queries
          // This approach is more reliable when date range queries return empty
          if (upcomingData.length === 0) {
            console.log('⚠️ No matches found with date range, trying individual league + date queries...');
            const { ALLOWED_LEAGUE_IDS } = require('../../src/constants/leagueFilter');
            const { fetchFixtures } = require('../../src/services/sportsApiService');
            const currentSeason = getCurrentSeasonForSport('football');
            
            // Try fetching from top leagues using individual date queries
            // Use top 20 most popular leagues
            const topLeagues = [
              39, 140, 135, 78, 61, 307, 2, 3, 848, 203, 179, 144, 88, 94, 197, 218, 207, 288, 401, 6
            ].filter(id => ALLOWED_LEAGUE_IDS.includes(id));
            const dateRange = [];
            const start = new Date(formattedStartDate);
            const end = new Date(formattedEndDate);
            for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
              dateRange.push(new Date(d).toISOString().split('T')[0]);
            }
            
            // Process leagues in batches to avoid rate limits
            const BATCH_SIZE = 5;
            for (let i = 0; i < topLeagues.length; i += BATCH_SIZE) {
              const batch = topLeagues.slice(i, i + BATCH_SIZE);
              
              const batchPromises = [];
              batch.forEach(leagueId => {
                dateRange.forEach(date => {
                  // Try with season first, then without
                  batchPromises.push(
                    fetchFixtures({ 
                      league: leagueId, 
                      date, 
                      season: currentSeason
                    }, 'football')
                      .then(fixtures => {
                        // Handle both array and object responses
                        const fixturesArray = Array.isArray(fixtures) ? fixtures : (fixtures?.response || fixtures?.data || []);
                        return fixturesArray;
                      })
                      .catch(error => {
                        // Try without season parameter
                        return fetchFixtures({ 
                          league: leagueId, 
                          date
                        }, 'football')
                          .then(fixtures => {
                            const fixturesArray = Array.isArray(fixtures) ? fixtures : (fixtures?.response || fixtures?.data || []);
                            return fixturesArray;
                          })
                          .catch(fallbackError => {
                            console.warn(`Failed to fetch matches for league ${leagueId} on ${date}`);
                            return [];
                          });
                      })
                  );
                });
              });
              
              const batchResults = await Promise.all(batchPromises);
              const batchMatches = batchResults.flat().map(match => {
                const fixtureDate = match.fixture?.date || match.date;
                const parsedDate = safeParseDate(fixtureDate);
                if (!parsedDate) return null;
                
                // Normalize date to match selectedDate format (YYYY-MM-DD) for filtering
                const matchDateStr = `${parsedDate.getFullYear()}-${String(parsedDate.getMonth() + 1).padStart(2, '0')}-${String(parsedDate.getDate()).padStart(2, '0')}`;
                
                return {
                  id: (match.fixture?.id || match.id)?.toString() || Math.random().toString(),
                  homeTeam: match.teams?.home?.name || 'TBD',
                  awayTeam: match.teams?.away?.name || 'TBD',
                  homeScore: match.goals?.home ?? null,
                  awayScore: match.goals?.away ?? null,
                  homeTeamLogo: match.teams?.home?.logo,
                  awayTeamLogo: match.teams?.away?.logo,
                  leagueName: match.league?.name || 'Unknown',
                  leagueId: (match.league?.id)?.toString(),
                  status: match.fixture?.status?.short || match.status?.short || 'NS',
                  kickOffTime: parsedDate,
                  date: fixtureDate,
                  dateStr: matchDateStr, // Add normalized date string for filtering
                  time: match.fixture?.status?.elapsed ?? null,
                };
              }).filter(Boolean);
              
              upcomingData.push(...batchMatches);
              
              // Small delay between batches
              if (i + BATCH_SIZE < topLeagues.length) {
                await new Promise(resolve => setTimeout(resolve, 200));
              }
            }
            
            console.log(`📊 Fetched ${upcomingData.length} matches from individual league+date queries`);
          }
        } catch (error) {
          console.warn('fetchFixturesByDateRange failed, trying alternative method:', error);
          // Fallback: Use sportsApiService with proper parameters
          try {
            const currentSeason = getCurrentSeasonForSport('football');
            const fallbackData = await fetchFixtures({
              from: formattedStartDate,
              to: formattedEndDate,
              season: currentSeason, // Add season parameter for date range queries
              // Don't filter by status here - get all and filter client-side
            }, 'football');
            console.log('Fetched matches from fetchFixtures (fallback):', fallbackData?.length || 0);
            
            // Map the data to match our structure
            if (Array.isArray(fallbackData)) {
              upcomingData = fallbackData.map(match => {
                const fixtureDate = match.fixture?.date || match.date;
                const parsedDate = safeParseDate(fixtureDate);
                if (!parsedDate) {
                  console.warn('Invalid date for match:', match.id);
                  return null;
                }
                
                // Normalize date to match selectedDate format
                const matchDateStr = `${parsedDate.getFullYear()}-${String(parsedDate.getMonth() + 1).padStart(2, '0')}-${String(parsedDate.getDate()).padStart(2, '0')}`;
                
                return {
                  id: (match.fixture?.id || match.id)?.toString() || Math.random().toString(),
                  homeTeam: match.teams?.home?.name || match.homeTeam?.name || 'TBD',
                  awayTeam: match.teams?.away?.name || match.awayTeam?.name || 'TBD',
                  homeScore: match.goals?.home ?? match.score?.home ?? null,
                  awayScore: match.goals?.away ?? match.score?.away ?? null,
                  homeTeamLogo: match.teams?.home?.logo || match.homeTeam?.logo,
                  awayTeamLogo: match.teams?.away?.logo || match.awayTeam?.logo,
                  leagueName: match.league?.name || match.leagueName || 'Unknown',
                  leagueId: (match.league?.id || match.leagueId)?.toString(),
                  status: match.fixture?.status?.short || match.status?.short || 'NS',
                  kickOffTime: parsedDate,
                  date: fixtureDate, // Keep original date string
                  dateStr: matchDateStr, // Add normalized date string for filtering
                  time: match.fixture?.status?.elapsed ?? match.status?.elapsed ?? null,
                };
              }).filter(Boolean); // Remove null entries
            }
          } catch (fallbackError) {
            console.error('Both fetch methods failed:', fallbackError);
            // Try one more fallback: use getFixtures from apiFootball
            try {
              const { getFixtures } = require('../../src/services/apiFootball');
              const apiFootballData = await getFixtures({
                from: formattedStartDate,
                to: formattedEndDate,
              });
              console.log('Fetched matches from getFixtures (apiFootball):', apiFootballData?.length || 0);
              
              if (Array.isArray(apiFootballData)) {
                upcomingData = apiFootballData.map(match => {
                  const fixtureDate = match.fixture?.date || match.date;
                  const parsedDate = safeParseDate(fixtureDate);
                  if (!parsedDate) return null;
                  
                  // Normalize date to match selectedDate format
                  const matchDateStr = `${parsedDate.getFullYear()}-${String(parsedDate.getMonth() + 1).padStart(2, '0')}-${String(parsedDate.getDate()).padStart(2, '0')}`;
                  
                  return {
                    id: (match.fixture?.id || match.id)?.toString() || Math.random().toString(),
                    homeTeam: match.teams?.home?.name || 'TBD',
                    awayTeam: match.teams?.away?.name || 'TBD',
                    homeScore: match.goals?.home ?? null,
                    awayScore: match.goals?.away ?? null,
                    homeTeamLogo: match.teams?.home?.logo,
                    awayTeamLogo: match.teams?.away?.logo,
                    leagueName: match.league?.name || 'Unknown',
                    leagueId: (match.league?.id)?.toString(),
                    status: match.fixture?.status?.short || 'NS',
                    kickOffTime: parsedDate,
                    date: fixtureDate,
                    dateStr: matchDateStr, // Add normalized date string for filtering
                    time: match.fixture?.status?.elapsed ?? null,
                  };
                }).filter(Boolean);
              }
            } catch (finalError) {
              console.error('All fetch methods failed:', finalError);
            }
          }
        }
        
        console.log('📊 Total fetched matches before filtering:', upcomingData.length);
        
        // Filter to only show matches for the selected date that can be predicted
        const selectedDateStr = formattedStartDate;
        const filteredUpcoming = upcomingData.filter(match => {
          // Use dateStr if available (from mapping), otherwise calculate
          let matchDateStr;
          if (match.dateStr) {
            matchDateStr = match.dateStr;
          } else {
            // Check if match has kickOffTime or date
            let matchDate;
            if (match.kickOffTime) {
              if (match.kickOffTime instanceof Date) {
                matchDate = match.kickOffTime;
              } else if (typeof match.kickOffTime === 'string') {
                matchDate = new Date(match.kickOffTime);
              } else {
                console.log('Invalid kickOffTime format:', match.kickOffTime);
                return false;
              }
            } else if (match.date) {
              matchDate = safeParseDate(match.date);
              if (!matchDate) return false;
            } else {
              console.log('Match missing both kickOffTime and date:', match.id);
              return false;
            }
            
            // Normalize dates to compare only the date part (ignore time)
            matchDate.setHours(0, 0, 0, 0);
            matchDateStr = matchDate.toISOString().split('T')[0];
          }
          
          // Check if match is on the selected date
          const matchesDate = matchDateStr === selectedDateStr;
          if (!matchesDate) return false;
          
          // Show matches that are not started or are upcoming
          // Include: NS (Not Started), TBD (To Be Defined), PST (Postponed), POST (Postponed), CANC (Cancelled)
          // Exclude: Live matches (1H, 2H, HT, ET, P, LIVE, BT), Finished (FT, AET, PEN)
          const status = (match.status || 'NS').toUpperCase();
          const isNotStarted = ['NS', 'TBD', 'PST', 'CANC', 'POST'].includes(status);
          const isLive = ['1H', '2H', 'HT', 'ET', 'P', 'LIVE', 'BT'].includes(status);
          const isFinished = ['FT', 'AET', 'PEN', 'AWD', 'WO'].includes(status);
          
          // Only include matches that are not started and not live and not finished
          const canPredict = isNotStarted && !isLive && !isFinished;
          
          if (!canPredict) {
            console.log(`❌ Match ${match.id} excluded - Status: ${status}`);
          }
          
          return canPredict;
        });
        
        console.log('✅ Filtered upcoming matches for prediction:', filteredUpcoming.length);
        
        // Log sample of matches for debugging
        if (filteredUpcoming.length > 0) {
          console.log('📋 Sample upcoming matches:', filteredUpcoming.slice(0, 3).map(m => ({
            id: m.id,
            match: `${m.homeTeam} vs ${m.awayTeam}`,
            status: m.status,
            date: m.kickOffTime?.toISOString().split('T')[0]
          })));
        } else {
          console.warn('⚠️ No upcoming matches found for prediction on', selectedDateStr);
          console.log('💡 Debug info:', {
            totalFetched: upcomingData.length,
            selectedDate: selectedDateStr,
            sampleStatuses: upcomingData.slice(0, 5).map(m => m.status)
          });
        }
        
        // Fetch live matches - but only show them if they're on the selected date
        let liveMatches = [];
        try {
          const liveData = await fetchFixtures({ live: 'all' }, 'football');
          if (Array.isArray(liveData)) {
            // Filter live matches to only show those on the selected date
            const today = new Date(selectedDateObj);
            today.setHours(0, 0, 0, 0);
            const tomorrow = new Date(today);
            tomorrow.setDate(today.getDate() + 1);
            
            liveMatches = liveData
              .map(match => {
                const fixtureDate = match.fixture?.date || match.date;
                const parsedDate = safeParseDate(fixtureDate);
                if (!parsedDate) return null;
                
                const matchDate = new Date(parsedDate);
                matchDate.setHours(0, 0, 0, 0);
                
                // Only include if match is on selected date
                const matchDateStr = `${matchDate.getFullYear()}-${String(matchDate.getMonth() + 1).padStart(2, '0')}-${String(matchDate.getDate()).padStart(2, '0')}`;
                const selectedDateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
                
                if (matchDateStr === selectedDateStr) {
                  return {
                    id: (match.fixture?.id || match.id)?.toString() || Math.random().toString(),
                    homeTeam: match.teams?.home?.name || match.homeTeam?.name || 'TBD',
                    awayTeam: match.teams?.away?.name || match.awayTeam?.name || 'TBD',
                    homeScore: match.goals?.home ?? match.score?.home ?? null,
                    awayScore: match.goals?.away ?? match.score?.away ?? null,
                    homeTeamLogo: match.teams?.home?.logo || match.homeTeam?.logo,
                    awayTeamLogo: match.teams?.away?.logo || match.awayTeam?.logo,
                    leagueName: match.league?.name || match.leagueName || 'Unknown',
                    leagueId: (match.league?.id || match.leagueId)?.toString(),
                    status: match.fixture?.status?.short || match.status?.short || 'NS',
                    kickOffTime: parsedDate,
                    dateStr: matchDateStr, // Add normalized date string
                    time: match.fixture?.status?.elapsed ?? match.status?.elapsed ?? null,
                  };
                }
                return null;
              })
              .filter(Boolean);
          }
        } catch (error) {
          console.warn('Failed to fetch live matches:', error);
        }
        
        const matchesData = {
          live: liveMatches,
          upcoming: filteredUpcoming,
        };
        
        setMatches(matchesData);
        
        // Cache the results
        await setCache('predictions', { date: selectedDate }, matchesData, 'UPCOMING_MATCHES');

        // Load top predictors - always fetch fresh data
        const predictorsResult = await getTopPredictors(10);
        if (predictorsResult.success && predictorsResult.predictors) {
          // Filter again on client side to ensure no negative values
          const validPredictors = predictorsResult.predictors.filter(p => 
            p.totalPoints >= 0 && 
            p.userId && 
            !p.name?.toLowerCase().includes('ai') &&
            !p.name?.toLowerCase().includes('artificial')
          );
          setTopPredictors(validPredictors);
        } else {
          setTopPredictors([]);
        }
      } catch (e) {
        console.error("Failed to fetch matches: ", e);
        // Try to use cached data on error
        const cached = await getCache('predictions', { date: selectedDate }, 'UPCOMING_MATCHES');
        if (cached) {
          setMatches(cached.data);
        } else {
          setMatches({ live: [], upcoming: [] });
        }
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [selectedDate]); // Fetch data whenever the selected date changes
  
  // Real-time leaderboard listener - always updates with latest data
  useEffect(() => {
    const leaderboardQuery = query(
      collection(db, 'leaderboard'),
      orderBy('totalPoints', 'desc'),
      limit(10)
    );
    
    const unsubscribe = onSnapshot(
      leaderboardQuery,
      (snapshot) => {
        const predictors = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          
          // Filter out invalid entries (negative points, AI, missing userId)
          const totalPoints = data.totalPoints || 0;
          const name = (data.name || '').trim();
          const userId = data.userId;
          
          if (totalPoints < 0 || !userId || 
              name.toLowerCase().includes('ai') ||
              name.toLowerCase().includes('artificial') ||
              name.toLowerCase() === 'system' ||
              name.toLowerCase() === 'bot') {
            return;
          }
          
          predictors.push({
            id: doc.id,
            userId: userId,
            name: name || 'Anonymous',
            avatar: data.avatar || 'https://cdn-icons-png.flaticon.com/512/149/149071.png',
            totalPoints: Math.max(0, totalPoints),
            correctPredictions: Math.max(0, data.correctPredictions || 0),
            totalPredictions: Math.max(0, data.totalPredictions || 0),
            rank: predictors.length + 1,
          });
        });
        
        // Sort by points descending and update ranks
        predictors.sort((a, b) => b.totalPoints - a.totalPoints);
        predictors.forEach((p, index) => {
          p.rank = index + 1;
        });
        
        setTopPredictors(predictors.slice(0, 10));
      },
      (error) => {
        console.error('Leaderboard listener error:', error);
        // Fallback to manual fetch on error
        getTopPredictors(10).then(result => {
          if (result.success && result.predictors) {
            const validPredictors = result.predictors.filter(p => 
              p.totalPoints >= 0 && 
              p.userId && 
              !p.name?.toLowerCase().includes('ai') &&
              !p.name?.toLowerCase().includes('artificial')
            );
            setTopPredictors(validPredictors);
          }
        });
      }
    );
    
    return () => {
      unsubscribe();
    };
  }, []); // Only set up once on mount

  const handlePredictPress = useCallback((match) => {
    if (isGuest || !user) {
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
  }, [isGuest, user, router]);

  const handlePredictionSubmitted = useCallback(() => {
    // Refresh top predictors after prediction - always fetch fresh data
    getTopPredictors(10).then(result => {
      if (result.success && result.predictors) {
        // Filter to ensure only valid predictors with non-negative points
        const validPredictors = result.predictors.filter(p => 
          p.totalPoints >= 0 && 
          p.userId && 
          !p.name?.toLowerCase().includes('ai') &&
          !p.name?.toLowerCase().includes('artificial')
        );
        setTopPredictors(validPredictors);
      } else {
        setTopPredictors([]);
      }
    });
  }, []);

  const renderMatchItem = useCallback(({ item }) => {
    const isLive = item.status !== 'NS' && item.status !== 'TBD';
    const showScore = isLive && (item.homeScore !== null && item.awayScore !== null);
    
    // Format kickoff time with date info
    let timeDisplay = 'TBD';
    
    // Try kickOffTime first, then fallback to date
    const dateToUse = item.kickOffTime || item.date;
    
    if (dateToUse) {
      try {
        let kickOffDate;
        if (dateToUse instanceof Date) {
          kickOffDate = dateToUse;
        } else if (typeof dateToUse === 'string') {
          kickOffDate = new Date(dateToUse);
        } else {
          kickOffDate = null;
        }
        
        if (kickOffDate && !isNaN(kickOffDate.getTime())) {
          // Format as "HH:MM AM/PM" with day context if not today
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          const matchDay = new Date(kickOffDate);
          matchDay.setHours(0, 0, 0, 0);
          
          const timeStr = formatTime(kickOffDate, { hour: '2-digit', minute: '2-digit', hour12: true });
          
          // Only show date if different from today
          if (matchDay.getTime() !== today.getTime()) {
            const dateStr = kickOffDate.toLocaleDateString('en-US', { 
              month: 'short', 
              day: 'numeric'
            });
            timeDisplay = `${timeStr} (${dateStr})`;
          } else {
            timeDisplay = timeStr;
          }
        }
      } catch (e) {
        console.warn('Error formatting kickoff time:', e, 'item:', item.id);
      }
    }
    
    const canPredict = !isLive && ['NS', 'TBD', 'PST', 'CANC'].includes(item.status);
    
    return (
      <View style={[styles.matchCard, { backgroundColor: theme.cardBackground }]}>
        <View style={styles.matchHeader}>
          <Text style={[styles.matchLeague, { color: theme.text }]}>{item.leagueName || 'Unknown League'}</Text>
          <Text style={[
            styles.matchStatus,
            { color: isLive ? theme.error : theme.subtleText },
            isLive && { fontWeight: 'bold' }
          ]}>
            {isLive 
              ? showScore 
                ? `LIVE ${item.time || ''}'` 
                : 'LIVE'
              : timeDisplay
            }
          </Text>
        </View>
        <View style={styles.matchTeams}>
          <View style={styles.teamInfo}>
            <Image 
              source={{ uri: item.homeTeamLogo }} 
              style={styles.teamLogo}
              resizeMode="contain"
            />
            <Text style={[styles.teamName, { color: theme.text }]} numberOfLines={1}>{item.homeTeam}</Text>
          </View>
          <View style={styles.scoreContainer}>
            {showScore ? (
              <>
                <Text style={[styles.scoreText, { color: theme.text }]}>{item.homeScore ?? '-'}</Text>
                <Text style={[styles.scoreSeparator, { color: theme.text }]}>:</Text>
                <Text style={[styles.scoreText, { color: theme.text }]}>{item.awayScore ?? '-'}</Text>
              </>
            ) : (
              <Text style={[styles.vsText, { color: theme.subtleText }]}>VS</Text>
            )}
          </View>
          <View style={styles.teamInfo}>
            <Image 
              source={{ uri: item.awayTeamLogo }} 
              style={styles.teamLogo}
              resizeMode="contain"
            />
            <Text style={[styles.teamName, { color: theme.text }]} numberOfLines={1}>{item.awayTeam}</Text>
          </View>
        </View>
        {canPredict && (
          <TouchableOpacity 
            style={[styles.predictButton, { backgroundColor: theme.primary }]}
            onPress={() => handlePredictPress(item)}
          >
            <Text style={styles.predictButtonText}>
              {isGuest ? 'Sign up to Predict' : 'Make Prediction'}
            </Text>
          </TouchableOpacity>
        )}
        {isLive && (
          <View style={[styles.liveMatchInfo, { backgroundColor: theme.error + '20' }]}>
            <Text style={[styles.liveMatchText, { color: theme.error }]}>Match in progress - predictions closed</Text>
          </View>
        )}
      </View>
    );
  }, [theme, handlePredictPress, isGuest]);

  const renderPredictorItem = useCallback(({ item, index }) => {
    const isTopThree = index < 3;
    const isCurrentUser = !isGuest && user && item.userId === user.uid;
    const rankColors = {
      0: { bg: '#FFD700', text: '#000' }, // Gold
      1: { bg: '#C0C0C0', text: '#000' }, // Silver
      2: { bg: '#CD7F32', text: '#fff' }, // Bronze
    };
    const rankColor = rankColors[index] || { bg: theme.primary, text: '#fff' };
    const rankIcon = index === 0 ? 'trophy' : index === 1 ? 'medal' : index === 2 ? 'medal-outline' : null;

    return (
      <View style={[
        styles.predictorItem, 
        { 
          backgroundColor: isCurrentUser ? theme.primary + '15' : theme.cardBackground,
          borderColor: isCurrentUser ? theme.primary : 'transparent',
        },
        isTopThree && styles.topThreeItem
      ]}>
        <View style={[
          styles.predictorRank, 
          { backgroundColor: rankColor.bg }
        ]}>
          {rankIcon ? (
            <Ionicons name={rankIcon} size={20} color={rankColor.text} />
          ) : (
            <Text style={[styles.predictorRankText, { color: rankColor.text }]}>#{index + 1}</Text>
          )}
        </View>
        <Image 
          source={{ uri: item.avatar }} 
          style={[
            styles.predictorAvatar,
            isCurrentUser && { borderColor: theme.primary }
          ]}
          resizeMode="cover"
        />
        <View style={styles.predictorDetails}>
          <View style={styles.nameRow}>
            <Text style={[styles.predictorName, { color: theme.text }]} numberOfLines={1}>
              {item.name}
            </Text>
            {isCurrentUser && (
              <View style={[styles.youBadge, { backgroundColor: theme.primary }]}>
                <Text style={styles.youBadgeText}>YOU</Text>
              </View>
            )}
          </View>
          <View style={styles.predictorStatsRow}>
            <View style={styles.statBadge}>
              <Ionicons name="checkmark-circle" size={12} color={theme.success || '#4CAF50'} />
              <Text style={[styles.predictorStats, { color: theme.subtleText }]}>
                {item.correctPredictions || 0}
              </Text>
            </View>
            <Text style={[styles.predictorStats, { color: theme.subtleText, marginHorizontal: 8 }]}>•</Text>
            <View style={styles.statBadge}>
              <Ionicons name="stats-chart" size={12} color={theme.primary} />
              <Text style={[styles.predictorStats, { color: theme.subtleText }]}>
                {item.totalPredictions || 0}
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.scoreContainer}>
          <Text style={[styles.predictorScore, { color: theme.primary }]}>{item.totalPoints || 0}</Text>
          <Text style={[styles.scoreLabel, { color: theme.subtleText }]}>pts</Text>
        </View>
      </View>
    );
  }, [theme, isGuest, user]);

  const keyExtractor = useCallback((item) => item.id, []);
  const predictorKeyExtractor = useCallback((item, index) => `${item.id || index}`, []);

  // Memoize grouped matches to prevent recalculation
  const { liveByLeague, upcomingByLeague, liveLeagues, upcomingLeagues } = useMemo(() => {
    const liveByLeague = matches.live.reduce((acc, match) => {
      (acc[match.leagueName] = acc[match.leagueName] || []).push(match);
      return acc;
    }, {});
    const upcomingByLeague = matches.upcoming.reduce((acc, match) => {
      (acc[match.leagueName] = acc[match.leagueName] || []).push(match);
      return acc;
    }, {});
    return {
      liveByLeague,
      upcomingByLeague,
      liveLeagues: Object.keys(liveByLeague),
      upcomingLeagues: Object.keys(upcomingByLeague),
    };
  }, [matches.live, matches.upcoming]);

  // Show skeleton loaders during initial load
  if (loading && matches.live.length === 0 && matches.upcoming.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={[styles.datePickerContainer, { backgroundColor: theme.cardBackground }]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {Array.from({ length: 5 }).map((_, i) => (
              <SkeletonLoader key={i} width={60} height={70} borderRadius={8} style={{ marginHorizontal: 8 }} />
            ))}
          </ScrollView>
        </View>
        <View style={{ padding: 15 }}>
          {Array.from({ length: 3 }).map((_, i) => (
            <SkeletonMatchCard key={i} style={{ marginBottom: 12 }} />
          ))}
        </View>
      </View>
    );
  }


  return (
    <>
    <ScrollView style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Date Picker Section */}
      <View style={[styles.datePickerContainer, { backgroundColor: theme.cardBackground }]}>
        <FlatList
          data={dates}
          renderItem={({ item }) => {
            const dateStr = `${item.getFullYear()}-${String(item.getMonth() + 1).padStart(2, '0')}-${String(item.getDate()).padStart(2, '0')}`;
            const isSelected = selectedDate === dateStr;
            return (
              <TouchableOpacity
                style={[
                  styles.dateButton,
                  { backgroundColor: isSelected ? theme.primary : theme.subtleBackground },
                  isSelected && { borderColor: theme.primary }
                ]}
                onPress={() => {
                  console.log('Date selected:', dateStr);
                  setSelectedDate(dateStr);
                }}
              >
                <Text style={[styles.dateDay, { color: isSelected ? '#fff' : theme.subtleText }]}>{getDayName(item)}</Text>
                <Text style={[styles.dateNumber, { color: isSelected ? '#fff' : theme.text }]}>{item.getDate()}</Text>
              </TouchableOpacity>
            );
          }}
          keyExtractor={(item) => item.toISOString()}
          horizontal
          showsHorizontalScrollIndicator={false}
        />
      </View>

      {/* Live Matches Section */}
      {liveLeagues.length > 0 && <Text style={[styles.sectionHeader, { color: theme.text }]}>Live Matches</Text>}
      {liveLeagues.map(league => (
        <View key={league}>
          <Text style={[styles.leagueHeader, { color: theme.text }]}>{league}</Text>
          <FlatList
            data={liveByLeague[league]}
            renderItem={renderMatchItem}
            keyExtractor={keyExtractor}
            scrollEnabled={false}
          />
        </View>
      ))}

      {/* Upcoming Matches Section - only show when there are upcoming matches */}
      {matches.upcoming && matches.upcoming.length > 0 && (
        <>
          <Text style={[styles.sectionHeader, { color: theme.text }]}>Upcoming Matches</Text>
          {upcomingLeagues.map(league => {
            const items = upcomingByLeague[league] || [];
            if (!items || items.length === 0) return null;
            return (
              <View key={league}>
                <Text style={[styles.leagueHeader, { color: theme.text }]}>{league}</Text>
                <FlatList
                  data={items}
                  renderItem={renderMatchItem}
                  keyExtractor={keyExtractor}
                  scrollEnabled={false}
                />
              </View>
            );
          })}
        </>
      )}

      {/* Leaderboard Section - Always visible, prominent */}
      <View style={[styles.leaderboardSection, { backgroundColor: theme.cardBackground }]}>
        <View style={styles.leaderboardHeader}>
          <View style={styles.leaderboardTitleContainer}>
            <Ionicons name="trophy" size={24} color={theme.primary} />
            <Text style={[styles.leaderboardTitle, { color: theme.text }]}>Leaderboard</Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/PredictionHistoryScreen')}
            style={styles.viewAllButton}
          >
            <Text style={[styles.viewAllText, { color: theme.primary }]}>View All</Text>
            <Ionicons name="chevron-forward" size={16} color={theme.primary} />
          </TouchableOpacity>
        </View>
        
        {loading && topPredictors.length === 0 ? (
          <View style={styles.leaderboardLoading}>
            <ActivityIndicator size="small" color={theme.primary} />
            <Text style={[styles.loadingText, { color: theme.subtleText }]}>Loading leaderboard...</Text>
          </View>
        ) : topPredictors.length > 0 ? (
          <View style={styles.leaderboardContent}>
            {topPredictors.slice(0, 10).map((item, index) => (
              <View key={item.id || item.userId || index}>
                {renderPredictorItem({ item, index })}
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.leaderboardEmpty}>
            <Ionicons name="trophy-outline" size={48} color={theme.subtleText} />
            <Text style={[styles.emptyText, { color: theme.text }]}>No predictions yet</Text>
            <Text style={[styles.emptySubtext, { color: theme.subtleText }]}>
              Be the first to make a prediction!
            </Text>
          </View>
        )}
      </View>

      {/* Empty State */}
      {!loading && matches.live.length === 0 && matches.upcoming.length === 0 && (
        <View style={styles.emptyContainer}>
          <Text style={[styles.emptyText, { color: theme.text }]}>No matches available for prediction</Text>
          <Text style={[styles.emptySubtext, { color: theme.subtleText }]}>Check back later for upcoming matches</Text>
        </View>
      )}
    </ScrollView>

    {/* Prediction Modal */}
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
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Date Picker
  datePickerContainer: {
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  dateButton: {
    alignItems: 'center',
    paddingHorizontal: 15,
    borderRadius: 8,
    paddingVertical: 8,
    marginHorizontal: 4,
    borderWidth: 2,
  },
  dateDay: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  dateNumber: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  // Sections
  sectionHeader: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 20,
    marginLeft: 15,
    marginBottom: 10,
  },
  predictorsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    marginHorizontal: 15,
    marginBottom: 10,
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '600',
  },
  leagueHeader: {
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 15,
    marginBottom: 5,
  },
  // Match Card
  matchCard: {
    borderRadius: 10,
    padding: 15,
    marginHorizontal: 15,
    marginBottom: 10,
  },
  matchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  matchLeague: {
    fontSize: 14,
  },
  matchStatus: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  matchTeams: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  teamInfo: {
    alignItems: 'center',
    flex: 1,
  },
  teamLogo: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  teamName: {
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 5,
    textAlign: 'center',
  },
  scoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 10,
  },
  scoreText: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  scoreSeparator: {
    fontSize: 24,
    marginHorizontal: 10,
  },
  predictButton: {
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  predictButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  // Leaderboard Section
  leaderboardSection: {
    marginTop: 30,
    marginHorizontal: 15,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    ...(Platform.OS === 'web' ? {
      boxShadow: '0px 4px 12px rgba(0, 0, 0, 0.1)',
    } : {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
      elevation: 4,
    }),
  },
  leaderboardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  leaderboardTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  leaderboardTitle: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  leaderboardContent: {
    gap: 8,
  },
  leaderboardLoading: {
    padding: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
  },
  leaderboardEmpty: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Top Predictors
  predictorItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  topThreeItem: {
    borderWidth: 2,
    borderColor: '#FFD700',
    backgroundColor: '#FFF9E6',
  },
  predictorAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  predictorDetails: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  predictorName: {
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
  },
  youBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  youBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#fff',
  },
  predictorStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  predictorStats: {
    fontSize: 12,
  },
  scoreContainer: {
    alignItems: 'flex-end',
  },
  predictorScore: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  scoreLabel: {
    fontSize: 10,
    marginTop: 2,
  },
  predictorRank: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  predictorRankText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  liveMatchInfo: {
    padding: 10,
    borderRadius: 8,
    marginTop: 10,
  },
  liveMatchText: {
    fontSize: 12,
    textAlign: 'center',
  },
  vsText: {
    fontSize: 16,
    fontWeight: '600',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
  },
});

export default PredictScreen;