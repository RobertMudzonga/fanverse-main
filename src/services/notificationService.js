/**
 * Notification Service
 * 
 * Handles local and push notifications for the sports app
 * Currently implements local notifications structure
 * Push notifications require backend integration
 * 
 * Note: Requires expo-notifications package
 * Install with: npx expo install expo-notifications
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../config/_firebaseConfig';

// Lazy load expo-notifications to handle cases where it's not installed or not supported
let Notifications = null;
let isNotificationsSupported = false;
let hasWarnedAboutExpoGo = false; // Flag to prevent repeated warnings

try {
  // Check if we're in Expo Go (which has limited notification support)
  // In Expo Go, executionEnvironment is 'storeClient'
  const isExpoGo = Constants.executionEnvironment === 'storeClient' || 
                    Constants.appOwnership === 'expo';
  
  if (isExpoGo) {
    // Expo Go doesn't support push notifications - skip loading
    if (!hasWarnedAboutExpoGo) {
      console.log('Running in Expo Go - notifications disabled. Use a development build for full notification support.');
      hasWarnedAboutExpoGo = true;
    }
  } else {
    // Try to load notifications in development build or standalone app
    try {
      Notifications = require('expo-notifications');
      isNotificationsSupported = true;
    } catch (requireError) {
      if (!hasWarnedAboutExpoGo) {
        console.warn('expo-notifications not available:', requireError.message);
        hasWarnedAboutExpoGo = true;
      }
    }
  }
} catch (error) {
  // If Constants is not available, try to load anyway
  try {
    Notifications = require('expo-notifications');
    isNotificationsSupported = true;
  } catch (requireError) {
    if (!hasWarnedAboutExpoGo) {
      console.warn('expo-notifications not available:', requireError.message);
      hasWarnedAboutExpoGo = true;
    }
  }
}

const NOTIFICATION_SETTINGS_KEY = '@sports_app_notification_settings';

// Configure notification handler
if (Notifications && isNotificationsSupported) {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });
  } catch (error) {
    console.warn('Failed to set notification handler:', error.message);
    isNotificationsSupported = false;
  }
}

// Get notification settings
export const getNotificationSettings = async () => {
  try {
    const settings = await AsyncStorage.getItem(NOTIFICATION_SETTINGS_KEY);
    return settings ? JSON.parse(settings) : {
      matchReminders: true,
      scoreUpdates: true,
      leagueUpdates: false,
      favoriteTeamUpdates: true,
      predictionReminders: true,
    };
  } catch (error) {
    console.error('Error getting notification settings:', error);
    return {
      matchReminders: true,
      scoreUpdates: true,
      leagueUpdates: false,
      favoriteTeamUpdates: true,
      predictionReminders: true,
    };
  }
};

// Save notification settings
export const saveNotificationSettings = async (settings) => {
  try {
    await AsyncStorage.setItem(NOTIFICATION_SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    console.error('Error saving notification settings:', error);
  }
};

// Request notification permissions
export const requestNotificationPermissions = async () => {
  if (!Notifications || !isNotificationsSupported) {
    // Only warn once to avoid console spam
    if (!hasWarnedAboutExpoGo) {
      console.log('Notifications not available in Expo Go. Use a development build for full notification support.');
      hasWarnedAboutExpoGo = true;
    }
    return false;
  }
  
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    
    if (finalStatus !== 'granted') {
      console.warn('Notification permissions not granted');
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('Error requesting notification permissions:', error);
    return false;
  }
};

// Schedule match reminder notification
export const scheduleMatchReminder = async (match, minutesBefore = 15) => {
  if (!Notifications || !isNotificationsSupported) {
    // Silent fail - user already knows notifications aren't available
    return;
  }
  
  try {
    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) return;

    const matchDate = new Date(match.kickOffTime || match.date);
    const reminderTime = new Date(matchDate.getTime() - minutesBefore * 60 * 1000);
    const now = new Date();

    if (reminderTime <= now) {
      console.log('Reminder time is in the past');
      return;
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Match Starting Soon',
        body: `${match.homeTeam} vs ${match.awayTeam} starts in ${minutesBefore} minutes`,
        data: { matchId: match.id, type: 'match_reminder' },
        sound: true,
      },
      trigger: reminderTime,
    });

    console.log('Match reminder scheduled');
  } catch (error) {
    console.error('Error scheduling match reminder:', error);
  }
};

// Cancel scheduled notification
export const cancelNotification = async (notificationId) => {
  if (!Notifications || !isNotificationsSupported) return;
  
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch (error) {
    console.error('Error canceling notification:', error);
  }
};

// Cancel all notifications
export const cancelAllNotifications = async () => {
  if (!Notifications || !isNotificationsSupported) return;
  
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (error) {
    console.error('Error canceling all notifications:', error);
  }
};

// Get all scheduled notifications
export const getScheduledNotifications = async () => {
  if (!Notifications || !isNotificationsSupported) return [];
  
  try {
    return await Notifications.getAllScheduledNotificationsAsync();
  } catch (error) {
    console.error('Error getting scheduled notifications:', error);
    return [];
  }
};

// Send local notification (for testing)
export const sendLocalNotification = async (title, body, data = {}) => {
  if (!Notifications || !isNotificationsSupported) {
    // Silent fail - user already knows notifications aren't available
    return;
  }
  
  try {
    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
        sound: true,
      },
      trigger: null, // Show immediately
    });
  } catch (error) {
    console.error('Error sending local notification:', error);
  }
};

// TODO: Implement push notification registration
// This requires backend integration with FCM/APNS
// Note: Requires a development build, not supported in Expo Go
export const registerForPushNotifications = async () => {
  if (!Notifications || !isNotificationsSupported) {
    // Silent fail - user already knows notifications aren't available
    return null;
  }
  
  try {
    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) return null;

    // For Expo, get the push token
    const token = await Notifications.getExpoPushTokenAsync({
      projectId: 'your-expo-project-id', // Replace with your Expo project ID
    });

    // TODO: Send token to your backend
    // await fetch('YOUR_BACKEND_URL/api/register-push-token', {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ token: token.data, userId: userId }),
    // });

    return token.data;
  } catch (error) {
    console.error('Error registering for push notifications:', error);
    return null;
  }
};

// ==================== FIREBASE FIRESTORE NOTIFICATIONS ====================

const NOTIFICATIONS_COLLECTION = 'notifications';

/**
 * Get user notifications from Firestore
 */
export const getUserNotifications = async (userId, options = {}) => {
  try {
    const {
      limitCount = 50,
      unreadOnly = false,
    } = options;

    let q = query(
      collection(db, NOTIFICATIONS_COLLECTION),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );

    if (unreadOnly) {
      q = query(
        collection(db, NOTIFICATIONS_COLLECTION),
        where('userId', '==', userId),
        where('read', '==', false),
        orderBy('createdAt', 'desc'),
        limit(limitCount)
      );
    }

    const snapshot = await getDocs(q);
    const notifications = [];

    snapshot.forEach((doc) => {
      const data = doc.data();
      notifications.push({
        id: doc.id,
        type: data.type || 'general',
        title: data.title,
        message: data.message || data.body,
        time: data.createdAt?.toDate() || new Date(),
        read: data.read || false,
        data: data.data || {},
      });
    });

    return { success: true, notifications };
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return { success: false, notifications: [], error: error.message };
  }
};

/**
 * Subscribe to user notifications (real-time updates)
 */
export const subscribeToUserNotifications = (userId, callback, options = {}) => {
  const {
    limitCount = 50,
    unreadOnly = false,
  } = options;

  let q = query(
    collection(db, NOTIFICATIONS_COLLECTION),
    where('userId', '==', userId),
    orderBy('createdAt', 'desc'),
    limit(limitCount)
  );

  if (unreadOnly) {
    q = query(
      collection(db, NOTIFICATIONS_COLLECTION),
      where('userId', '==', userId),
      where('read', '==', false),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );
  }

  return onSnapshot(
    q,
    (snapshot) => {
      const notifications = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        notifications.push({
          id: doc.id,
          type: data.type || 'general',
          title: data.title,
          message: data.message || data.body,
          time: data.createdAt?.toDate() || new Date(),
          read: data.read || false,
          data: data.data || {},
        });
      });
      callback({ success: true, notifications });
    },
    (error) => {
      console.error('Error in notifications subscription:', error);
      callback({ success: false, notifications: [], error: error.message });
    }
  );
};

/**
 * Mark notification as read
 */
export const markNotificationAsRead = async (notificationId) => {
  try {
    const notificationRef = doc(db, NOTIFICATIONS_COLLECTION, notificationId);
    await updateDoc(notificationRef, {
      read: true,
      readAt: serverTimestamp(),
    });
    return { success: true };
  } catch (error) {
    console.error('Error marking notification as read:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Mark all notifications as read for a user
 */
export const markAllNotificationsAsRead = async (userId) => {
  try {
    const q = query(
      collection(db, NOTIFICATIONS_COLLECTION),
      where('userId', '==', userId),
      where('read', '==', false)
    );

    const snapshot = await getDocs(q);
    const batch = [];

    snapshot.forEach((doc) => {
      batch.push(
        updateDoc(doc.ref, {
          read: true,
          readAt: serverTimestamp(),
        })
      );
    });

    await Promise.all(batch);
    return { success: true };
  } catch (error) {
    console.error('Error marking all notifications as read:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Create a notification in Firestore
 * This is typically called by backend/cloud functions
 */
export const createNotification = async (notificationData) => {
  try {
    const notificationId = doc(collection(db, NOTIFICATIONS_COLLECTION)).id;
    const notificationRef = doc(db, NOTIFICATIONS_COLLECTION, notificationId);

    const notification = {
      id: notificationId,
      userId: notificationData.userId,
      type: notificationData.type || 'general',
      title: notificationData.title,
      message: notificationData.message || notificationData.body,
      read: false,
      data: notificationData.data || {},
      createdAt: serverTimestamp(),
    };

    await setDoc(notificationRef, notification);
    return { success: true, id: notificationId };
  } catch (error) {
    console.error('Error creating notification:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Delete a notification
 */
export const deleteNotification = async (notificationId) => {
  try {
    const notificationRef = doc(db, NOTIFICATIONS_COLLECTION, notificationId);
    await setDoc(notificationRef, { deleted: true }, { merge: true });
    // Or use deleteDoc if you want to permanently delete:
    // await deleteDoc(notificationRef);
    return { success: true };
  } catch (error) {
    console.error('Error deleting notification:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Get unread notification count
 */
export const getUnreadNotificationCount = async (userId) => {
  try {
    const q = query(
      collection(db, NOTIFICATIONS_COLLECTION),
      where('userId', '==', userId),
      where('read', '==', false)
    );

    const snapshot = await getDocs(q);
    return { success: true, count: snapshot.size };
  } catch (error) {
    console.error('Error getting unread count:', error);
    return { success: false, count: 0, error: error.message };
  }
};

