// src/components/SportsSelector.js
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { getAvailableSports } from '../services/sportsApi';

const SportsSelector = ({ selectedSport, onSportChange }) => {
  const { theme } = useTheme();
  const sports = getAvailableSports();

  return (
    <View style={[styles.container, { backgroundColor: theme.cardBackground, borderBottomColor: theme.inputBorder }]}>
      <Text style={[styles.title, { color: theme.text }]}>Select Sport</Text>
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {sports.map((sport) => (
          <TouchableOpacity
            key={sport.key}
            style={[
              styles.sportButton,
              { 
                backgroundColor: selectedSport === sport.key ? theme.primary : theme.subtleBackground,
                borderColor: selectedSport === sport.key ? theme.primary : theme.border,
              },
            ]}
            onPress={() => onSportChange(sport.key)}
          >
            <Text style={styles.sportIcon}>{sport.icon}</Text>
            <Text
              style={[
                styles.sportName,
                { color: selectedSport === sport.key ? '#fff' : theme.text },
              ]}
            >
              {sport.name}
            </Text>
            {sport.dailyLimit >= 1000 && (
              <Text style={[styles.proBadge, { color: theme.primary }]}>PRO</Text>
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: 15,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    marginLeft: 5,
  },
  scrollContent: {
    paddingHorizontal: 5,
  },
  sportButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginHorizontal: 6,
    minWidth: 90,
    borderWidth: 2,
  },
  sportIcon: {
    fontSize: 20,
    marginBottom: 4,
  },
  sportName: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  proBadge: {
    fontSize: 8,
    fontWeight: 'bold',
    marginTop: 2,
  },
});

export default SportsSelector;

