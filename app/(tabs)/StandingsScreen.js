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
import { Colors } from '../../src/constants/Colors';
import { useTheme } from '../../src/context/ThemeContext';
import favoritesStore from '../../src/config/favoritesStore';
import { getStandings } from '../../src/services/apiFootball';

const StandingsScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [standings, setStandings] = useState([]);

  const leagueId = params.leagueId;
  const season = params.season;
  const sport = params.sport || 'football';
  const leagueName = params.leagueName || 'League Standings';
  
  const isFavorite = favoritesStore(state => state.isFavorite);
  const addFavorite = favoritesStore(state => state.addFavorite);
  const removeFavorite = favoritesStore(state => state.removeFavorite);

  useEffect(() => {
    loadStandings();
  }, [leagueId, season, sport]);

  const loadStandings = async () => {
    if (!leagueId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const data = await getStandings(leagueId, season || new Date().getFullYear());
      
      // Handle API response format
      if (Array.isArray(data) && data.length > 0) {
        setStandings(data);
      } else if (data && data.response) {
        // Handle wrapped response
        setStandings(Array.isArray(data.response) ? data.response : [data.response]);
      } else {
        setStandings([]);
      }
    } catch (error) {
      console.error('Failed to load standings:', error);
      setStandings([]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.loadingText}>Loading standings...</Text>
      </View>
    );
  }

  if (!standings || standings.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={Colors.light.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{leagueName}</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Standings not available</Text>
        </View>
      </View>
    );
  }

  const leagueStandings = standings[0]?.league?.standings?.[0] || [];

  const renderStandingsTable = () => {
    return (
      <View style={styles.tableContainer}>
        {/* Table Header */}
        <View style={styles.tableHeader}>
          <View style={styles.positionColumn}>
            <Text style={styles.headerText}>#</Text>
          </View>
          <View style={styles.teamColumn}>
            <Text style={styles.headerText}>Team</Text>
          </View>
          <View style={styles.statsColumn}>
            <Text style={styles.headerText}>MP</Text>
          </View>
          <View style={styles.statsColumn}>
            <Text style={styles.headerText}>W</Text>
          </View>
          <View style={styles.statsColumn}>
            <Text style={styles.headerText}>D</Text>
          </View>
          <View style={styles.statsColumn}>
            <Text style={styles.headerText}>L</Text>
          </View>
          <View style={styles.statsColumn}>
            <Text style={styles.headerText}>GD</Text>
          </View>
          <View style={styles.pointsColumn}>
            <Text style={styles.headerText}>Pts</Text>
          </View>
        </View>

        {/* Table Rows */}
        {leagueStandings.map((team, index) => {
          const isPromotion = team.rank <= 3;
          const isRelegation = team.rank >= leagueStandings.length - 2;

          return (
            <TouchableOpacity
              key={team.team.id}
              style={[
                styles.tableRow,
                isPromotion && styles.promotionRow,
                isRelegation && styles.relegationRow,
              ]}
              onPress={() => {
                router.push({
                  pathname: '/(tabs)/TeamDetailScreen',
                  params: {
                    teamId: team.team.id,
                    teamName: team.team.name,
                    sport,
                  },
                });
              }}
            >
              <View style={styles.positionColumn}>
                <Text style={[styles.positionText, isPromotion && styles.promotionText]}>
                  {team.rank}
                </Text>
              </View>
              <View style={styles.teamColumn}>
                <Image source={{ uri: team.team.logo }} style={styles.teamLogo} />
                <Text style={styles.teamName} numberOfLines={1}>
                  {team.team.name}
                </Text>
              </View>
              <View style={styles.statsColumn}>
                <Text style={styles.statsText}>{team.all.played}</Text>
              </View>
              <View style={styles.statsColumn}>
                <Text style={styles.statsText}>{team.all.win}</Text>
              </View>
              <View style={styles.statsColumn}>
                <Text style={styles.statsText}>{team.all.draw}</Text>
              </View>
              <View style={styles.statsColumn}>
                <Text style={styles.statsText}>{team.all.lose}</Text>
              </View>
              <View style={styles.statsColumn}>
                <Text style={[styles.statsText, team.goalsDiff > 0 && styles.positiveText]}>
                  {team.goalsDiff > 0 ? '+' : ''}{team.goalsDiff}
                </Text>
              </View>
              <View style={styles.pointsColumn}>
                <Text style={[styles.pointsText, isPromotion && styles.promotionText]}>
                  {team.points}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { backgroundColor: theme.cardBackground }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]} numberOfLines={1}>
          {leagueName}
        </Text>
        {standings[0]?.league && (
          <TouchableOpacity
            onPress={() => {
              const leagueData = {
                id: standings[0].league.id,
                name: standings[0].league.name,
                logo: standings[0].league.logo,
                country: standings[0].league.country,
                season: standings[0].league.season,
                sport,
              };
              if (isFavorite('leagues', standings[0].league.id)) {
                removeFavorite('leagues', standings[0].league.id);
              } else {
                addFavorite('leagues', leagueData);
              }
            }}
            style={styles.favoriteButton}
          >
            <Ionicons
              name={isFavorite('leagues', standings[0].league.id) ? 'heart' : 'heart-outline'}
              size={24}
              color={isFavorite('leagues', standings[0].league.id) ? '#ff4444' : theme.text}
            />
          </TouchableOpacity>
        )}
        {!standings[0]?.league && <View style={styles.placeholder} />}
      </View>

      <ScrollView style={styles.content}>
        {standings[0]?.league && (
          <View style={styles.leagueInfo}>
            <Image
              source={{ uri: standings[0].league.logo }}
              style={styles.leagueLogo}
            />
            <Text style={styles.leagueName}>{standings[0].league.name}</Text>
            <Text style={styles.seasonText}>Season {standings[0].league.season}</Text>
          </View>
        )}

        {renderStandingsTable()}
      </ScrollView>
    </View>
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
  },
  loadingText: {
    marginTop: 10,
    color: Colors.light.subtleText,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 12,
    backgroundColor: Colors.light.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.inputBorder,
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.light.text,
    marginHorizontal: 10,
    textAlign: 'center',
  },
  placeholder: {
    width: 34,
  },
  favoriteButton: {
    padding: 5,
  },
  content: {
    flex: 1,
  },
  leagueInfo: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: Colors.light.cardBackground,
    marginBottom: 10,
  },
  leagueLogo: {
    width: 60,
    height: 60,
    marginBottom: 10,
  },
  leagueName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.light.text,
    marginBottom: 5,
  },
  seasonText: {
    fontSize: 14,
    color: Colors.light.subtleText,
  },
  tableContainer: {
    backgroundColor: Colors.light.cardBackground,
    margin: 15,
    borderRadius: 10,
    overflow: 'hidden',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: Colors.light.primary,
    paddingVertical: 10,
    paddingHorizontal: 5,
  },
  headerText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 5,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.inputBorder,
  },
  promotionRow: {
    backgroundColor: '#e8f5e9',
  },
  relegationRow: {
    backgroundColor: '#ffebee',
  },
  positionColumn: {
    width: 30,
    alignItems: 'center',
  },
  positionText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.light.text,
  },
  promotionText: {
    color: Colors.light.primary,
  },
  teamColumn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 5,
  },
  teamLogo: {
    width: 24,
    height: 24,
    marginRight: 8,
  },
  teamName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Colors.light.text,
  },
  statsColumn: {
    width: 35,
    alignItems: 'center',
  },
  statsText: {
    fontSize: 13,
    color: Colors.light.text,
  },
  positiveText: {
    color: '#4caf50',
  },
  pointsColumn: {
    width: 40,
    alignItems: 'center',
  },
  pointsText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.light.text,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: Colors.light.subtleText,
  },
});

export default StandingsScreen;

