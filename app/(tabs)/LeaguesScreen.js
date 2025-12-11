// app/(tabs)/LeaguesScreen.js
// Display all leagues with filters for European and International leagues

import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  RefreshControl,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/context/ThemeContext';
import { getLeagues } from '../../src/services/apiFootball';

// European countries list
const EUROPEAN_COUNTRIES = [
  'England', 'Spain', 'Italy', 'Germany', 'France', 'Portugal', 'Netherlands',
  'Belgium', 'Scotland', 'Turkey', 'Greece', 'Switzerland', 'Austria', 'Denmark',
  'Poland', 'Czech Republic', 'Russia', 'Ukraine', 'Sweden', 'Norway', 'Croatia',
  'Serbia', 'Romania', 'Bulgaria', 'Hungary', 'Finland', 'Slovakia', 'Slovenia',
  'Ireland', 'Iceland', 'Wales', 'Cyprus', 'Estonia', 'Latvia', 'Lithuania',
  'Luxembourg', 'Malta', 'Moldova', 'Montenegro', 'North Macedonia', 'Albania',
  'Bosnia and Herzegovina', 'Belarus', 'Georgia', 'Armenia', 'Azerbaijan',
];

const LeaguesScreen = () => {
  const router = useRouter();
  const { theme } = useTheme();
  const [leagues, setLeagues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState('all'); // 'all', 'european', 'international'
  const [selectedSport, setSelectedSport] = useState('football');

  const loadLeagues = async () => {
    try {
      setLoading(true);
      const leaguesData = await getLeagues();
      // Normalize to a consistent shape expected by this screen
      const normalized = (leaguesData || []).map((l) => {
        const id = l?.league?.id ?? l?.id ?? Math.random().toString(36).slice(2);
        return {
          id: String(id),
          name: l?.league?.name ?? l?.name ?? 'Unknown League',
          country: l?.country?.name ?? l?.country ?? 'Unknown',
          logo: l?.league?.logo ?? l?.logo ?? null,
          flag: l?.country?.flag ?? null,
          type: l?.league?.type ?? l?.type ?? '',
          season: l?.seasons?.[0]?.year ?? l?.season ?? '',
        };
      });
      
      // Filter to only show allowed leagues (major European, Saudi, South African, Zimbabwean, AFCON, UEFA, International)
      const { filterAllowedLeagues } = require('../../src/constants/leagueFilter');
      const filtered = filterAllowedLeagues(normalized);
      
      setLeagues(filtered);
    } catch (error) {
      console.error('Failed to load leagues:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeagues();
  }, [selectedSport]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadLeagues();
    setRefreshing(false);
  };

  // Filter leagues based on search and filter type
  const filteredLeagues = useMemo(() => {
    let filtered = leagues;

    // Apply filter (European vs International)
    if (filter === 'european') {
      filtered = filtered.filter(league =>
        EUROPEAN_COUNTRIES.some(country =>
          league.country?.toLowerCase().includes(country.toLowerCase())
        )
      );
    } else if (filter === 'international') {
      filtered = filtered.filter(league =>
        !EUROPEAN_COUNTRIES.some(country =>
          league.country?.toLowerCase().includes(country.toLowerCase())
        )
      );
    }

    // Apply search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(league =>
        league.name?.toLowerCase().includes(query) ||
        league.country?.toLowerCase().includes(query) ||
        league.type?.toLowerCase().includes(query)
      );
    }

    // Sort by name
    return filtered.sort((a, b) => {
      if (a.name < b.name) return -1;
      if (a.name > b.name) return 1;
      return 0;
    });
  }, [leagues, filter, searchQuery]);

  const renderLeagueItem = ({ item }) => (
    <TouchableOpacity
      style={[styles.leagueCard, { backgroundColor: theme.cardBackground }]}
      onPress={() => {
        router.push({
          pathname: '/(tabs)/StandingsScreen',
          params: {
            leagueId: item.id,
            leagueName: item.name,
            sport: selectedSport,
          },
        });
      }}
      activeOpacity={0.7}
    >
      <View style={styles.leagueContent}>
        {item.logo && (
          <Image source={{ uri: item.logo }} style={styles.leagueLogo} resizeMode="contain" />
        )}
        <View style={styles.leagueInfo}>
          <Text style={[styles.leagueName, { color: theme.text }]} numberOfLines={2}>
            {item.name}
          </Text>
          <View style={styles.leagueMeta}>
            <Text style={[styles.leagueCountry, { color: theme.subtleText }]}>
              {item.country || 'Unknown'}
            </Text>
            {item.type && (
              <>
                <Text style={[styles.leagueSeparator, { color: theme.subtleText }]}> • </Text>
                <Text style={[styles.leagueType, { color: theme.subtleText }]}>
                  {item.type}
                </Text>
              </>
            )}
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color={theme.subtleText} />
      </View>
    </TouchableOpacity>
  );

  const renderFilterButton = (filterType, label) => (
    <TouchableOpacity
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
          styles.filterButtonText,
          {
            color: filter === filterType ? '#fff' : theme.text,
            fontWeight: filter === filterType ? 'bold' : 'normal',
          },
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );

  if (loading && !refreshing) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={[styles.loadingText, { color: theme.subtleText }]}>
          Loading leagues...
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Search Bar */}
      <View style={[styles.searchContainer, { backgroundColor: theme.cardBackground }]}>
        <Ionicons name="search" size={20} color={theme.subtleText} style={styles.searchIcon} />
        <TextInput
          style={[styles.searchInput, { color: theme.text }]}
          placeholder="Search leagues..."
          placeholderTextColor={theme.placeholderText}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={20} color={theme.subtleText} />
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Buttons */}
      <View style={styles.filterContainer}>
        {renderFilterButton('all', 'All Leagues')}
        {renderFilterButton('european', 'European')}
        {renderFilterButton('international', 'International')}
      </View>

      {/* Results Count */}
      <View style={styles.resultsContainer}>
        <Text style={[styles.resultsText, { color: theme.subtleText }]}>
          {filteredLeagues.length} {filteredLeagues.length === 1 ? 'league' : 'leagues'} found
        </Text>
      </View>

      {/* Leagues List */}
      <FlatList
        data={filteredLeagues}
        renderItem={renderLeagueItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="trophy-outline" size={64} color={theme.subtleText} />
            <Text style={[styles.emptyText, { color: theme.text }]}>
              No leagues found
            </Text>
            <Text style={[styles.emptySubtext, { color: theme.subtleText }]}>
              {searchQuery
                ? 'Try a different search term'
                : 'Pull down to refresh'}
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 15,
    marginTop: 10,
    marginBottom: 10,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
  },
  filterContainer: {
    flexDirection: 'row',
    paddingHorizontal: 15,
    marginBottom: 10,
    gap: 10,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  filterButtonText: {
    fontSize: 14,
  },
  resultsContainer: {
    paddingHorizontal: 15,
    paddingVertical: 8,
  },
  resultsText: {
    fontSize: 14,
  },
  listContent: {
    paddingHorizontal: 15,
    paddingBottom: 20,
  },
  leagueCard: {
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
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
  leagueContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  leagueLogo: {
    width: 50,
    height: 50,
    marginRight: 15,
  },
  leagueInfo: {
    flex: 1,
  },
  leagueName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  leagueMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  leagueCountry: {
    fontSize: 14,
  },
  leagueSeparator: {
    fontSize: 14,
  },
  leagueType: {
    fontSize: 14,
    textTransform: 'capitalize',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    marginTop: 20,
    fontSize: 18,
    fontWeight: '600',
  },
  emptySubtext: {
    marginTop: 8,
    fontSize: 14,
  },
});

export default LeaguesScreen;

