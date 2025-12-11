import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useTheme } from '../../src/context/ThemeContext';
import favoritesStore from '../../src/config/favoritesStore';

const FavoritesScreen = () => {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('teams');
  const favorites = favoritesStore(state => state.favorites);
  const removeFavorite = favoritesStore(state => state.removeFavorite);
  const isFavorite = favoritesStore(state => state.isFavorite);

  const tabs = [
    { id: 'teams', label: 'Teams', icon: 'people-outline' },
    { id: 'leagues', label: 'Leagues', icon: 'trophy-outline' },
    { id: 'players', label: 'Players', icon: 'person-outline' },
    { id: 'matches', label: 'Matches', icon: 'football-outline' },
  ];

  const getCurrentData = () => {
    return favorites[activeTab] || [];
  };

  const renderTeamItem = ({ item }) => (
    <TouchableOpacity
      style={styles.item}
      onPress={() => {
        router.push({
          pathname: '/(tabs)/TeamDetailScreen',
          params: {
            teamId: item.id,
            teamName: item.name,
            sport: item.sport || 'football',
          },
        });
      }}
    >
      {item.logo && <Image source={{ uri: item.logo }} style={styles.logo} />}
      <View style={styles.info}>
        <Text style={styles.name}>{item.name}</Text>
        {item.country && <Text style={styles.subtext}>{item.country}</Text>}
      </View>
      <TouchableOpacity
        onPress={() => removeFavorite('teams', item.id)}
        style={styles.favoriteButton}
      >
        <Ionicons name="heart" size={24} color={theme.primary} />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  const renderLeagueItem = ({ item }) => (
    <TouchableOpacity
      style={styles.item}
      onPress={() => {
        router.push({
          pathname: '/(tabs)/StandingsScreen',
          params: {
            leagueId: item.id,
            leagueName: item.name,
            sport: item.sport || 'football',
          },
        });
      }}
    >
      {item.logo && <Image source={{ uri: item.logo }} style={styles.logo} />}
      <View style={styles.info}>
        <Text style={styles.name}>{item.name}</Text>
        {item.country && <Text style={styles.subtext}>{item.country}</Text>}
      </View>
      <TouchableOpacity
        onPress={() => removeFavorite('leagues', item.id)}
        style={styles.favoriteButton}
      >
        <Ionicons name="heart" size={24} color={theme.primary} />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  const renderPlayerItem = ({ item }) => (
    <TouchableOpacity
      style={styles.item}
      onPress={() => {
        router.push({
          pathname: '/(tabs)/PlayerDetailScreen',
          params: {
            playerId: item.id,
            playerName: item.name,
            sport: item.sport || 'football',
          },
        });
      }}
    >
      {item.photo && <Image source={{ uri: item.photo }} style={styles.logo} />}
      <View style={styles.info}>
        <Text style={styles.name}>{item.name}</Text>
        {item.position && <Text style={styles.subtext}>{item.position}</Text>}
      </View>
      <TouchableOpacity
        onPress={() => removeFavorite('players', item.id)}
        style={styles.favoriteButton}
      >
        <Ionicons name="heart" size={24} color={theme.primary} />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  const renderMatchItem = ({ item }) => (
    <TouchableOpacity
      style={styles.item}
      onPress={() => {
        router.push({
          pathname: '/(tabs)/MatchDetailScreen',
          params: {
            fixtureId: item.id,
            sport: item.sport || 'football',
          },
        });
      }}
    >
      <View style={styles.info}>
        <Text style={styles.name}>
          {item.homeTeam} vs {item.awayTeam}
        </Text>
        {item.leagueName && <Text style={styles.subtext}>{item.leagueName}</Text>}
        {item.kickOffTime && (
          <Text style={styles.subtext}>
            {new Date(item.kickOffTime).toLocaleDateString()}
          </Text>
        )}
      </View>
      <TouchableOpacity
        onPress={() => removeFavorite('matches', item.id)}
        style={styles.favoriteButton}
      >
        <Ionicons name="heart" size={24} color={theme.primary} />
      </TouchableOpacity>
    </TouchableOpacity>
  );

  const currentData = getCurrentData();
  const renderItem = () => {
    if (activeTab === 'teams') return renderTeamItem;
    if (activeTab === 'leagues') return renderLeagueItem;
    if (activeTab === 'players') return renderPlayerItem;
    if (activeTab === 'matches') return renderMatchItem;
    return renderTeamItem;
  };

  const { theme } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.cardBackground, borderBottomColor: theme.inputBorder }] }>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Favorites</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.tabsContainer, { backgroundColor: theme.cardBackground, borderBottomColor: theme.inputBorder }]}>
        {tabs.map(tab => (
          <TouchableOpacity
            key={tab.id}
            style={[styles.tab, activeTab === tab.id && styles.tabActive, activeTab === tab.id && { borderBottomColor: theme.primary }]}
            onPress={() => setActiveTab(tab.id)}
          >
            <Ionicons
              name={tab.icon}
              size={20}
              color={activeTab === tab.id ? theme.primary : theme.subtleText}
            />
            <Text style={[styles.tabLabel, activeTab === tab.id && styles.tabLabelActive, { color: activeTab === tab.id ? theme.primary : theme.subtleText }]}>
              {tab.label} ({favorites[tab.id]?.length || 0})
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

        {currentData.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="heart-outline" size={64} color={theme.subtleText} />
          <Text style={[styles.emptyText, { color: theme.text }]}>No favorites yet</Text>
          <Text style={[styles.emptySubtext, { color: theme.subtleText }] }>
            Start adding {activeTab} to your favorites to see them here
          </Text>
        </View>
      ) : (
        <FlatList
          data={currentData}
          renderItem={renderItem()}
          keyExtractor={item => item.id.toString()}
          contentContainerStyle={styles.listContent}
        />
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
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  tabsContainer: {
    borderBottomWidth: 1,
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
  },
  tabLabel: {
    marginLeft: 8,
    fontSize: 14,
  },
  tabLabelActive: {
    fontWeight: '600',
    fontWeight: '600',
  },
  listContent: {
    padding: 15,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
  },
  logo: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 15,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  subtext: {
    fontSize: 12,
  },
  favoriteButton: {
    padding: 5,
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

export default FavoritesScreen;

