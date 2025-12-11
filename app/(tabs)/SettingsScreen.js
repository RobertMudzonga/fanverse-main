import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Colors } from '../../src/constants/Colors';
import { useAuth } from '../../src/context/AuthContext';
import { useTheme } from '../../src/context/ThemeContext';

const SettingsScreen = () => {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { isDarkMode, toggleTheme, theme, themeMode, setThemeModePreference } = useTheme();
  const [settings, setSettings] = useState({
    notifications: true,
    soundEffects: true,
    dataSaver: false,
    autoRefresh: true,
  });

  const handleSignOut = async () => {
    try {
      await signOut();
      router.replace('/(tabs)/index');
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  const settingsSections = [
    {
      title: 'Appearance',
      items: [
        {
          icon: 'phone-portrait-outline',
          label: 'Match System Settings',
          type: 'switch',
          value: themeMode === 'system',
          onValueChange: (value) => {
            setThemeModePreference(value ? 'system' : (isDarkMode ? 'dark' : 'light'));
          },
        },
        {
          icon: 'moon-outline',
          label: 'Dark Mode',
          type: 'switch',
          value: isDarkMode,
          onValueChange: toggleTheme,
          disabled: themeMode === 'system',
        },
      ],
    },
    {
      title: 'Notifications',
      items: [
        {
          icon: 'notifications-outline',
          label: 'Push Notifications',
          type: 'switch',
          value: settings.notifications,
          onValueChange: (value) =>
            setSettings(prev => ({ ...prev, notifications: value })),
        },
        {
          icon: 'volume-high-outline',
          label: 'Sound Effects',
          type: 'switch',
          value: settings.soundEffects,
          onValueChange: (value) =>
            setSettings(prev => ({ ...prev, soundEffects: value })),
        },
        {
          icon: 'settings-outline',
          label: 'Notification Settings',
          type: 'navigate',
          onPress: () => router.push('/(tabs)/NotificationsScreen'),
        },
      ],
    },
    {
      title: 'Data & Storage',
      items: [
        {
          icon: 'cloud-download-outline',
          label: 'Data Saver Mode',
          type: 'switch',
          value: settings.dataSaver,
          onValueChange: (value) =>
            setSettings(prev => ({ ...prev, dataSaver: value })),
        },
        {
          icon: 'refresh-outline',
          label: 'Auto Refresh',
          type: 'switch',
          value: settings.autoRefresh,
          onValueChange: (value) =>
            setSettings(prev => ({ ...prev, autoRefresh: value })),
        },
        {
          icon: 'trash-outline',
          label: 'Clear Cache',
          type: 'action',
          onPress: () => {
            // TODO: Implement cache clearing
            alert('Cache cleared');
          },
        },
      ],
    },
    {
      title: 'About',
      items: [
        {
          icon: 'information-circle-outline',
          label: 'App Version',
          type: 'text',
          value: '1.0.0',
        },
        {
          icon: 'document-text-outline',
          label: 'Terms of Service',
          type: 'navigate',
          onPress: () => {
            router.push('/TermsOfServiceScreen');
          },
        },
        {
          icon: 'shield-checkmark-outline',
          label: 'Privacy Policy',
          type: 'navigate',
          onPress: () => {
            router.push('/PrivacyPolicyScreen');
          },
        },
      ],
    },
  ];

  const renderSettingItem = (item) => {
    if (item.type === 'switch') {
      return (
        <View style={[styles.settingItem, item.disabled && { opacity: 0.5 }]}>
          <View style={styles.settingInfo}>
            <Ionicons name={item.icon} size={20} color={theme.primary} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.settingLabel, { color: theme.text }]}>{item.label}</Text>
              {item.disabled && (
                <Text style={[styles.settingSubtext, { color: theme.subtleText }]}>
                  Enable to customize manually
                </Text>
              )}
            </View>
          </View>
          <Switch
            value={item.value}
            onValueChange={item.onValueChange}
            disabled={item.disabled}
            trackColor={{ false: theme.inputBorder, true: theme.primary }}
          />
        </View>
      );
    }

    if (item.type === 'text') {
      return (
        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Ionicons name={item.icon} size={20} color={theme.primary} />
            <Text style={[styles.settingLabel, { color: theme.text }]}>{item.label}</Text>
          </View>
          <Text style={[styles.settingValue, { color: theme.subtleText }]}>{item.value}</Text>
        </View>
      );
    }

    return (
      <TouchableOpacity style={styles.settingItem} onPress={item.onPress}>
        <View style={styles.settingInfo}>
          <Ionicons name={item.icon} size={20} color={theme.primary} />
          <Text style={[styles.settingLabel, { color: theme.text }]}>{item.label}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={theme.subtleText} />
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.cardBackground }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Settings</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content}>
        {settingsSections.map((section, sectionIndex) => (
          <View key={sectionIndex} style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.subtleText }]}>{section.title}</Text>
            <View style={[styles.sectionContent, { backgroundColor: theme.cardBackground }]}>
              {section.items.map((item, itemIndex) => (
                <View key={itemIndex}>
                  {renderSettingItem(item)}
                  {itemIndex < section.items.length - 1 && (
                    <View style={[styles.separator, { backgroundColor: theme.inputBorder }]} />
                  )}
                </View>
              ))}
            </View>
          </View>
        ))}

        {/* Sign Out Button */}
        {user && (
          <TouchableOpacity style={[styles.signOutButton, { backgroundColor: theme.cardBackground }]} onPress={handleSignOut}>
            <Ionicons name="log-out-outline" size={20} color={theme.error} />
            <Text style={[styles.signOutText, { color: theme.error }]}>Sign Out</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    color: Colors.light.text,
    marginHorizontal: 10,
    textAlign: 'center',
  },
  placeholder: {
    width: 34,
  },
  content: {
    flex: 1,
  },
  section: {
    marginTop: 20,
    marginHorizontal: 15,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.light.subtleText,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  sectionContent: {
    borderRadius: 10,
    overflow: 'hidden',
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingLabel: {
    marginLeft: 10,
    fontSize: 16,
    color: Colors.light.text,
  },
  settingSubtext: {
    marginLeft: 10,
    marginTop: 2,
    fontSize: 12,
  },
  settingValue: {
    fontSize: 14,
    color: Colors.light.subtleText,
  },
  separator: {
    height: 1,
    marginLeft: 45,
  },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    padding: 15,
    margin: 15,
    marginTop: 30,
  },
  signOutText: {
    marginLeft: 10,
    fontSize: 16,
    fontWeight: '600',
    color: '#dc3545',
  },
});

export default SettingsScreen;

