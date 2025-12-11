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
import {
  fetchPlayerById,
  fetchPlayerStatistics,
  fetchPlayerTransfers,
  fetchSidelined,
} from '../../src/services/sportsApiService';

const PlayerDetailScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  const playerId = params.playerId;
  const sport = params.sport || 'football';
  
  const isFavorite = favoritesStore(state => state.isFavorite);
  const addFavorite = favoritesStore(state => state.addFavorite);
  const removeFavorite = favoritesStore(state => state.removeFavorite);

  const [player, setPlayer] = useState(null);
  const [statistics, setStatistics] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [sidelined, setSidelined] = useState([]);

  useEffect(() => {
    loadPlayerData();
  }, [playerId, sport]);

  const loadPlayerData = async () => {
    if (!playerId) return;

    setLoading(true);
    try {
      const [playerData, sidelinedData] = await Promise.all([
        fetchPlayerById(playerId, null, sport),
        fetchSidelined(playerId, sport),
      ]);

      setPlayer(playerData);
      setSidelined(sidelinedData);

      if (playerData?.statistics) {
        setStatistics(playerData.statistics);
      }

      if (playerData?.transfers) {
        setTransfers(playerData.transfers);
      } else {
        const transfersData = await fetchPlayerTransfers(playerId, sport);
        setTransfers(transfersData);
      }
    } catch (error) {
      console.error('Failed to load player data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.loadingText}>Loading player details...</Text>
      </View>
    );
  }

  if (!player) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={Colors.light.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Player Details</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Player not found</Text>
        </View>
      </View>
    );
  }

  const playerInfo = player.player || player;

  const renderOverview = () => (
    <View style={styles.overviewContainer}>
      <View style={styles.playerHeader}>
        {playerInfo.photo && (
          <Image source={{ uri: playerInfo.photo }} style={styles.playerPhotoLarge} />
        )}
        <Text style={styles.playerNameLarge}>{playerInfo.name}</Text>
        {playerInfo.firstname && playerInfo.lastname && (
          <Text style={styles.playerFullName}>
            {playerInfo.firstname} {playerInfo.lastname}
          </Text>
        )}
      </View>

      <View style={styles.infoSection}>
        {playerInfo.age && (
          <View style={styles.infoRow}>
            <Ionicons name="calendar-outline" size={20} color={Colors.light.primary} />
            <Text style={styles.infoLabel}>Age:</Text>
            <Text style={styles.infoValue}>{playerInfo.age}</Text>
          </View>
        )}
        {playerInfo.birth && (
          <View style={styles.infoRow}>
            <Ionicons name="calendar-outline" size={20} color={Colors.light.primary} />
            <Text style={styles.infoLabel}>Birth Date:</Text>
            <Text style={styles.infoValue}>
              {new Date(playerInfo.birth.date).toLocaleDateString()}
            </Text>
          </View>
        )}
        {playerInfo.birth?.place && (
          <View style={styles.infoRow}>
            <Ionicons name="location-outline" size={20} color={Colors.light.primary} />
            <Text style={styles.infoLabel}>Birth Place:</Text>
            <Text style={styles.infoValue}>{playerInfo.birth.place}</Text>
          </View>
        )}
        {playerInfo.nationality && (
          <View style={styles.infoRow}>
            <Ionicons name="flag-outline" size={20} color={Colors.light.primary} />
            <Text style={styles.infoLabel}>Nationality:</Text>
            <Text style={styles.infoValue}>{playerInfo.nationality}</Text>
          </View>
        )}
        {playerInfo.height && (
          <View style={styles.infoRow}>
            <Ionicons name="resize-outline" size={20} color={Colors.light.primary} />
            <Text style={styles.infoLabel}>Height:</Text>
            <Text style={styles.infoValue}>{playerInfo.height}</Text>
          </View>
        )}
        {playerInfo.weight && (
          <View style={styles.infoRow}>
            <Ionicons name="scale-outline" size={20} color={Colors.light.primary} />
            <Text style={styles.infoLabel}>Weight:</Text>
            <Text style={styles.infoValue}>{playerInfo.weight}</Text>
          </View>
        )}
        {playerInfo.position && (
          <View style={styles.infoRow}>
            <Ionicons name="football-outline" size={20} color={Colors.light.primary} />
            <Text style={styles.infoLabel}>Position:</Text>
            <Text style={styles.infoValue}>{playerInfo.position}</Text>
          </View>
        )}
      </View>

      {playerInfo.team && (
        <TouchableOpacity
          style={styles.teamSection}
          onPress={() => {
            router.push({
              pathname: '/(tabs)/TeamDetailScreen',
              params: {
                teamId: playerInfo.team.id,
                teamName: playerInfo.team.name,
                sport,
              },
            });
          }}
        >
          <Image source={{ uri: playerInfo.team.logo }} style={styles.teamLogo} />
          <View style={styles.teamInfo}>
            <Text style={styles.teamName}>{playerInfo.team.name}</Text>
            {playerInfo.number && (
              <Text style={styles.playerNumber}>#{playerInfo.number}</Text>
            )}
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.light.subtleText} />
        </TouchableOpacity>
      )}

      {sidelined && sidelined.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Injuries & Suspensions</Text>
          {sidelined.map((item, index) => (
            <View key={index} style={styles.sidelinedItem}>
              <Text style={styles.sidelinedType}>{item.type}</Text>
              <Text style={styles.sidelinedStart}>
                Start: {new Date(item.start).toLocaleDateString()}
              </Text>
              {item.end && (
                <Text style={styles.sidelinedEnd}>
                  End: {new Date(item.end).toLocaleDateString()}
                </Text>
              )}
            </View>
          ))}
        </View>
      )}
    </View>
  );

  const renderStatistics = () => {
    if (!statistics || statistics.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Statistics not available</Text>
        </View>
      );
    }

    return (
      <View style={styles.statisticsContainer}>
        {statistics.map((stat, index) => (
          <View key={index} style={styles.statSection}>
            <View style={styles.statLeagueHeader}>
              {stat.league?.logo && (
                <Image source={{ uri: stat.league.logo }} style={styles.leagueLogo} />
              )}
              <Text style={styles.statLeagueName}>{stat.league?.name}</Text>
              <Text style={styles.statSeason}>{stat.league?.season}</Text>
            </View>

            <View style={styles.statGrid}>
              {stat.games && (
                <>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{stat.games.appearences || 0}</Text>
                    <Text style={styles.statLabel}>Appearances</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{stat.games.lineups || 0}</Text>
                    <Text style={styles.statLabel}>Lineups</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{stat.games.minutes || 0}</Text>
                    <Text style={styles.statLabel}>Minutes</Text>
                  </View>
                </>
              )}
              {stat.goals && (
                <>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{stat.goals.total || 0}</Text>
                    <Text style={styles.statLabel}>Goals</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{stat.goals.assists || 0}</Text>
                    <Text style={styles.statLabel}>Assists</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={styles.statValue}>{stat.goals.conceded || 0}</Text>
                    <Text style={styles.statLabel}>Conceded</Text>
                  </View>
                </>
              )}
              {stat.cards && (
                <>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: '#f44336' }]}>
                      {stat.cards.yellow || 0}
                    </Text>
                    <Text style={styles.statLabel}>Yellow Cards</Text>
                  </View>
                  <View style={styles.statItem}>
                    <Text style={[styles.statValue, { color: '#d32f2f' }]}>
                      {stat.cards.red || 0}
                    </Text>
                    <Text style={styles.statLabel}>Red Cards</Text>
                  </View>
                </>
              )}
            </View>
          </View>
        ))}
      </View>
    );
  };

  const renderTransfers = () => {
    if (!transfers || transfers.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Transfers not available</Text>
        </View>
      );
    }

    return (
      <View style={styles.transfersContainer}>
        {transfers.map((transfer, index) => (
          <View key={index} style={styles.transferItem}>
            <View style={styles.transferHeader}>
              <Text style={styles.transferDate}>
                {new Date(transfer.date).toLocaleDateString()}
              </Text>
              <Text style={styles.transferType}>{transfer.type}</Text>
            </View>
            <View style={styles.transferTeams}>
              {transfer.teams?.out && (
                <View style={styles.transferTeam}>
                  <Image
                    source={{ uri: transfer.teams.out.logo }}
                    style={styles.transferTeamLogo}
                  />
                  <Text style={styles.transferTeamName}>{transfer.teams.out.name}</Text>
                </View>
              )}
              <Ionicons name="arrow-forward" size={20} color={Colors.light.primary} />
              {transfer.teams?.in && (
                <View style={styles.transferTeam}>
                  <Image
                    source={{ uri: transfer.teams.in.logo }}
                    style={styles.transferTeamLogo}
                  />
                  <Text style={styles.transferTeamName}>{transfer.teams.in.name}</Text>
                </View>
              )}
            </View>
          </View>
        ))}
      </View>
    );
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: 'information-circle-outline' },
    { id: 'statistics', label: 'Statistics', icon: 'stats-chart-outline' },
    { id: 'transfers', label: 'Transfers', icon: 'swap-horizontal-outline' },
  ];

  return (
    <View style={styles.container}>
      <View style={[styles.header, { backgroundColor: theme.cardBackground }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]} numberOfLines={1}>
          {playerInfo.name}
        </Text>
        <TouchableOpacity
          onPress={() => {
            const playerData = {
              id: playerInfo.id,
              name: playerInfo.name,
              photo: playerInfo.photo,
              position: playerInfo.position,
              sport,
            };
            if (isFavorite('players', playerInfo.id)) {
              removeFavorite('players', playerInfo.id);
            } else {
              addFavorite('players', playerData);
            }
          }}
          style={styles.favoriteButton}
        >
          <Ionicons
            name={isFavorite('players', playerInfo.id) ? 'heart' : 'heart-outline'}
            size={24}
            color={isFavorite('players', playerInfo.id) ? '#ff4444' : theme.text}
          />
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsContainer}>
        {tabs.map(tab => (
          <TouchableOpacity
            key={tab.id}
            style={[styles.tab, activeTab === tab.id && styles.tabActive]}
            onPress={() => setActiveTab(tab.id)}
          >
            <Ionicons
              name={tab.icon}
              size={20}
              color={activeTab === tab.id ? Colors.light.primary : Colors.light.subtleText}
            />
            <Text style={[styles.tabLabel, activeTab === tab.id && styles.tabLabelActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView style={styles.content}>
        {activeTab === 'overview' && renderOverview()}
        {activeTab === 'statistics' && renderStatistics()}
        {activeTab === 'transfers' && renderTransfers()}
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
  tabsContainer: {
    backgroundColor: Colors.light.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.inputBorder,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginRight: 5,
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: Colors.light.primary,
  },
  tabLabel: {
    marginLeft: 8,
    fontSize: 14,
    color: Colors.light.subtleText,
  },
  tabLabelActive: {
    color: Colors.light.primary,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  overviewContainer: {
    padding: 20,
  },
  playerHeader: {
    alignItems: 'center',
    marginBottom: 30,
  },
  playerPhotoLarge: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: 15,
  },
  playerNameLarge: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.light.text,
    marginBottom: 5,
  },
  playerFullName: {
    fontSize: 16,
    color: Colors.light.subtleText,
  },
  infoSection: {
    backgroundColor: Colors.light.cardBackground,
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  infoLabel: {
    marginLeft: 10,
    fontSize: 14,
    color: Colors.light.subtleText,
    width: 100,
  },
  infoValue: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
  },
  teamSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.cardBackground,
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
  },
  teamLogo: {
    width: 50,
    height: 50,
    marginRight: 15,
  },
  teamInfo: {
    flex: 1,
  },
  teamName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.light.text,
  },
  playerNumber: {
    fontSize: 14,
    color: Colors.light.subtleText,
    marginTop: 2,
  },
  section: {
    backgroundColor: Colors.light.cardBackground,
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.light.text,
    marginBottom: 15,
  },
  sidelinedItem: {
    marginBottom: 15,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.inputBorder,
  },
  sidelinedType: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
    marginBottom: 5,
  },
  sidelinedStart: {
    fontSize: 12,
    color: Colors.light.subtleText,
  },
  sidelinedEnd: {
    fontSize: 12,
    color: Colors.light.subtleText,
  },
  statisticsContainer: {
    padding: 15,
  },
  statSection: {
    backgroundColor: Colors.light.cardBackground,
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
  },
  statLeagueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  leagueLogo: {
    width: 30,
    height: 30,
    marginRight: 10,
  },
  statLeagueName: {
    flex: 1,
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.light.text,
  },
  statSeason: {
    fontSize: 12,
    color: Colors.light.subtleText,
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statItem: {
    width: '30%',
    alignItems: 'center',
    marginBottom: 15,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.light.primary,
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.light.subtleText,
    textAlign: 'center',
  },
  transfersContainer: {
    padding: 15,
  },
  transferItem: {
    backgroundColor: Colors.light.cardBackground,
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
  },
  transferHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  transferDate: {
    fontSize: 14,
    color: Colors.light.subtleText,
  },
  transferType: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.primary,
  },
  transferTeams: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  transferTeam: {
    alignItems: 'center',
    flex: 1,
  },
  transferTeamLogo: {
    width: 50,
    height: 50,
    marginBottom: 8,
  },
  transferTeamName: {
    fontSize: 12,
    color: Colors.light.text,
    textAlign: 'center',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: Colors.light.subtleText,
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
});

export default PlayerDetailScreen;

