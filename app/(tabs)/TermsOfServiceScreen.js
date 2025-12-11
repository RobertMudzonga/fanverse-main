import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/context/ThemeContext';

const TermsOfServiceScreen = () => {
  const router = useRouter();
  const { theme } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.cardBackground, borderBottomColor: theme.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.text }]}>Terms of Service</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.heading, { color: theme.text }]}>✅ Terms of Service — Fanverse Sports</Text>
        <Text style={[styles.meta, { color: theme.subtleText }]}>Effective Date: 3 December 2025</Text>
        <Text style={[styles.meta, { color: theme.subtleText }]}>Last Updated: 3 December 2025</Text>

        <Text style={[styles.paragraph, { color: theme.text }]}>
          These Terms of Service (“Terms”) govern your use of the Fanverse Sports app (“Fanverse,” “we,” “our,” or “us”). By using the app, you agree to these Terms.
        </Text>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>1. Use of the App</Text>
        <Text style={[styles.paragraph, { color: theme.text }]}>
          Fanverse provides:
        </Text>
        <Text style={[styles.listItem, { color: theme.text }]}>• Live scores and updates</Text>
        <Text style={[styles.listItem, { color: theme.text }]}>• Chat rooms and fan communities</Text>
        <Text style={[styles.listItem, { color: theme.text }]}>• Predictions and reactions</Text>
        <Text style={[styles.listItem, { color: theme.text }]}>• Sports content and news</Text>
        <Text style={[styles.paragraph, { color: theme.text }]}>You agree to use the app responsibly and follow all community rules.</Text>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>2. Account Responsibilities</Text>
        <Text style={[styles.paragraph, { color: theme.text }]}>You agree to:</Text>
        <Text style={[styles.listItem, { color: theme.text }]}>• Provide accurate information</Text>
        <Text style={[styles.listItem, { color: theme.text }]}>• Keep your account secure</Text>
        <Text style={[styles.listItem, { color: theme.text }]}>• Not impersonate others</Text>
        <Text style={[styles.listItem, { color: theme.text }]}>• Not engage in harmful, abusive, or illegal activities</Text>
        <Text style={[styles.paragraph, { color: theme.text }]}>We may suspend accounts that violate these rules.</Text>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>3. User Content</Text>
        <Text style={[styles.paragraph, { color: theme.text }]}>You are responsible for anything you post, including messages, comments, predictions, and media. You agree not to share harmful, offensive, or illegal content. Fanverse may remove content that violates community standards.</Text>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>4. Prohibited Activities</Text>
        <Text style={[styles.paragraph, { color: theme.text }]}>You may NOT:</Text>
        <Text style={[styles.listItem, { color: theme.text }]}>• Harass or threaten others</Text>
        <Text style={[styles.listItem, { color: theme.text }]}>• Spread misinformation or spam</Text>
        <Text style={[styles.listItem, { color: theme.text }]}>• Attempt to hack or disrupt the app</Text>
        <Text style={[styles.listItem, { color: theme.text }]}>• Use bots or automation</Text>
        <Text style={[styles.listItem, { color: theme.text }]}>• Promote gambling or harmful content</Text>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>5. Intellectual Property</Text>
        <Text style={[styles.paragraph, { color: theme.text }]}>All Fanverse designs, branding, logos, and features are owned by Fanverse. You may not copy or distribute the app’s content without permission.</Text>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>6. Service Availability</Text>
        <Text style={[styles.paragraph, { color: theme.text }]}>Fanverse may experience maintenance periods, updates, and unplanned outages. We do not guarantee uninterrupted service.</Text>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>7. Disclaimer</Text>
        <Text style={[styles.paragraph, { color: theme.text }]}>Fanverse provides content for informational and entertainment purposes only. We are not responsible for errors in scores, stats, or content from external APIs.</Text>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>8. Account Termination</Text>
        <Text style={[styles.paragraph, { color: theme.text }]}>We may suspend or terminate accounts that break the Terms, abuse the app, or harm the community. Users can delete their accounts at any time.</Text>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>9. Limitation of Liability</Text>
        <Text style={[styles.paragraph, { color: theme.text }]}>Fanverse is not liable for data loss, app malfunction, third-party content, or user posts or actions. Use the app at your own discretion.</Text>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>10. Contact Us</Text>
        <Text style={[styles.paragraph, { color: theme.text }]}>For questions about these Terms:</Text>
        <Text style={[styles.paragraph, { color: theme.text }]}>Email: fanverse.inquiry@gmail.com</Text>
        <Text style={[styles.paragraph, { color: theme.text }]}>Subject: “Terms of Service Inquiry”</Text>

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
  sectionTitle: { fontSize: 14, fontWeight: '700', marginTop: 12, marginBottom: 6 },
  paragraph: { fontSize: 14, lineHeight: 20, marginBottom: 8 },
  listItem: { fontSize: 14, marginLeft: 8, marginBottom: 4 },
});

export default TermsOfServiceScreen;
