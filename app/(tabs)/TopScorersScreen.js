import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../../src/context/ThemeContext';
import { getTopScorers, getLeagues } from '../../src/services/apiFootball';
import SportsSelector from '../../src/components/SportsSelector';

const TopScorersScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const [loading, setLoading] = useState(true);
  const [topScorers, setTopScorers] = useState([]);
  const [leagues, setLeagues] = useState([]);
  const [selectedLeague, setSelectedLeague] = useState(null);
  const [selectedSport, setSelectedSport] = useState(params.sport || 'football');

  const { theme } = useTheme();

  useEffect(() => {
    loadLeagues();
  }, [selectedSport]);

  useEffect(() => {
    if (selectedLeague) {
      loadTopScorers();
    }
  }, [selectedLeague, selectedSport]);

  const loadLeagues = async () => {
    try {
      const leaguesData = await getLeagues();
      setLeagues(leaguesData);
      if (leaguesData.length > 0 && !selectedLeague) {
        setSelectedLeague(leaguesData[0].id);
      }
    } catch (error) {
      console.error('Failed to load leagues:', error);
    }
  };

  const loadTopScorers = async () => {
    if (!selectedLeague) return;

    setLoading(true);
    try {
      // Pick current season automatically; server defaults work if omitted
      const data = await getTopScorers(selectedLeague);
      setTopScorers(data);
    } catch (error) {
      console.error('Failed to load top scorers:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderScorerItem = (scorer, index) => {
    const player = scorer.player;
    const statistics = scorer.statistics?.[0];
    const team = statistics?.team;

    return (
      <TouchableOpacity
        key={index}
        style={[styles.scorerItem, { backgroundColor: theme.cardBackground }]}
        onPress={() => {
          router.push({
            pathname: '/(tabs)/PlayerDetailScreen',
            params: {
              playerId: player.id,
              playerName: player.name,
              sport: selectedSport,
            },
          });
        }}
      >
        <View style={styles.rankContainer}>
          <Text style={[styles.rank, index < 3 && styles.topRank, { color: index < 3 ? theme.primary : theme.subtleText }]}>
            {index + 1}
          </Text>
        </View>

        {player.photo && (
          <Image source={{ uri: player.photo }} style={styles.playerPhoto} />
        )}

        <View style={styles.playerInfo}>
          <Text style={[styles.playerName, { color: theme.text }]}>{player.name}</Text>
          {team && (
            <View style={styles.teamInfo}>
              {team.logo && (
                <Image source={{ uri: team.logo }} style={styles.teamLogo} />
              )}
              <Text style={[styles.teamName, { color: theme.subtleText }]}>{team.name}</Text>
            </View>
          )}
        </View>

        <View style={styles.statsContainer}>
          {statistics?.goals?.total !== undefined && (
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.primary }]}>{statistics.goals.total}</Text>
              <Text style={[styles.statLabel, { color: theme.subtleText }]}>Goals</Text>
            </View>
          )}
          {statistics?.goals?.assists !== undefined && (
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.primary }]}>{statistics.goals.assists}</Text>
              <Text style={[styles.statLabel, { color: theme.subtleText }]}>Assists</Text>
            </View>
          )}
          {statistics?.games?.appearences !== undefined && (
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.primary }]}>{statistics.games.appearences}</Text>
              <Text style={[styles.statLabel, { color: theme.subtleText }]}>Apps</Text>
            </View>
          )}
        </View>

        <Ionicons name="chevron-forward" size={20} color={theme.subtleText} />
      </TouchableOpacity>
    );
  };

  if (loading && !topScorers.length) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={[styles.loadingText, { color: theme.subtleText }]}>Loading top scorers...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.cardBackground, borderBottomColor: theme.inputBorder }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Top Scorers</Text>
        <View style={styles.placeholder} />
      </View>

      <SportsSelector
        selectedSport={selectedSport}
        onSportChange={setSelectedSport}
      />

      {/* League Selector */}
      {leagues.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={[styles.leagueSelector, { backgroundColor: theme.cardBackground, borderBottomColor: theme.inputBorder }]}
          contentContainerStyle={styles.leagueSelectorContent}
        >
          {leagues.slice(0, 10).map(league => (
            <TouchableOpacity
              key={league.id}
              style={[
                styles.leagueButton,
                { backgroundColor: theme.background, borderColor: theme.inputBorder },
                selectedLeague === league.id && { backgroundColor: theme.primary, borderColor: theme.primary },
              ]}
              onPress={() => setSelectedLeague(league.id)}
            >
              {league.logo && (
                <Image source={{ uri: league.logo }} style={styles.leagueLogoSmall} />
              )}
              <Text
                style={[
                  styles.leagueButtonText,
                  { color: selectedLeague === league.id ? '#fff' : theme.text },
                ]}
                numberOfLines={1}
              >
                {league.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      <ScrollView style={styles.content}>
        {topScorers.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="trophy-outline" size={64} color={theme.subtleText} />
            <Text style={[styles.emptyText, { color: theme.text }]}>No top scorers data available</Text>
            <Text style={[styles.emptySubtext, { color: theme.subtleText }] }>
              Select a league to view top scorers
            </Text>
          </View>
        ) : (
          <>
            {topScorers[0]?.league && (
              <View style={[styles.leagueHeader, { backgroundColor: theme.cardBackground }]}>
                <Image
                  source={{ uri: topScorers[0].league.logo }}
                  style={styles.leagueLogoLarge}
                />
                <View>
                  <Text style={[styles.leagueName, { color: theme.text }]}>{topScorers[0].league.name}</Text>
                  <Text style={[styles.leagueSeason, { color: theme.subtleText }] }>
                    Season {topScorers[0].league.season}
                  </Text>
                </View>
              </View>
            )}

            {topScorers.map((scorer, index) => renderScorerItem(scorer, index))}
          </>
        )}
      </ScrollView>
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
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: 'bold',
    marginHorizontal: 10,
    textAlign: 'center',
  },
  placeholder: {
    width: 34,
  },
  leagueSelector: {
    borderBottomWidth: 1,
  },
  leagueSelectorContent: {
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  leagueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 8,
    marginRight: 10,
    borderWidth: 1,
  },
  leagueButtonActive: {
    
  },
  leagueLogoSmall: {
    width: 20,
    height: 20,
    marginRight: 8,
  },
  leagueButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  leagueButtonTextActive: {
    color: '#fff',
  },
  content: {
    flex: 1,
  },
  leagueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    marginBottom: 10,
  },
  leagueLogoLarge: {
    width: 50,
    height: 50,
    marginRight: 15,
  },
  leagueName: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  leagueSeason: {
    fontSize: 14,
    marginTop: 4,
  },
  scorerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    padding: 15,
    marginHorizontal: 15,
    marginBottom: 10,
  },
  rankContainer: {
    width: 40,
    alignItems: 'center',
  },
  rank: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  topRank: {
    fontSize: 24,
  },
  playerPhoto: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 15,
  },
  playerInfo: {
    flex: 1,
  },
  playerName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  teamInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  teamLogo: {
    width: 20,
    height: 20,
    marginRight: 8,
  },
  teamName: {
    fontSize: 12,
  },
  statsContainer: {
    flexDirection: 'row',
    marginRight: 10,
  },
  statItem: {
    alignItems: 'center',
    marginHorizontal: 8,
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 10,
    marginTop: 2,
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
  },
});

export default TopScorersScreen;

