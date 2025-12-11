import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState, useCallback } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Colors } from '../../src/constants/Colors';
import { useTheme } from '../../src/context/ThemeContext';
import { useAuth } from '../../src/context/AuthContext';
import {
  getNotificationSettings,
  saveNotificationSettings,
  requestNotificationPermissions,
  getUserNotifications,
  subscribeToUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from '../../src/services/notificationService';

const NotificationsScreen = () => {
  const router = useRouter();
  const { theme } = useTheme();
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const [settings, setSettings] = useState({
    matchReminders: true,
    scoreUpdates: true,
    leagueUpdates: false,
    favoriteTeamUpdates: true,
    predictionReminders: true,
  });

  useEffect(() => {
    loadSettings();
    // Only request permissions if notifications are supported
    // This will gracefully fail in Expo Go (silently)
    requestNotificationPermissions().catch(() => {
      // Silently handle - notifications not available in Expo Go
    });

    if (user) {
      loadNotifications();
      // Subscribe to real-time updates
      const unsubscribe = subscribeToUserNotifications(
        user.uid,
        (result) => {
          if (result.success) {
            setNotifications(result.notifications);
            setLoading(false);
            setError(null);
          } else {
            setError(result.error);
            setLoading(false);
          }
        }
      );

      return () => {
        if (unsubscribe) {
          unsubscribe();
        }
      };
    } else {
      setNotifications([]);
      setLoading(false);
    }
  }, [user]);

  const loadNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const result = await getUserNotifications(user.uid);
      if (result.success) {
        setNotifications(result.notifications);
      } else {
        setError(result.error);
        setNotifications([]);
      }
    } catch (err) {
      console.error('Error loading notifications:', err);
      setError(err.message);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadNotifications();
    setRefreshing(false);
  }, [loadNotifications]);

  const loadSettings = async () => {
    const savedSettings = await getNotificationSettings();
    setSettings(savedSettings);
  };

  const updateSetting = async (key, value) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    await saveNotificationSettings(newSettings);
  };

  const formatTime = (date) => {
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'match':
        return 'football-outline';
      case 'score':
        return 'trophy-outline';
      case 'league':
        return 'trophy-outline';
      default:
        return 'notifications-outline';
    }
  };

  const markAsRead = async (id) => {
    // Optimistically update UI
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, read: true } : n))
    );

    // Update in Firebase
    try {
      await markNotificationAsRead(id);
    } catch (error) {
      console.error('Error marking notification as read:', error);
      // Revert optimistic update on error
      setNotifications(prev =>
        prev.map(n => (n.id === id ? { ...n, read: false } : n))
      );
    }
  };

  const handleMarkAllAsRead = async () => {
    if (!user) return;

    // Optimistically update UI
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));

    // Update in Firebase
    try {
      await markAllNotificationsAsRead(user.uid);
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      // Reload notifications on error
      await loadNotifications();
    }
  };

  const renderNotificationItem = ({ item }) => (
    <TouchableOpacity
      style={[
        styles.notificationItem,
        { backgroundColor: theme.cardBackground },
        !item.read && { backgroundColor: theme.background === Colors.light.background ? '#f0f7ff' : '#1a1a2e' }
      ]}
      onPress={() => markAsRead(item.id)}
    >
      <View style={[styles.notificationIcon, { backgroundColor: theme.background }]}>
        <Ionicons
          name={getNotificationIcon(item.type)}
          size={24}
          color={theme.primary}
        />
      </View>
      <View style={styles.notificationContent}>
        <Text style={[styles.notificationTitle, { color: theme.text }]}>{item.title}</Text>
        <Text style={[styles.notificationMessage, { color: theme.subtleText }]}>{item.message}</Text>
        <Text style={[styles.notificationTime, { color: theme.subtleText }]}>{formatTime(item.time)}</Text>
      </View>
      {!item.read && <View style={[styles.unreadDot, { backgroundColor: theme.primary }]} />}
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.cardBackground }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>Notifications</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Notification Settings */}
        <View style={[styles.settingsSection, { backgroundColor: theme.cardBackground }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Notification Settings</Text>
          
          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <Ionicons name="football-outline" size={20} color={theme.primary} />
              <Text style={[styles.settingLabel, { color: theme.text }]}>Match Reminders</Text>
            </View>
            <Switch
              value={settings.matchReminders}
              onValueChange={(value) => updateSetting('matchReminders', value)}
              trackColor={{ false: theme.inputBorder, true: theme.primary }}
            />
          </View>

          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <Ionicons name="trophy-outline" size={20} color={theme.primary} />
              <Text style={[styles.settingLabel, { color: theme.text }]}>Score Updates</Text>
            </View>
            <Switch
              value={settings.scoreUpdates}
              onValueChange={(value) => updateSetting('scoreUpdates', value)}
              trackColor={{ false: theme.inputBorder, true: theme.primary }}
            />
          </View>

          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <Ionicons name="trophy-outline" size={20} color={theme.primary} />
              <Text style={[styles.settingLabel, { color: theme.text }]}>League Updates</Text>
            </View>
            <Switch
              value={settings.leagueUpdates}
              onValueChange={(value) => updateSetting('leagueUpdates', value)}
              trackColor={{ false: theme.inputBorder, true: theme.primary }}
            />
          </View>

          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <Ionicons name="heart-outline" size={20} color={theme.primary} />
              <Text style={[styles.settingLabel, { color: theme.text }]}>Favorite Team Updates</Text>
            </View>
            <Switch
              value={settings.favoriteTeamUpdates}
              onValueChange={(value) => updateSetting('favoriteTeamUpdates', value)}
              trackColor={{ false: theme.inputBorder, true: theme.primary }}
            />
          </View>

          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <Ionicons name="stats-chart-outline" size={20} color={theme.primary} />
              <Text style={[styles.settingLabel, { color: theme.text }]}>Prediction Reminders</Text>
            </View>
            <Switch
              value={settings.predictionReminders}
              onValueChange={(value) => updateSetting('predictionReminders', value)}
              trackColor={{ false: theme.inputBorder, true: theme.primary }}
            />
          </View>
        </View>

        {/* Notifications List */}
        <View style={styles.notificationsSection}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Recent Notifications</Text>
            {notifications.some(n => !n.read) && (
              <TouchableOpacity onPress={handleMarkAllAsRead}>
                <Text style={[styles.markAllReadText, { color: theme.primary }]}>Mark all as read</Text>
              </TouchableOpacity>
            )}
          </View>
          {loading && !refreshing ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.primary} />
              <Text style={[styles.loadingText, { color: theme.subtleText }]}>Loading notifications...</Text>
            </View>
          ) : error ? (
            <View style={styles.errorContainer}>
              <Ionicons name="alert-circle-outline" size={48} color="#ff4444" />
              <Text style={[styles.errorText, { color: '#ff4444' }]}>{error}</Text>
              <TouchableOpacity style={styles.retryButton} onPress={loadNotifications}>
                <Text style={styles.retryButtonText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : !user ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="person-outline" size={64} color={theme.subtleText} />
              <Text style={[styles.emptyText, { color: theme.text }]}>Sign in to see notifications</Text>
            </View>
          ) : notifications.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="notifications-outline" size={64} color={theme.subtleText} />
              <Text style={[styles.emptyText, { color: theme.text }]}>No notifications</Text>
              <Text style={[styles.emptySubtext, { color: theme.subtleText }]}>
                You'll see match updates, reminders, and more here
              </Text>
            </View>
          ) : (
            <FlatList
              data={notifications}
              renderItem={renderNotificationItem}
              keyExtractor={item => item.id}
              scrollEnabled={false}
            />
          )}
        </View>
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
  settingsSection: {
    margin: 15,
    borderRadius: 10,
    padding: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingLabel: {
    marginLeft: 10,
    fontSize: 14,
  },
  notificationsSection: {
    padding: 15,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  markAllReadText: {
    fontSize: 14,
    fontWeight: '600',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  errorContainer: {
    padding: 40,
    alignItems: 'center',
  },
  errorText: {
    marginTop: 16,
    fontSize: 14,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 20,
    backgroundColor: Colors.light.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  notificationItem: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
  },
  notificationIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  notificationContent: {
    flex: 1,
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  notificationMessage: {
    fontSize: 14,
    marginBottom: 4,
  },
  notificationTime: {
    fontSize: 12,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 10,
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    marginTop: 15,
    fontWeight: '600',
  },
  emptySubtext: {
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
});

export default NotificationsScreen;

