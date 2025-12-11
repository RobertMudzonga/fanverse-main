// app/EditProfileScreen.js
// Edit Profile Screen - Allows users to edit their profile information

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, Stack } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { updateProfile } from 'firebase/auth';
import { db, storage, auth } from '../src/config/_firebaseConfig';
import { useAuth } from '../src/context/AuthContext';
import { useTheme } from '../src/context/ThemeContext';
import { Colors } from '../src/constants/Colors';

const EditProfileScreen = () => {
  const router = useRouter();
  const { user } = useAuth();
  const { theme } = useTheme();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  
  // Form state
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [avatarUri, setAvatarUri] = useState(null);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [hasChanges, setHasChanges] = useState(false);
  
  // Original values to track changes
  const [originalData, setOriginalData] = useState({
    username: '',
    bio: '',
    location: '',
    avatar: '',
  });

  useEffect(() => {
    loadUserData();
  }, [user]);

  const loadUserData = async () => {
    if (!user) {
      Alert.alert('Error', 'You must be signed in to edit your profile.');
      router.back();
      return;
    }

    try {
      setLoading(true);
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      
      let userData = {};
      if (userDoc.exists()) {
        userData = userDoc.data();
      }

      const loadedUsername = userData.username || user.displayName || user.email?.split('@')[0] || 'User';
      const loadedBio = userData.bio || '';
      const loadedLocation = userData.location || '';
      const loadedAvatar = userData.avatar || user.photoURL || 'https://cdn-icons-png.flaticon.com/512/149/149071.png';

      setUsername(loadedUsername);
      setBio(loadedBio);
      setLocation(loadedLocation);
      setAvatarUrl(loadedAvatar);
      setOriginalData({
        username: loadedUsername,
        bio: loadedBio,
        location: loadedLocation,
        avatar: loadedAvatar,
      });
    } catch (error) {
      console.error('Error loading user data:', error);
      Alert.alert('Error', 'Failed to load profile data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Please grant camera roll permissions to upload images.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setAvatarUri(result.assets[0].uri);
        setHasChanges(true);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    }
  };

  const uploadAvatar = async () => {
    if (!avatarUri || !user) return null;

    try {
      setUploadingImage(true);
      
      const imageName = `avatar_${Date.now()}.jpg`;
      const imageRef = ref(storage, `avatars/${user.uid}/${imageName}`);
      
      // For React Native, convert URI to blob using fetch
      // This works for file://, content://, and http:// URIs
      let blob;
      try {
        const response = await fetch(avatarUri);
        if (!response.ok) {
          throw new Error(`Failed to fetch image: ${response.status}`);
        }
        blob = await response.blob();
      } catch (fetchError) {
        console.error('Error converting image to blob:', fetchError);
        // For React Native, if blob conversion fails, try using XMLHttpRequest approach
        if (Platform.OS !== 'web') {
          blob = await new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.onload = function() {
              resolve(xhr.response);
            };
            xhr.onerror = function() {
              reject(new Error('Failed to load image'));
            };
            xhr.responseType = 'blob';
            xhr.open('GET', avatarUri, true);
            xhr.send(null);
          });
        } else {
          throw fetchError;
        }
      }
      
      // Upload the blob to Firebase Storage
      await uploadBytes(imageRef, blob);
      const downloadURL = await getDownloadURL(imageRef);
      
      return downloadURL;
    } catch (error) {
      console.error('Error uploading avatar:', error);
      // More detailed error message
      let errorMessage = 'Failed to upload avatar. Please try again.';
      if (error.code === 'storage/unauthorized') {
        errorMessage = 'You do not have permission to upload images.';
      } else if (error.code === 'storage/quota-exceeded') {
        errorMessage = 'Storage quota exceeded. Please contact support.';
      } else if (error.message?.includes('network') || error.message?.includes('Network')) {
        errorMessage = 'Network error. Please check your connection and try again.';
      } else if (error.message?.includes('fetch') || error.message?.includes('Failed to load')) {
        errorMessage = 'Failed to process image. Please try selecting a different image.';
      }
      Alert.alert('Error', errorMessage);
      return null;
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSave = async () => {
    if (!user) {
      Alert.alert('Error', 'You must be signed in to save changes.');
      return;
    }

    // Validation
    if (!username.trim()) {
      Alert.alert('Error', 'Username cannot be empty.');
      return;
    }

    if (username.length > 30) {
      Alert.alert('Error', 'Username must be 30 characters or less.');
      return;
    }

    if (bio.length > 160) {
      Alert.alert('Error', 'Bio must be 160 characters or less.');
      return;
    }

    try {
      setSaving(true);

      // Upload new avatar if selected
      let finalAvatarUrl = avatarUrl;
      if (avatarUri) {
        const uploadedUrl = await uploadAvatar();
        if (uploadedUrl) {
          finalAvatarUrl = uploadedUrl;
        } else {
          setSaving(false);
          return; // Don't save if avatar upload failed
        }
      }

      // Update Firestore user document
      const userRef = doc(db, 'users', user.uid);
      const updateData = {
        username: username.trim(),
        bio: bio.trim(),
        location: location.trim(),
        avatar: finalAvatarUrl,
        updatedAt: serverTimestamp(),
      };

      await updateDoc(userRef, updateData);

      // Update Firebase Auth display name and photo URL
      try {
        await updateProfile(auth.currentUser, {
          displayName: username.trim(),
          photoURL: finalAvatarUrl,
        });
      } catch (authError) {
        console.warn('Error updating auth profile:', authError);
        // Continue even if auth update fails - Firestore update is more important
      }

      Alert.alert('Success', 'Profile updated successfully!', [
        {
          text: 'OK',
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      console.error('Error saving profile:', error);
      Alert.alert('Error', 'Failed to save profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const checkChanges = () => {
    const changed =
      username.trim() !== originalData.username ||
      bio.trim() !== originalData.bio ||
      location.trim() !== originalData.location ||
      avatarUri !== null;
    setHasChanges(changed);
  };

  useEffect(() => {
    checkChanges();
  }, [username, bio, location, avatarUri]);

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerTitle: 'Edit Profile',
          headerStyle: { backgroundColor: theme.background },
          headerTintColor: theme.text,
          headerRight: () => (
            <TouchableOpacity
              onPress={handleSave}
              disabled={!hasChanges || saving || uploadingImage}
              style={styles.saveButton}
            >
              {saving || uploadingImage ? (
                <ActivityIndicator size="small" color={theme.primary} />
              ) : (
                <Text
                  style={[
                    styles.saveButtonText,
                    { color: hasChanges ? theme.primary : theme.subtleText },
                  ]}
                >
                  Save
                </Text>
              )}
            </TouchableOpacity>
          ),
        }}
      />

      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: theme.background }]}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Avatar Section */}
          <View style={styles.avatarSection}>
            <View style={styles.avatarContainer}>
              <Image
                source={{
                  uri: avatarUri || avatarUrl || 'https://cdn-icons-png.flaticon.com/512/149/149071.png',
                }}
                style={[styles.avatar, { borderColor: theme.border }]}
              />
              {uploadingImage && (
                <View style={styles.uploadOverlay}>
                  <ActivityIndicator size="large" color="#fff" />
                </View>
              )}
            </View>
            <TouchableOpacity
              style={[styles.changeAvatarButton, { backgroundColor: theme.primary }]}
              onPress={pickImage}
              disabled={uploadingImage}
            >
              <Ionicons name="camera-outline" size={18} color="#fff" />
              <Text style={styles.changeAvatarText}>Change Photo</Text>
            </TouchableOpacity>
          </View>

          {/* Form Fields */}
          <View style={styles.formSection}>
            {/* Username Field */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.text }]}>Username</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.cardBackground, color: theme.text, borderColor: theme.border }]}
                value={username}
                onChangeText={(text) => {
                  setUsername(text);
                  checkChanges();
                }}
                placeholder="Enter your username"
                placeholderTextColor={theme.subtleText}
                maxLength={30}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Text style={[styles.characterCount, { color: theme.subtleText }]}>
                {username.length}/30
              </Text>
            </View>

            {/* Bio Field */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.text }]}>Bio</Text>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  { backgroundColor: theme.cardBackground, color: theme.text, borderColor: theme.border },
                ]}
                value={bio}
                onChangeText={(text) => {
                  setBio(text);
                  checkChanges();
                }}
                placeholder="Tell us about yourself..."
                placeholderTextColor={theme.subtleText}
                maxLength={160}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />
              <Text style={[styles.characterCount, { color: theme.subtleText }]}>
                {bio.length}/160
              </Text>
            </View>

            {/* Location Field */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.text }]}>Location</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.cardBackground, color: theme.text, borderColor: theme.border }]}
                value={location}
                onChangeText={(text) => {
                  setLocation(text);
                  checkChanges();
                }}
                placeholder="City, Country"
                placeholderTextColor={theme.subtleText}
                maxLength={50}
              />
            </View>
          </View>

          {/* Info Section */}
          <View style={[styles.infoSection, { backgroundColor: theme.cardBackground }]}>
            <View style={styles.infoRow}>
              <Ionicons name="mail-outline" size={20} color={theme.subtleText} />
              <Text style={[styles.infoText, { color: theme.text }]}>{user.email}</Text>
            </View>
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <View style={styles.infoRow}>
              <Ionicons name="information-circle-outline" size={20} color={theme.subtleText} />
              <Text style={[styles.infoHint, { color: theme.subtleText }]}>
                Email cannot be changed from this screen
              </Text>
            </View>
          </View>

          {/* Save Button (at bottom for easy access) */}
          <TouchableOpacity
            style={[
              styles.saveButtonLarge,
              {
                backgroundColor: hasChanges ? theme.primary : theme.cardBackground,
                borderColor: theme.border,
              },
            ]}
            onPress={handleSave}
            disabled={!hasChanges || saving || uploadingImage}
          >
            {saving || uploadingImage ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Ionicons name="checkmark-circle-outline" size={20} color={hasChanges ? '#fff' : theme.subtleText} />
                <Text
                  style={[
                    styles.saveButtonLargeText,
                    { color: hasChanges ? '#fff' : theme.subtleText },
                  ]}
                >
                  Save Changes
                </Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingBottom: 30,
  },
  saveButton: {
    paddingHorizontal: 15,
    paddingVertical: 8,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  avatarSection: {
    alignItems: 'center',
    paddingVertical: 30,
    paddingHorizontal: 20,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 20,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    backgroundColor: '#f0f0f0',
  },
  uploadOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 60,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  changeAvatarButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    gap: 8,
  },
  changeAvatarText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  formSection: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  inputGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    minHeight: 48,
  },
  textArea: {
    minHeight: 100,
    paddingTop: 12,
  },
  characterCount: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'right',
  },
  infoSection: {
    marginHorizontal: 20,
    marginTop: 10,
    marginBottom: 20,
    borderRadius: 12,
    padding: 16,
    ...(Platform.OS === 'web'
      ? {
          boxShadow: '0px 1px 3px rgba(0, 0, 0, 0.1)',
        }
      : {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 1 },
          shadowOpacity: 0.1,
          shadowRadius: 3,
          elevation: 2,
        }),
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    gap: 12,
  },
  infoText: {
    fontSize: 15,
    flex: 1,
  },
  infoHint: {
    fontSize: 13,
    flex: 1,
  },
  divider: {
    height: 1,
    marginVertical: 8,
  },
  saveButtonLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    marginHorizontal: 20,
    marginTop: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  saveButtonLargeText: {
    fontSize: 16,
    fontWeight: '700',
  },
});

export default EditProfileScreen;

