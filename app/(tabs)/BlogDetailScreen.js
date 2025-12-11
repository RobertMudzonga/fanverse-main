import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTheme } from '../../src/context/ThemeContext';
import { useAuth } from '../../src/context/AuthContext';
import {
  getBlogPostById,
  likeBlogPost,
  hasUserLikedPost,
  addComment,
  subscribeToComments,
} from '../../src/services/blogService';

const BlogDetailScreen = () => {
  const { theme } = useTheme();
  const { user, isGuest } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams();
  const postId = params.postId;

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState(false);
  const [liking, setLiking] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  // Load blog post
  useEffect(() => {
    if (!postId) {
      Alert.alert('Error', 'Post ID is missing');
      router.back();
      return;
    }

    const loadPost = async () => {
      try {
        setLoading(true);
        const result = await getBlogPostById(postId);
        
        if (result.success && result.post) {
          setPost(result.post);
          
          // Check if user has liked the post
          if (user && !isGuest) {
            const hasLiked = await hasUserLikedPost(postId, user.uid);
            setLiked(hasLiked);
          }
        } else {
          Alert.alert('Error', result.error || 'Post not found');
          router.back();
        }
      } catch (error) {
        console.error('Error loading post:', error);
        Alert.alert('Error', 'Failed to load post');
        router.back();
      } finally {
        setLoading(false);
      }
    };

    loadPost();
  }, [postId, user, isGuest]);

  // Subscribe to comments
  useEffect(() => {
    if (!postId) return;

    const unsubscribe = subscribeToComments(postId, (result) => {
      if (result.success) {
        setComments(result.comments);
      }
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [postId]);

  // Handle like
  const handleLike = useCallback(async () => {
    if (isGuest || !user) {
      Alert.alert('Sign In Required', 'Please sign in to like posts');
      return;
    }

    if (liking) return;

    try {
      setLiking(true);
      const result = await likeBlogPost(postId, user.uid);
      
      if (result.success) {
        setLiked(result.liked);
        // Update post likes count optimistically
        setPost(prev => ({
          ...prev,
          likes: result.liked ? (prev.likes || 0) + 1 : Math.max(0, (prev.likes || 0) - 1),
        }));
      } else {
        Alert.alert('Error', result.error || 'Failed to like post');
      }
    } catch (error) {
      console.error('Error liking post:', error);
      Alert.alert('Error', 'Failed to like post');
    } finally {
      setLiking(false);
    }
  }, [postId, user, isGuest, liking]);

  // Handle comment submission
  const handleSubmitComment = useCallback(async () => {
    if (isGuest || !user) {
      Alert.alert('Sign In Required', 'Please sign in to comment');
      return;
    }

    if (!commentText.trim()) {
      return;
    }

    if (submittingComment) return;

    try {
      setSubmittingComment(true);
      const result = await addComment(postId, {
        content: commentText.trim(),
        authorId: user.uid,
        author: user.displayName || user.email || 'Anonymous',
        authorAvatar: user.photoURL || null,
      });

      if (result.success) {
        setCommentText('');
        // Update comment count optimistically
        setPost(prev => ({
          ...prev,
          comments: (prev.comments || 0) + 1,
        }));
      } else {
        Alert.alert('Error', result.error || 'Failed to add comment');
      }
    } catch (error) {
      console.error('Error adding comment:', error);
      Alert.alert('Error', 'Failed to add comment');
    } finally {
      setSubmittingComment(false);
    }
  }, [postId, user, isGuest, commentText, submittingComment]);

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContainer]}>
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={[styles.loadingText, { color: theme.text }]}>Loading post...</Text>
      </View>
    );
  }

  if (!post) {
    return (
      <View style={[styles.container, styles.centerContainer]}>
        <Ionicons name="document-text-outline" size={64} color={theme.subtleText} />
        <Text style={[styles.errorText, { color: theme.text }]}>Post not found</Text>
        <TouchableOpacity style={[styles.backButton, { backgroundColor: theme.primary }]} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={[styles.header, { backgroundColor: theme.cardBackground }]}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backIcon}>
            <Ionicons name="arrow-back" size={24} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: theme.text }]}>Blog Post</Text>
          <View style={styles.placeholder} />
        </View>

        {/* Post Image */}
        {post.imageUrl && (
          <Image source={{ uri: post.imageUrl }} style={styles.postImage} resizeMode="cover" />
        )}

        {/* Post Content */}
        <View style={[styles.content, { backgroundColor: theme.cardBackground }]}>
          {post.category === 'Featured' && (
            <View style={styles.featuredBadge}>
              <Text style={styles.featuredBadgeText}>Featured</Text>
            </View>
          )}

          <Text style={[styles.title, { color: theme.text }]}>{post.title}</Text>

          <View style={styles.metaInfo}>
            <View style={styles.authorInfo}>
              <View style={[styles.authorAvatar, { backgroundColor: theme.subtleBackground }]}>
                <Ionicons name="person" size={16} color={theme.subtleText} />
              </View>
              <Text style={[styles.authorName, { color: theme.text }]}>{post.author}</Text>
            </View>
            <Text style={[styles.timeAgo, { color: theme.subtleText }]}>{post.timeAgo}</Text>
          </View>

          {/* Post Body */}
          <View style={styles.bodyContainer}>
            <Text style={[styles.body, { color: theme.text }]}>
              {post.summary || post.content || 'No content available.'}
            </Text>
          </View>

          {/* Actions */}
          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.actionButton, liked && styles.actionButtonActive]}
              onPress={handleLike}
              disabled={liking}
            >
              {liking ? (
                <ActivityIndicator size="small" color={liked ? '#fff' : theme.primary} />
              ) : (
                <Ionicons
                  name={liked ? 'heart' : 'heart-outline'}
                  size={20}
                  color={liked ? '#fff' : theme.primary}
                />
              )}
              <Text style={[styles.actionText, liked && styles.actionTextActive]}>
                {post.likes || 0}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionButton}>
              <Ionicons name="chatbubble-outline" size={20} color={theme.primary} />
              <Text style={[styles.actionText, { color: theme.text }]}>
                {post.comments || 0}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Comments Section */}
        <View style={[styles.commentsSection, { backgroundColor: theme.cardBackground }]}>
          <Text style={[styles.commentsTitle, { color: theme.text }]}>
            Comments ({comments.length})
          </Text>

          {comments.length === 0 ? (
            <View style={styles.noComments}>
              <Ionicons name="chatbubble-outline" size={48} color={theme.subtleText} />
              <Text style={[styles.noCommentsText, { color: theme.subtleText }]}>
                No comments yet. Be the first to comment!
              </Text>
            </View>
          ) : (
            <View style={styles.commentsList}>
              {comments.map((comment) => (
                <View key={comment.id} style={[styles.commentItem, { borderBottomColor: theme.subtleBackground }]}>
                  <View style={styles.commentHeader}>
                    <View style={[styles.commentAvatar, { backgroundColor: theme.subtleBackground }]}>
                      {comment.authorAvatar ? (
                        <Image source={{ uri: comment.authorAvatar }} style={styles.commentAvatarImage} />
                      ) : (
                        <Ionicons name="person" size={16} color={theme.subtleText} />
                      )}
                    </View>
                    <View style={styles.commentInfo}>
                      <Text style={[styles.commentAuthor, { color: theme.text }]}>{comment.author}</Text>
                      <Text style={[styles.commentTime, { color: theme.subtleText }]}>{comment.timeAgo}</Text>
                    </View>
                  </View>
                  <Text style={[styles.commentContent, { color: theme.text }]}>{comment.content}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Comment Input */}
      <View style={[styles.commentInputContainer, { backgroundColor: theme.cardBackground, borderTopColor: theme.subtleBackground }]}>
        <TextInput
          style={[styles.commentInput, { backgroundColor: theme.background, color: theme.text, borderColor: theme.subtleBackground }]}
          placeholder="Write a comment..."
          placeholderTextColor={theme.subtleText}
          value={commentText}
          onChangeText={setCommentText}
          multiline
          maxLength={500}
        />
        <TouchableOpacity
          style={[styles.submitButton, { backgroundColor: theme.primary }, submittingComment && styles.submitButtonDisabled]}
          onPress={handleSubmitComment}
          disabled={submittingComment || !commentText.trim() || isGuest}
        >
          {submittingComment ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Ionicons name="send" size={20} color="#fff" />
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centerContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  backIcon: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  placeholder: {
    width: 40,
  },
  postImage: {
    width: '100%',
    height: 250,
    backgroundColor: '#f0f0f0',
  },
  content: {
    padding: 20,
    marginBottom: 12,
  },
  featuredBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#ff9800',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 12,
  },
  featuredBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 12,
    lineHeight: 32,
  },
  metaInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  authorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  authorAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  authorName: {
    fontSize: 14,
    fontWeight: '600',
  },
  timeAgo: {
    fontSize: 12,
  },
  bodyContainer: {
    marginBottom: 20,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
  },
  actions: {
    flexDirection: 'row',
    gap: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: '#f0f0f0',
  },
  actionButtonActive: {
    backgroundColor: '#ff3b30',
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  actionTextActive: {
    color: '#fff',
  },
  commentsSection: {
    padding: 20,
    marginBottom: 12,
  },
  commentsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  noComments: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  noCommentsText: {
    marginTop: 12,
    fontSize: 14,
    textAlign: 'center',
  },
  commentsList: {
    gap: 16,
  },
  commentItem: {
    paddingBottom: 16,
    borderBottomWidth: 1,
    marginBottom: 16,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  commentAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  commentAvatarImage: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  commentInfo: {
    flex: 1,
  },
  commentAuthor: {
    fontSize: 14,
    fontWeight: '600',
  },
  commentTime: {
    fontSize: 12,
    marginTop: 2,
  },
  commentContent: {
    fontSize: 14,
    lineHeight: 20,
    marginLeft: 42,
  },
  commentInputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: 16,
    borderTopWidth: 1,
    gap: 12,
  },
  commentInput: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    fontSize: 14,
  },
  submitButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  errorText: {
    marginTop: 12,
    fontSize: 16,
  },
  backButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 20,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default BlogDetailScreen;

