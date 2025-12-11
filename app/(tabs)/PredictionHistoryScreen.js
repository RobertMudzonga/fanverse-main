// app/(tabs)/PredictionHistoryScreen.js
// Screen to view user's prediction history with statistics

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/context/ThemeContext';
import { useAuth } from '../../src/context/AuthContext';
import { getUserPredictions, getUserPredictionStats } from '../../src/services/predictionService';
import { getUserPredictionStats as getEnhancedStats } from '../../src/services/predictionEnhancements';
import { Ionicons } from '@expo/vector-icons';

const PredictionHistoryScreen = () => {
  const router = useRouter();
  const { theme } = useTheme();
  const { user, isGuest } = useAuth();
  const [predictions, setPredictions] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all'); // 'all', 'correct', 'incorrect', 'pending'

  useEffect(() => {
    if (user && !isGuest) {
      loadData();
    } else {
      setLoading(false);
    }
  }, [user, isGuest, filter]);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load predictions
      const predictionsResult = await getUserPredictions(user.uid, 100);
      if (predictionsResult.success) {
        setPredictions(predictionsResult.predictions);
      }

      // Load enhanced stats
      const statsResult = await getEnhancedStats(user.uid);
      if (statsResult.success) {
        setStats(statsResult.stats);
      }
    } catch (error) {
      console.error('Error loading prediction history:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const filteredPredictions = useMemo(() => {
    if (filter === 'all') return predictions;
    if (filter === 'correct') return predictions.filter(p => p.isCorrect === true);
    if (filter === 'incorrect') return predictions.filter(p => p.isCorrect === false);
    if (filter === 'pending') return predictions.filter(p => p.isCorrect === null || p.isCorrect === undefined);
    return predictions;
  }, [predictions, filter]);

  const renderPredictionItem = ({ item }) => {
    const matchName = `${item.matchInfo?.homeTeam || 'Home'} vs ${item.matchInfo?.awayTeam || 'Away'}`;
    const predictionScore = `${item.homeScore} - ${item.awayScore}`;
    const actualScore = item.actualHomeScore !== null && item.actualAwayScore !== null
      ? `${item.actualHomeScore} - ${item.actualAwayScore}`
      : 'TBD';
    
    const statusColor = item.isCorrect === true ? '#4CAF50' :
                       item.isCorrect === false ? '#f44336' :
                       theme.subtleText;

    return (
      <View style={[styles.predictionCard, { backgroundColor: theme.cardBackground }]}>
        <View style={styles.predictionHeader}>
          <Text style={[styles.matchName, { color: theme.text }]} numberOfLines={1}>
            {matchName}
          </Text>
          {item.points !== null && item.points > 0 && (
            <View style={[styles.pointsBadge, { backgroundColor: statusColor }]}>
              <Text style={styles.pointsText}>+{item.points} pts</Text>
            </View>
          )}
        </View>
        
        <View style={styles.predictionDetails}>
          <View style={styles.scoreRow}>
            <Text style={[styles.label, { color: theme.subtleText }]}>Your Prediction:</Text>
            <Text style={[styles.score, { color: theme.text }]}>{predictionScore}</Text>
          </View>
          
          <View style={styles.scoreRow}>
            <Text style={[styles.label, { color: theme.subtleText }]}>Actual Score:</Text>
            <Text style={[styles.score, { color: actualScore === 'TBD' ? theme.subtleText : theme.text }]}>
              {actualScore}
            </Text>
          </View>
        </View>

        {item.matchInfo?.leagueName && (
          <Text style={[styles.leagueName, { color: theme.subtleText }]}>
            {item.matchInfo.leagueName}
          </Text>
        )}

        {item.isCorrect !== null && (
          <View style={[styles.statusBadge, { backgroundColor: statusColor + '20' }]}>
            <Ionicons 
              name={item.isCorrect ? 'checkmark-circle' : 'close-circle'} 
              size={16} 
              color={statusColor} 
            />
            <Text style={[styles.statusText, { color: statusColor }]}>
              {item.isCorrect ? 'Correct' : 'Incorrect'}
            </Text>
          </View>
        )}
      </View>
    );
  };

  if (isGuest || !user) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.emptyContainer}>
          <Ionicons name="stats-chart-outline" size={64} color={theme.subtleText} />
          <Text style={[styles.emptyText, { color: theme.text }]}>Sign in to view your predictions</Text>
        </View>
      </View>
    );
  }

  if (loading && predictions.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Stats Summary */}
      {stats && (
        <View style={[styles.statsContainer, { backgroundColor: theme.cardBackground }]}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: theme.primary }]}>{stats.total}</Text>
            <Text style={[styles.statLabel, { color: theme.subtleText }]}>Total</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: '#4CAF50' }]}>{stats.correct}</Text>
            <Text style={[styles.statLabel, { color: theme.subtleText }]}>Correct</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: theme.primary }]}>{stats.accuracy}%</Text>
            <Text style={[styles.statLabel, { color: theme.subtleText }]}>Accuracy</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: theme.primary }]}>{stats.totalPoints}</Text>
            <Text style={[styles.statLabel, { color: theme.subtleText }]}>Points</Text>
          </View>
        </View>
      )}

      {/* Filter Buttons */}
      <View style={styles.filterContainer}>
        {['all', 'correct', 'incorrect', 'pending'].map((filterType) => (
          <TouchableOpacity
            key={filterType}
            style={[
              styles.filterButton,
              {
                backgroundColor: filter === filterType ? theme.primary : theme.cardBackground,
                borderColor: theme.inputBorder,
              },
            ]}
            onPress={() => setFilter(filterType)}
          >
            <Text
              style={[
                styles.filterText,
                { color: filter === filterType ? '#fff' : theme.text },
              ]}
            >
              {filterType.charAt(0).toUpperCase() + filterType.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Predictions List */}
      <FlatList
        data={filteredPredictions}
        renderItem={renderPredictionItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="trophy-outline" size={64} color={theme.subtleText} />
            <Text style={[styles.emptyText, { color: theme.text }]}>No predictions yet</Text>
            <Text style={[styles.emptySubtext, { color: theme.subtleText }]}>
              Make your first prediction to see it here!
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
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 20,
    marginBottom: 10,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 15,
    paddingVertical: 10,
    gap: 8,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
  },
  listContent: {
    padding: 15,
  },
  predictionCard: {
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
  },
  predictionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  matchName: {
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
  },
  pointsBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  pointsText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  predictionDetails: {
    marginBottom: 8,
  },
  scoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  label: {
    fontSize: 14,
  },
  score: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  leagueName: {
    fontSize: 12,
    marginTop: 4,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 8,
    gap: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 20,
  },
  emptySubtext: {
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
});

export default PredictionHistoryScreen;

