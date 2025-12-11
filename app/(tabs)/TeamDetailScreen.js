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
  fetchTeamById,
  fetchTeamTrophies,
  fetchTeamTransfers,
  fetchPlayers,
  fetchCoaches,
} from '../../src/services/sportsApiService';

const TeamDetailScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  const teamId = params.teamId;
  const sport = params.sport || 'football';
  
  const isFavorite = favoritesStore(state => state.isFavorite);
  const addFavorite = favoritesStore(state => state.addFavorite);
  const removeFavorite = favoritesStore(state => state.removeFavorite);

  const [team, setTeam] = useState(null);
  const [trophies, setTrophies] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [players, setPlayers] = useState([]);
  const [coaches, setCoaches] = useState([]);

  useEffect(() => {
    loadTeamData();
  }, [teamId, sport]);

  const loadTeamData = async () => {
    if (!teamId) return;

    setLoading(true);
    try {
      const [teamData, trophiesData, transfersData, playersData, coachesData] = await Promise.all([
        fetchTeamById(teamId, sport),
        fetchTeamTrophies(teamId, sport),
        fetchTeamTransfers(teamId, sport),
        fetchPlayers(teamId, null, sport),
        fetchCoaches(teamId, sport),
      ]);

      setTeam(teamData);
      setTrophies(trophiesData);
      setTransfers(transfersData);
      setPlayers(playersData);
      setCoaches(coachesData);
    } catch (error) {
      console.error('Failed to load team data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.loadingText}>Loading team details...</Text>
      </View>
    );
  }

  if (!team) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={Colors.light.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Team Details</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Team not found</Text>
        </View>
      </View>
    );
  }

  const teamInfo = team.team || team;

  const renderOverview = () => (
    <View style={styles.overviewContainer}>
      <View style={styles.teamHeader}>
        <Image source={{ uri: teamInfo.logo }} style={styles.teamLogoLarge} />
        <Text style={styles.teamNameLarge}>{teamInfo.name}</Text>
        {teamInfo.country && (
          <Text style={styles.teamCountry}>{teamInfo.country}</Text>
        )}
      </View>

      <View style={styles.infoSection}>
        {teamInfo.founded && (
          <View style={styles.infoRow}>
            <Ionicons name="calendar-outline" size={20} color={Colors.light.primary} />
            <Text style={styles.infoLabel}>Founded:</Text>
            <Text style={styles.infoValue}>{teamInfo.founded}</Text>
          </View>
        )}
        {team.venue && (
          <View style={styles.infoRow}>
            <Ionicons name="location-outline" size={20} color={Colors.light.primary} />
            <Text style={styles.infoLabel}>Venue:</Text>
            <Text style={styles.infoValue}>{team.venue.name}</Text>
          </View>
        )}
        {teamInfo.national && (
          <View style={styles.infoRow}>
            <Ionicons name="flag-outline" size={20} color={Colors.light.primary} />
            <Text style={styles.infoLabel}>Type:</Text>
            <Text style={styles.infoValue}>National Team</Text>
          </View>
        )}
      </View>

      {coaches && coaches.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Coaches</Text>
          {coaches.map((coach, index) => (
            <View key={index} style={styles.coachItem}>
              <Text style={styles.coachName}>{coach.name}</Text>
              {coach.photo && (
                <Image source={{ uri: coach.photo }} style={styles.coachPhoto} />
              )}
            </View>
          ))}
        </View>
      )}
    </View>
  );

  const renderPlayers = () => {
    if (!players || players.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Players not available</Text>
        </View>
      );
    }

    return (
      <View style={styles.playersContainer}>
        {players.map((squad, index) => (
          <View key={index} style={styles.squadSection}>
            {squad.players && squad.players.length > 0 && (
              <>
                <Text style={styles.squadTitle}>
                  {squad.players[0].position || 'Players'}
                </Text>
                {squad.players.map((player, playerIndex) => (
                  <TouchableOpacity
                    key={playerIndex}
                    style={styles.playerItem}
                    onPress={() => {
                      router.push({
                        pathname: '/(tabs)/PlayerDetailScreen',
                        params: {
                          playerId: player.id,
                          playerName: player.name,
                          sport,
                        },
                      });
                    }}
                  >
                    {player.photo && (
                      <Image source={{ uri: player.photo }} style={styles.playerPhoto} />
                    )}
                    <View style={styles.playerInfo}>
                      <Text style={styles.playerName}>{player.name}</Text>
                      {player.number && (
                        <Text style={styles.playerNumber}>#{player.number}</Text>
                      )}
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={Colors.light.subtleText} />
                  </TouchableOpacity>
                ))}
              </>
            )}
          </View>
        ))}
      </View>
    );
  };

  const renderTrophies = () => {
    if (!trophies || trophies.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Trophies not available</Text>
        </View>
      );
    }

    return (
      <View style={styles.trophiesContainer}>
        {trophies.map((trophy, index) => (
          <View key={index} style={styles.trophyItem}>
            {trophy.league && (
              <>
                <Image source={{ uri: trophy.league.logo }} style={styles.trophyLogo} />
                <Text style={styles.trophyName}>{trophy.league.name}</Text>
                <Text style={styles.trophySeason}>{trophy.season}</Text>
                <Text style={styles.trophyPlace}>{trophy.place}</Text>
              </>
            )}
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
            <View style={styles.transferPlayer}>
              {transfer.player?.photo && (
                <Image source={{ uri: transfer.player.photo }} style={styles.transferPhoto} />
              )}
              <Text style={styles.transferPlayerName}>{transfer.player?.name}</Text>
            </View>
            <View style={styles.transferDetails}>
              <Text style={styles.transferType}>{transfer.type}</Text>
              {transfer.teams?.in && (
                <Text style={styles.transferTeam}>To: {transfer.teams.in.name}</Text>
              )}
              {transfer.teams?.out && (
                <Text style={styles.transferTeam}>From: {transfer.teams.out.name}</Text>
              )}
              {transfer.date && (
                <Text style={styles.transferDate}>{new Date(transfer.date).toLocaleDateString()}</Text>
              )}
            </View>
          </View>
        ))}
      </View>
    );
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: 'information-circle-outline' },
    { id: 'players', label: 'Players', icon: 'people-outline' },
    { id: 'trophies', label: 'Trophies', icon: 'trophy-outline' },
    { id: 'transfers', label: 'Transfers', icon: 'swap-horizontal-outline' },
  ];

  return (
    <View style={styles.container}>
      <View style={[styles.header, { backgroundColor: theme.cardBackground }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]} numberOfLines={1}>
          {teamInfo.name}
        </Text>
        <TouchableOpacity
          onPress={() => {
            const teamData = {
              id: teamInfo.id,
              name: teamInfo.name,
              logo: teamInfo.logo,
              country: teamInfo.country,
              sport,
            };
            if (isFavorite('teams', teamInfo.id)) {
              removeFavorite('teams', teamInfo.id);
            } else {
              addFavorite('teams', teamData);
            }
          }}
          style={styles.favoriteButton}
        >
          <Ionicons
            name={isFavorite('teams', teamInfo.id) ? 'heart' : 'heart-outline'}
            size={24}
            color={isFavorite('teams', teamInfo.id) ? '#ff4444' : theme.text}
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
        {activeTab === 'players' && renderPlayers()}
        {activeTab === 'trophies' && renderTrophies()}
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
  teamHeader: {
    alignItems: 'center',
    marginBottom: 30,
  },
  teamLogoLarge: {
    width: 100,
    height: 100,
    marginBottom: 15,
  },
  teamNameLarge: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.light.text,
    marginBottom: 5,
  },
  teamCountry: {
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
    width: 80,
  },
  infoValue: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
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
  coachItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  coachName: {
    flex: 1,
    fontSize: 14,
    color: Colors.light.text,
  },
  coachPhoto: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  playersContainer: {
    padding: 15,
  },
  squadSection: {
    marginBottom: 20,
  },
  squadTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.light.text,
    marginBottom: 10,
  },
  playerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.cardBackground,
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  playerPhoto: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  playerInfo: {
    flex: 1,
  },
  playerName: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.text,
  },
  playerNumber: {
    fontSize: 12,
    color: Colors.light.subtleText,
    marginTop: 2,
  },
  trophiesContainer: {
    padding: 15,
  },
  trophyItem: {
    backgroundColor: Colors.light.cardBackground,
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    alignItems: 'center',
  },
  trophyLogo: {
    width: 60,
    height: 60,
    marginBottom: 10,
  },
  trophyName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.light.text,
    marginBottom: 5,
  },
  trophySeason: {
    fontSize: 14,
    color: Colors.light.subtleText,
    marginBottom: 5,
  },
  trophyPlace: {
    fontSize: 12,
    color: Colors.light.primary,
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
  transferPlayer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  transferPhoto: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  transferPlayerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.light.text,
  },
  transferDetails: {
    marginLeft: 52,
  },
  transferType: {
    fontSize: 14,
    color: Colors.light.primary,
    marginBottom: 5,
  },
  transferTeam: {
    fontSize: 13,
    color: Colors.light.text,
    marginBottom: 3,
  },
  transferDate: {
    fontSize: 12,
    color: Colors.light.subtleText,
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

export default TeamDetailScreen;

