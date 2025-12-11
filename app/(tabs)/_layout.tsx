// app/(tabs)/_layout.tsx

import { Ionicons } from '@expo/vector-icons';
import { Tabs, useRouter } from 'expo-router';
import React, { useState, useEffect } from 'react';
import { StyleSheet, TouchableOpacity, View, Image, Text } from 'react-native';
import { useAuth } from '../../src/context/AuthContext';
import { useTheme } from '../../src/context/ThemeContext';
import AuthModal from '../../src/components/AuthModal';
import { subscribeToUnreadCount } from '../../src/services/unreadChatService';

export default function TabLayout() {
  const { user, isGuest } = useAuth();
  const { theme } = useTheme();
  const router = useRouter();
  const [authModalVisible, setAuthModalVisible] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const handleProfilePress = () => {
    if (isGuest || !user) {
      setAuthModalVisible(true);
    } else {
      router.push('/(tabs)/ProfileScreen');
    }
  };

  // Subscribe to unread message count
  useEffect(() => {
    if (isGuest || !user) {
      setUnreadCount(0);
      return;
    }

    const unsubscribe = subscribeToUnreadCount(user.uid, ({ success, count }) => {
      if (success) {
        setUnreadCount(count || 0);
      }
    });

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [user, isGuest]);

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: true,
          tabBarActiveTintColor: theme.primary,
          tabBarInactiveTintColor: theme.subtleText,
          tabBarStyle: [styles.tabBar, { backgroundColor: theme.cardBackground, borderTopColor: theme.border }],
          tabBarLabelStyle: styles.tabBarLabel,
          headerStyle: { backgroundColor: theme.cardBackground },
          headerTintColor: theme.text,
          headerRight: () => (
            <View style={{ flexDirection: 'row', marginRight: 15, alignItems: 'center' }}>
              <TouchableOpacity
                style={{ marginRight: 15 }}
                onPress={() => router.push('/(tabs)/AddBlogPostScreen')}
              >
                <Ionicons name="create-outline" size={24} color={theme.text} />
              </TouchableOpacity>
              <TouchableOpacity
                style={{ marginRight: 15 }}
                onPress={() => router.push('/(tabs)/SearchScreen')}
              >
                <Ionicons name="search-outline" size={24} color={theme.text} />
              </TouchableOpacity>
              <TouchableOpacity
                style={{ marginRight: 15 }}
                onPress={() => router.push('/(tabs)/NotificationsScreen')}
              >
                <Ionicons name="notifications-outline" size={24} color={theme.text} />
              </TouchableOpacity>
              <TouchableOpacity onPress={handleProfilePress}>
                {user && !isGuest ? (
                  <Image
                    source={{ uri: user.photoURL || 'https://cdn-icons-png.flaticon.com/512/149/149071.png' }}
                    style={[styles.profileAvatar, { borderColor: theme.border }]}
                  />
                ) : (
                  <Ionicons name="person-outline" size={24} color={theme.text} />
                )}
              </TouchableOpacity>
            </View>
          ),
        }}
      >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          headerTitle: 'Fanverse Sports',
          tabBarIcon: ({ color }) => <Ionicons name="home-outline" color={color} size={24} />,
        }}
      />
      <Tabs.Screen
        name="MatchesScreen"
        options={{
          title: 'Matches',
          headerTitle: 'Matches',
          tabBarIcon: ({ color }) => <Ionicons name="football-outline" color={color} size={24} />,
        }}
      />
      <Tabs.Screen
        name="ChatsScreen"
        options={{
          title: 'Chats',
          headerTitle: 'Chats',
          tabBarIcon: ({ color }) => (
            <View style={styles.iconContainer}>
              <Ionicons name="chatbubbles-outline" color={color} size={24} />
              {unreadCount > 0 && (
                <View style={[styles.badge, { backgroundColor: theme.error }]}>
                  <Text style={styles.badgeText}>
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </Text>
                </View>
              )}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="Predict"
        options={{
          title: 'Predict',
          headerTitle: 'Predict',
          tabBarIcon: ({ color }) => <Ionicons name="stats-chart-outline" color={color} size={24} />,
        }}
      />
      <Tabs.Screen
        name="NewsScreen"
        options={{
          href: null, // Hide NewsScreen from tab bar
        }}
      />
      
      {/* Hide ProfileScreen from tab bar - accessible via header icon */}
      <Tabs.Screen
        name="ProfileScreen"
        options={{
          href: null, // Hide from tab bar
        }}
      />
      
      {/* Hide the following screens from the tab bar navigation */}
      <Tabs.Screen
        name="BlogScreen"
        options={{
          href: null, // This hides the screen from the tab bar
        }}
      />
      <Tabs.Screen
        name="BlogDetailScreen"
        options={{
          href: null, // Hides the BlogDetailScreen from the tab bar
        }}
      />
      <Tabs.Screen
        name="AddBlogPostScreen"
        options={{
          href: null, // Hides the AddBlogPostScreen from the tab bar
        }}
      />
      <Tabs.Screen
        name="+not-found"
        options={{
          href: null, // Hides the not-found page from the tab bar
        }}
      />
      <Tabs.Screen
        name="MatchChatScreen"
        options={{
          href: null, // Hides the MatchChatScreen from the tab bar
        }}
      />

      {/* Hide policy screens from the tab bar */}
      <Tabs.Screen
        name="PrivacyPolicyScreen"
        options={{
          href: null, // Hide PrivacyPolicyScreen from the tab bar
        }}
      />
      <Tabs.Screen
        name="TermsOfServiceScreen"
        options={{
          href: null, // Hide TermsOfServiceScreen from the tab bar
        }}
      />

      <Tabs.Screen
        name="LeagueMatchesScreen"
        options={{
          href: null, // Hides the LeagueMatchesScreen from the tab bar
        }}
      />
      <Tabs.Screen
        name="NewsDetailScreen"
        options={{
          href: null, // Hides the NewsDetailScreen from the tab bar
        }}
      />
      <Tabs.Screen
        name="MatchDetailScreen"
        options={{
          href: null, // Hides the MatchDetailScreen from the tab bar
        }}
      />
      <Tabs.Screen
        name="StandingsScreen"
        options={{
          href: null, // Hides the StandingsScreen from the tab bar
        }}
      />
      <Tabs.Screen
        name="TeamDetailScreen"
        options={{
          href: null, // Hides the TeamDetailScreen from the tab bar
        }}
      />
      <Tabs.Screen
        name="PlayerDetailScreen"
        options={{
          href: null, // Hides the PlayerDetailScreen from the tab bar
        }}
      />
      <Tabs.Screen
        name="TopScorersScreen"
        options={{
          href: null, // Hides the TopScorersScreen from the tab bar
        }}
      />
      <Tabs.Screen
        name="SearchScreen"
        options={{
          href: null, // Hides the SearchScreen from the tab bar
        }}
      />
      <Tabs.Screen
        name="FavoritesScreen"
        options={{
          href: null, // Hides the FavoritesScreen from the tab bar
        }}
      />
      <Tabs.Screen
        name="NotificationsScreen"
        options={{
          href: null, // Hides the NotificationsScreen from the tab bar
        }}
      />
      <Tabs.Screen
        name="SettingsScreen"
        options={{
          href: null, // Hides the SettingsScreen from the tab bar
        }}
      />
      <Tabs.Screen
        name="LeaguesScreen"
        options={{
          href: null, // Hides the LeaguesScreen from the tab bar
        }}
      />
      <Tabs.Screen
        name="PredictionHistoryScreen"
        options={{
          href: null, // Hides the PredictionHistoryScreen from the tab bar
        }}
      />
      
      {/* Hide SignInScreen and SignUpScreen from tab bar */}
      <Tabs.Screen
        name="SignInScreen"
        options={{
          href: null,
        }}
      />
      <Tabs.Screen
        name="SignUpScreen"
        options={{
          href: null,
        }}
      />
    </Tabs>

    <AuthModal visible={authModalVisible} onClose={() => setAuthModalVisible(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    height: 60,
    paddingTop: 5,
    paddingBottom: 5,
    borderTopWidth: 1,
    // Removed position and bottom to allow natural flow
  },
  tabBarLabel: {
    fontSize: 12,
  },
  profileAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
  },
  iconContainer: {
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -6,
    right: -8,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: '#fff',
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
});