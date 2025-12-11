import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState, useCallback, useRef } from 'react';
import {
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../../src/context/ThemeContext';
import {
  fetchLeagues,
  fetchTeams,
  fetchPlayers,
  fetchFixtures,
} from '../../src/services/sportsApiService';
import { getTeams, getLeagues } from '../../src/services/apiFootball';

const SearchScreen = () => {
  const router = useRouter();
  const { theme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState({
    leagues: [],
    teams: [],
    players: [],
    matches: [],
  });
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('all');

  const search = async (query) => {
    if (!query || query.length < 2) {
      setSearchResults({ leagues: [], teams: [], players: [], matches: [] });
      return;
    }

    setLoading(true);
    try {
      // Use API search parameters for better results
      const [leaguesData, teamsData, matchesData] = await Promise.all([
        // Search leagues using API search parameter
        getLeagues({ search: query }).then(leagues => 
          (Array.isArray(leagues) ? leagues : []).slice(0, 10)
        ).catch(() => 
          // Fallback to client-side filtering
          fetchLeagues('football').then(leagues => 
            leagues.filter(league => 
              league.name?.toLowerCase().includes(query.toLowerCase()) ||
              league.country?.toLowerCase().includes(query.toLowerCase())
            ).slice(0, 10)
          ).catch(() => [])
        ),
        // Use API search for teams
        getTeams({ search: query }).then(teams =>
          (Array.isArray(teams) ? teams : []).slice(0, 10)
        ).catch(() => 
          // Fallback to client-side filtering
          fetchTeams(null, null, 'football').then(teams =>
            teams.filter(team =>
              team.name?.toLowerCase().includes(query.toLowerCase()) ||
              team.country?.toLowerCase().includes(query.toLowerCase())
            ).slice(0, 10)
          ).catch(() => [])
        ),
        fetchFixtures({ search: query }, 'football').catch(() => []),
      ]);

      // Extract teams from matches as fallback
      const teamsFromMatches = [];
      const matches = (matchesData || []).slice(0, 10);
      matches.forEach(match => {
        if (match.teams?.home) teamsFromMatches.push(match.teams.home);
        if (match.teams?.away) teamsFromMatches.push(match.teams.away);
      });

      // Combine teams from API and matches, remove duplicates
      const allTeams = [...teamsData, ...teamsFromMatches];
      const uniqueTeams = [...new Map(allTeams.map(t => [t.id, t])).values()].slice(0, 10);

      setSearchResults({
        leagues: leaguesData,
        teams: uniqueTeams,
        players: [], // Players search can be added later
        matches,
      });
    } catch (error) {
      console.error('Search error:', error);
      setSearchResults({ leagues: [], teams: [], players: [], matches: [] });
    } finally {
      setLoading(false);
    }
  };

  const searchTimeoutRef = useRef(null);
  
  const handleSearch = useCallback((text) => {
    setSearchQuery(text);
    
    // Debounce search to avoid too many API calls
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }
    
    searchTimeoutRef.current = setTimeout(() => {
      search(text);
    }, 500); // Wait 500ms after user stops typing
  }, []);

  const renderLeagueItem = ({ item }) => (
    <TouchableOpacity
      style={[styles.resultItem, { backgroundColor: theme.cardBackground }]}
      onPress={() => {
        router.push({
          pathname: '/(tabs)/StandingsScreen',
          params: {
            leagueId: item.id,
            leagueName: item.name,
            sport: 'football',
          },
        });
      }}
    >
      {item.logo && <Image source={{ uri: item.logo }} style={styles.resultLogo} />}
      <View style={styles.resultInfo}>
        <Text style={[styles.resultName, { color: theme.text }]}>{item.name}</Text>
        <Text style={[styles.resultSubtext, { color: theme.subtleText }]}>{item.country}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={theme.subtleText} />
    </TouchableOpacity>
  );

  const renderTeamItem = ({ item }) => (
    <TouchableOpacity
      style={[styles.resultItem, { backgroundColor: theme.cardBackground }]}
      onPress={() => {
        router.push({
          pathname: '/(tabs)/TeamDetailScreen',
          params: {
            teamId: item.id,
            teamName: item.name,
            sport: 'football',
          },
        });
      }}
    >
      {item.logo && <Image source={{ uri: item.logo }} style={styles.resultLogo} />}
      <View style={styles.resultInfo}>
        <Text style={[styles.resultName, { color: theme.text }]}>{item.name}</Text>
        {item.country && <Text style={[styles.resultSubtext, { color: theme.subtleText }]}>{item.country}</Text>}
      </View>
      <Ionicons name="chevron-forward" size={20} color={theme.subtleText} />
    </TouchableOpacity>
  );

  const renderMatchItem = ({ item }) => (
    <TouchableOpacity
      style={[styles.resultItem, { backgroundColor: theme.cardBackground }]}
      onPress={() => {
        router.push({
          pathname: '/(tabs)/MatchDetailScreen',
          params: {
            fixtureId: item.fixture?.id || item.id,
            sport: 'football',
          },
        });
      }}
    >
      <View style={styles.matchInfo}>
        <Text style={[styles.matchTeams, { color: theme.text }]}>
          {item.teams?.home?.name} vs {item.teams?.away?.name}
        </Text>
        <Text style={[styles.matchLeague, { color: theme.subtleText }]}>{item.league?.name}</Text>
        <Text style={[styles.matchDate, { color: theme.subtleText }]}>
          {new Date(item.fixture?.date || item.date).toLocaleDateString()}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={theme.subtleText} />
    </TouchableOpacity>
  );

  const tabs = [
    { id: 'all', label: 'All' },
    { id: 'leagues', label: 'Leagues' },
    { id: 'teams', label: 'Teams' },
    { id: 'matches', label: 'Matches' },
  ];

  const getDisplayData = () => {
    if (activeTab === 'all') {
      return {
        leagues: searchResults.leagues,
        teams: searchResults.teams,
        matches: searchResults.matches,
      };
    } else if (activeTab === 'leagues') {
      return { leagues: searchResults.leagues };
    } else if (activeTab === 'teams') {
      return { teams: searchResults.teams };
    } else if (activeTab === 'matches') {
      return { matches: searchResults.matches };
    }
    return {};
  };

  const displayData = getDisplayData();
  const hasResults = Object.values(displayData).some(arr => arr.length > 0);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.cardBackground, borderBottomColor: theme.inputBorder }]}>
        <View style={[styles.searchContainer, { backgroundColor: theme.subtleBackground }]}>
          <Ionicons name="search-outline" size={20} color={theme.subtleText} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search leagues, teams, matches..."
            placeholderTextColor={theme.placeholderText}
            value={searchQuery}
            onChangeText={handleSearch}
            autoFocus
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => handleSearch('')}>
              <Ionicons name="close-circle" size={20} color={theme.subtleText} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {searchQuery.length >= 2 ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.tabsContainer, { backgroundColor: theme.cardBackground, borderBottomColor: theme.inputBorder }]}>
            {tabs.map(tab => (
              <TouchableOpacity
                key={tab.id}
                style={[
                  styles.tab,
                  activeTab === tab.id && { borderBottomColor: theme.primary, borderBottomWidth: 2 }
                ]}
                onPress={() => setActiveTab(tab.id)}
              >
                <Text style={[
                  styles.tabLabel,
                  { color: activeTab === tab.id ? theme.primary : theme.subtleText },
                  activeTab === tab.id && styles.tabLabelActive
                ]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {loading ? (
            <View style={styles.emptyContainer}>
              <Text style={[styles.emptyText, { color: theme.text }]}>Searching...</Text>
            </View>
          ) : hasResults ? (
            <ScrollView style={styles.resultsContainer}>
              {displayData.leagues && displayData.leagues.length > 0 && (
                <>
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>Leagues</Text>
                  <FlatList
                    data={displayData.leagues}
                    renderItem={renderLeagueItem}
                    keyExtractor={(item, index) => item?.id?.toString() || `league-${index}`}
                    scrollEnabled={false}
                  />
                </>
              )}

              {displayData.teams && displayData.teams.length > 0 && (
                <>
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>Teams</Text>
                  <FlatList
                    data={displayData.teams}
                    renderItem={renderTeamItem}
                    keyExtractor={(item, index) => item?.id?.toString() || `team-${index}`}
                    scrollEnabled={false}
                  />
                </>
              )}

              {displayData.matches && displayData.matches.length > 0 && (
                <>
                  <Text style={[styles.sectionTitle, { color: theme.text }]}>Matches</Text>
                  <FlatList
                    data={displayData.matches}
                    renderItem={renderMatchItem}
                    keyExtractor={(item, index) => (item?.fixture?.id || item?.id)?.toString() || `match-${index}`}
                    scrollEnabled={false}
                  />
                </>
              )}
            </ScrollView>
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="search-outline" size={64} color={theme.subtleText} />
              <Text style={[styles.emptyText, { color: theme.text }]}>No results found</Text>
              <Text style={[styles.emptySubtext, { color: theme.subtleText }]}>Try a different search term</Text>
            </View>
          )}
        </>
      ) : (
        <View style={styles.emptyContainer}>
          <Ionicons name="search-outline" size={64} color={theme.subtleText} />
          <Text style={[styles.emptyText, { color: theme.text }]}>Start typing to search</Text>
          <Text style={[styles.emptySubtext, { color: theme.subtleText }]}>
            Search for leagues, teams, players, or matches
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 16,
  },
  tabsContainer: {
    borderBottomWidth: 1,
  },
  tab: {
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  tabLabel: {
    fontSize: 14,
  },
  tabLabelActive: {
    fontWeight: '600',
  },
  resultsContainer: {
    flex: 1,
    padding: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 20,
    marginBottom: 10,
  },
  resultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
  },
  resultLogo: {
    width: 40,
    height: 40,
    marginRight: 15,
  },
  resultInfo: {
    flex: 1,
  },
  resultName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  resultSubtext: {
    fontSize: 12,
  },
  matchInfo: {
    flex: 1,
  },
  matchTeams: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  matchLeague: {
    fontSize: 12,
    marginBottom: 2,
  },
  matchDate: {
    fontSize: 12,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 15,
  },
  emptySubtext: {
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
});

export default SearchScreen;
