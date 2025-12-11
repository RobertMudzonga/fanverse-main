// src/components/LiveMatches.js

import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Image, TouchableOpacity } from 'react-native';
import { fetchMatchesFromApi } from '../services/footballApi';
import { Colors } from '../constants/Colors'; // Assuming you have the Colors constant with light.primary

const LiveMatches = () => {
  const [matches, setMatches] = useState({ live: [], upcoming: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const getMatches = async () => {
      const matchData = await fetchMatchesFromApi();
      setMatches(matchData);
      setLoading(false);
    };
    getMatches();
  }, []);
  
  const renderMatchItem = ({ item }) => (
    <View style={styles.matchCard}>
      <View style={styles.matchHeader}>
        {item.status === 'FT' ? (
          <Text style={styles.liveBadge}>FT</Text>
        ) : (
          <Text style={styles.liveBadge}>LIVE</Text>
        )}
        <Text style={styles.leagueName}>{item.leagueName}</Text>
      </View>
      
      <View style={styles.matchDetails}>
        <View style={styles.team}>
          <Image source={{ uri: item.homeTeamLogo }} style={styles.teamLogo} />
          <Text style={styles.teamName}>{item.homeTeam}</Text>
        </View>

        <View style={styles.scoreSection}>
          <Text style={styles.score}>{item.homeScore} - {item.awayScore}</Text>
          <Text style={styles.matchTime}>{item.time}'</Text>
        </View>

        <View style={styles.team}>
          <Image source={{ uri: item.awayTeamLogo }} style={styles.teamLogo} />
          <Text style={styles.teamName}>{item.awayTeam}</Text>
        </View>
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.joinChatButton}>
          <Text style={styles.joinChatButtonText}>Join Chat</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.predictButton}>
          <Text style={styles.predictButtonText}>Predict</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Live Matches</Text>
        <TouchableOpacity>
          <Text style={styles.viewAllText}>View All</Text>
        </TouchableOpacity>
      </View>
      {loading ? (
        <Text style={styles.placeholderText}>Loading live matches...</Text>
      ) : matches.live.length > 0 ? (
        <FlatList
          data={matches.live}
          renderItem={renderMatchItem}
          keyExtractor={item => item.id}
          horizontal={true}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.listContainer}
        />
      ) : (
        <Text style={styles.placeholderText}>No live matches currently.</Text>
      )}

      {/* Upcoming Matches section can be added here with similar styling */}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 10,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    marginBottom: 10,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  viewAllText: {
    color: Colors.light.primary,
  },
  listContainer: {
    paddingHorizontal: 15,
  },
  matchCard: {
    backgroundColor: Colors.light.primary,
    borderRadius: 10,
    padding: 15,
    width: 300,
    marginRight: 15,
  },
  matchHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  liveBadge: {
    backgroundColor: '#dc3545', // Red for live
    color: '#fff',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    marginRight: 8,
    fontSize: 12,
  },
  leagueName: {
    color: '#fff',
    fontWeight: 'bold',
  },
  matchDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  team: {
    alignItems: 'center',
    flex: 1,
  },
  teamLogo: {
    width: 50,
    height: 50,
    resizeMode: 'contain',
  },
  teamName: {
    color: '#fff',
    marginTop: 5,
    textAlign: 'center',
  },
  scoreSection: {
    alignItems: 'center',
    flex: 1,
  },
  score: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#fff',
  },
  matchTime: {
    color: '#fff',
    fontSize: 14,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 15,
  },
  joinChatButton: {
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  joinChatButtonText: {
    color: Colors.light.primary,
    fontWeight: 'bold',
  },
  predictButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  predictButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  placeholderText: {
    textAlign: 'center',
    color: '#888',
    padding: 20,
  },
});

export default LiveMatches;