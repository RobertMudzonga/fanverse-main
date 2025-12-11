import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '../../src/context/ThemeContext';

const PrivacyPolicyScreen = () => {
  const router = useRouter();
  const { theme } = useTheme();

  return (
    <View style={[styles.container, { backgroundColor: theme.background }] }>
      <View style={[styles.header, { backgroundColor: theme.cardBackground, borderBottomColor: theme.border }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: theme.text }]}>Privacy Policy</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.heading, { color: theme.text }]}>Fanverse Privacy Policy</Text>
        <Text style={[styles.meta, { color: theme.subtleText }]}>Effective Date: 3 December 2025</Text>

        <Text style={[styles.paragraph, { color: theme.text }]}>Fanverse (“we,” “our,” or “us”) is committed to protecting your privacy. This Privacy Policy explains what information we collect, how we use it, and the choices you have when using the Fanverse Sports app (“the App”).</Text>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>1. Information We Collect</Text>
        <Text style={[styles.subHeading, { color: theme.text }]}>1.1. Personal Information</Text>
        <Text style={[styles.paragraph, { color: theme.text }]}>Email Address: Required to create an account, manage your profile, and enable features such as chat, predictions, and personalized updates.</Text>

        <Text style={[styles.subHeading, { color: theme.text }]}>1.2. Usage Data</Text>
        <Text style={[styles.paragraph, { color: theme.text }]}>We automatically collect anonymous usage analytics, including app interactions (screens opened, features used), crash reports, performance data, and engagement patterns. This information helps us improve performance and understand fan behavior.</Text>

        <Text style={[styles.subHeading, { color: theme.text }]}>1.3. Device Information</Text>
        <Text style={[styles.paragraph, { color: theme.text }]}>We collect technical details such as device model, operating system version, app version, and network information (non-personal).</Text>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>2. How We Use Your Information</Text>
        <Text style={[styles.paragraph, { color: theme.text }]}>We use collected information to provide core app features (chat, predictions, live updates), improve app performance, analyze fan behavior, communicate updates, and maintain security.</Text>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>3. Sharing of Information</Text>
        <Text style={[styles.subHeading, { color: theme.text }]}>3.1. We Do Not Sell Personal Data</Text>
        <Text style={[styles.paragraph, { color: theme.text }]}>We do not sell, rent, or share personally identifiable information (like your email) with external parties.</Text>

        <Text style={[styles.subHeading, { color: theme.text }]}>3.2. Sharing Anonymized Insights</Text>
        <Text style={[styles.paragraph, { color: theme.text }]}>We may generate aggregated, anonymized insights based on fan engagement and usage patterns. These insights do not contain personal identifiers and may be shared with football clubs, analysts, brands, or leagues.</Text>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>4. Data Security</Text>
        <Text style={[styles.paragraph, { color: theme.text }]}>We take data protection seriously: all data is encrypted in transit using HTTPS/SSL, personal data is securely stored on Firebase/Google Cloud servers, and access is restricted and monitored. Despite these efforts, no platform can guarantee 100% security.</Text>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>5. Children’s Privacy</Text>
        <Text style={[styles.paragraph, { color: theme.text }]}>Fanverse is not intended for children under 12 years old. We do not knowingly collect personal information from children under 12. If we become aware of such data, it will be deleted immediately.</Text>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>6. Your Rights & Choices</Text>
        <Text style={[styles.paragraph, { color: theme.text }]}>You may delete your account at any time, request clarification about how your data is used, or opt out of non-essential communications.</Text>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>7. Changes to This Policy</Text>
        <Text style={[styles.paragraph, { color: theme.text }]}>We may update this Privacy Policy from time to time. When we do, we will update the effective date, notify users when required, and publish the new policy within the app.</Text>

        <Text style={[styles.sectionTitle, { color: theme.text }]}>8. Contact Us</Text>
        <Text style={[styles.paragraph, { color: theme.text }]}>If you have questions or concerns about this Privacy Policy, please contact: fanverse.inquiry@gmail.com</Text>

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
  subHeading: { fontSize: 13, fontWeight: '600', marginBottom: 6 },
  paragraph: { fontSize: 14, lineHeight: 20, marginBottom: 8 },
});

export default PrivacyPolicyScreen;
