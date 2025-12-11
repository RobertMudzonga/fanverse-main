import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../../src/config/_firebaseConfig';
import { createBlogPost } from '../../src/services/blogService';
import { useAuth } from '../../src/context/AuthContext';
import { Colors } from '../../src/constants/Colors';
import { useTheme } from '../../src/context/ThemeContext';
import { getUsername } from '../../src/utils/userUtils';

const CATEGORIES = [
  'Football',
  'Basketball',
  'Tennis',
  'Analysis',
  'Technology',
  'News',
  'Opinion',
  'Other',
];

const AddBlogPostScreen = () => {
  const router = useRouter();
  const { user } = useAuth();
  const { theme } = useTheme();
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [category, setCategory] = useState('Football');
  const [imageUri, setImageUri] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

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
        aspect: [16, 9],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setImageUri(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    }
  };

  const uploadImage = async () => {
    if (!imageUri) return null;

    try {
      setUploading(true);
      const response = await fetch(imageUri);
      const blob = await response.blob();
      const imageName = `blog_${Date.now()}_${Math.random().toString(36).slice(2)}.jpg`;
      const imageRef = ref(storage, `blogPosts/${imageName}`);
      
      await uploadBytes(imageRef, blob);
      const downloadURL = await getDownloadURL(imageRef);
      
      return downloadURL;
    } catch (error) {
      console.error('Error uploading image:', error);
      Alert.alert('Error', 'Failed to upload image. Please try again.');
      return null;
    } finally {
      setUploading(false);
    }
  };

  const handlePublish = async () => {
    if (!user) {
      Alert.alert('Error', 'Please sign in to create a blog post.');
      router.push('/(tabs)/SignInScreen');
      return;
    }

    if (!title.trim()) {
      Alert.alert('Error', 'Please enter a title.');
      return;
    }

    if (!summary.trim()) {
      Alert.alert('Error', 'Please enter a summary.');
      return;
    }

    if (summary.trim().length < 50) {
      Alert.alert('Error', 'Summary must be at least 50 characters.');
      return;
    }

    try {
      setSaving(true);

      // Upload image if selected
      let imageUrl = null;
      if (imageUri) {
        imageUrl = await uploadImage();
        if (!imageUrl) {
          Alert.alert('Error', 'Failed to upload image. Please try again.');
          setSaving(false);
          return;
        }
      }

      // Get username from user profile
      const username = await getUsername(user.uid);
      
      // Create blog post
      const result = await createBlogPost({
        title: title.trim(),
        summary: summary.trim(),
        category,
        authorId: user.uid,
        author: username, // Use username instead of email
        imageUrl,
      });

      if (result.success) {
        // Reset form
        setTitle('');
        setSummary('');
        setCategory('Football');
        setImageUri(null);
        
        Alert.alert('Success', 'Blog post published successfully!', [
          {
            text: 'OK',
            onPress: () => {
              router.back();
            },
          },
        ]);
      } else {
        Alert.alert('Error', result.error || 'Failed to publish blog post. Please check your connection and try again.');
      }
    } catch (error) {
      console.error('Error publishing blog post:', error);
      Alert.alert('Error', error.message || 'Failed to publish blog post. Please check your connection and try again.');
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>New Blog Post</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={styles.guestContainer}>
          <Ionicons name="lock-closed-outline" size={64} color={theme.subtleText} />
          <Text style={[styles.guestTitle, { color: theme.text }]}>Sign In Required</Text>
          <Text style={[styles.guestText, { color: theme.subtleText }]}>
            Please sign in to create a blog post.
          </Text>
          <TouchableOpacity
            style={[styles.signInButton, { backgroundColor: theme.primary }]}
            onPress={() => router.push('/(tabs)/SignInScreen')}
          >
            <Text style={styles.signInButtonText}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { backgroundColor: theme.cardBackground }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={theme.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: theme.text }]}>New Blog Post</Text>
        <TouchableOpacity
          onPress={handlePublish}
          disabled={saving || uploading}
          style={[styles.publishButton, { backgroundColor: theme.primary }]}
        >
          {saving ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.publishButtonText}>Publish</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {/* Title Input */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: theme.text }]}>Title *</Text>
          <TextInput
            style={[styles.input, styles.titleInput, { color: theme.text, borderColor: theme.inputBorder }]}
            placeholder="Enter blog post title..."
            placeholderTextColor={theme.placeholderText}
            value={title}
            onChangeText={setTitle}
            maxLength={200}
            multiline
          />
          <Text style={[styles.charCount, { color: theme.subtleText }]}>
            {title.length}/200
          </Text>
        </View>

        {/* Summary Input */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: theme.text }]}>Summary *</Text>
          <TextInput
            style={[styles.input, styles.summaryInput, { color: theme.text, borderColor: theme.inputBorder }]}
            placeholder="Write your blog post summary (minimum 50 characters)..."
            placeholderTextColor={theme.placeholderText}
            value={summary}
            onChangeText={setSummary}
            multiline
            numberOfLines={8}
            textAlignVertical="top"
          />
          <Text style={[styles.charCount, { color: theme.subtleText }]}>
            {summary.length} characters {summary.length < 50 && '(minimum 50)'}
          </Text>
        </View>

        {/* Category Selection */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: theme.text }]}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
            {CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.categoryChip,
                  category === cat && { backgroundColor: theme.primary },
                  { borderColor: theme.inputBorder },
                ]}
                onPress={() => setCategory(cat)}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    category === cat && { color: '#fff' },
                    { color: category === cat ? '#fff' : theme.text },
                  ]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Image Upload */}
        <View style={styles.section}>
          <Text style={[styles.label, { color: theme.text }]}>Featured Image (Optional)</Text>
          {imageUri ? (
            <View style={styles.imageContainer}>
              <Image source={{ uri: imageUri }} style={styles.previewImage} />
              <TouchableOpacity
                style={styles.removeImageButton}
                onPress={() => setImageUri(null)}
              >
                <Ionicons name="close-circle" size={24} color="#ff4444" />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.imagePickerButton, { borderColor: theme.inputBorder }]}
              onPress={pickImage}
              disabled={uploading}
            >
              {uploading ? (
                <ActivityIndicator size="small" color={theme.primary} />
              ) : (
                <>
                  <Ionicons name="image-outline" size={32} color={theme.primary} />
                  <Text style={[styles.imagePickerText, { color: theme.subtleText }]}>
                    Tap to add image
                  </Text>
                </>
              )}
            </TouchableOpacity>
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
    paddingTop: Platform.OS === 'ios' ? 50 : 12,
    borderBottomWidth: 1,
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: 'bold',
    marginHorizontal: 10,
    textAlign: 'center',
  },
  placeholder: {
    width: 70,
  },
  publishButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  publishButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
  },
  titleInput: {
    minHeight: 50,
    fontSize: 18,
    fontWeight: '600',
  },
  summaryInput: {
    minHeight: 150,
    fontSize: 16,
  },
  charCount: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'right',
  },
  categoryScroll: {
    marginTop: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '500',
  },
  imageContainer: {
    position: 'relative',
    marginTop: 8,
  },
  previewImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    resizeMode: 'cover',
  },
  removeImageButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 12,
  },
  imagePickerButton: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  imagePickerText: {
    marginTop: 8,
    fontSize: 14,
  },
  guestContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  guestTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 20,
  },
  guestText: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 20,
  },
  signInButton: {
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 25,
  },
  signInButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default AddBlogPostScreen;

