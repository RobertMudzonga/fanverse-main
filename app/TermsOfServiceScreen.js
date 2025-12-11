import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '../src/context/ThemeContext';

const TermsOfServiceScreen = () => {
  const router = useRouter();
  const { theme } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.background }] }>
      <View style={[styles.header, { backgroundColor: theme.cardBackground, borderBottomColor: theme.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.text }]}>Terms of Service</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.heading, { color: theme.text }]}>Terms of Service</Text>
        <Text style={[styles.meta, { color: theme.subtleText }]}>Effective Date: 3 December 2025</Text>

        <Text style={[styles.paragraph, { color: theme.text }]}>[The full Terms of Service content goes here. See `TERMS_OF_SERVICE.md` in the repository root for the canonical text.]</Text>

      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backButton: { padding: 6 },
  title: { fontSize: 16, fontWeight: '700' },
  placeholder: { width: 34 },
  content: { padding: 16, paddingBottom: 40 },
  heading: { fontSize: 18, fontWeight: '800', marginBottom: 8 },
  meta: { fontSize: 12, marginBottom: 12 },
  paragraph: { fontSize: 14, lineHeight: 20, marginBottom: 8 },
});

export default TermsOfServiceScreen;
