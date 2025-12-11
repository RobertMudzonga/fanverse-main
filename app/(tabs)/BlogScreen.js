import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState, useEffect, useCallback, useMemo, memo } from 'react';
import { ActivityIndicator, Dimensions, Image, Platform, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View, Alert } from 'react-native';
import { useBlogStore } from '../../src/config/_blogStore';
import { useTheme } from '../../src/context/ThemeContext';
import { useAuth } from '../../src/context/AuthContext';
import { SkeletonCard } from '../../src/components/SkeletonLoader';
import { likeBlogPost, hasUserLikedPost } from '../../src/services/blogService';
import { getUserAvatar } from '../../src/utils/userUtils';

const { width } = Dimensions.get('window');

const BlogScreen = () => {
  const { theme } = useTheme();
  const { user, isGuest } = useAuth();
  const blogPosts = useBlogStore(state => state.blogPosts);
  const loading = useBlogStore(state => state.loading);
  const error = useBlogStore(state => state.error);
  const fetchBlogPosts = useBlogStore(state => state.fetchBlogPosts);
  const subscribeToBlogPosts = useBlogStore(state => state.subscribeToBlogPosts);
  const cleanup = useBlogStore(state => state.cleanup);
  
  const [activeFilter, setActiveFilter] = useState('All Posts');
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [likedPosts, setLikedPosts] = useState(new Set());
  const [likingPosts, setLikingPosts] = useState(new Set());
  const [authorAvatars, setAuthorAvatars] = useState({}); // Cache for author avatars
  const router = useRouter();

  // Load blog posts on mount
  useEffect(() => {
    // Subscribe to real-time updates
    const unsubscribe = subscribeToBlogPosts({
      category: activeFilter === 'All Posts' ? null : activeFilter,
    });

    // Cleanup subscription on unmount
    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
      cleanup();
    };
  }, [activeFilter, subscribeToBlogPosts, cleanup]);

  // Load liked status for all posts
  useEffect(() => {
    if (isGuest || !user || blogPosts.length === 0) return;

    const loadLikedStatus = async () => {
      const likedSet = new Set();
      for (const post of blogPosts) {
        try {
          const hasLiked = await hasUserLikedPost(post.id, user.uid);
          if (hasLiked) {
            likedSet.add(post.id);
          }
        } catch (error) {
          console.error(`Error checking like status for post ${post.id}:`, error);
        }
      }
      setLikedPosts(likedSet);
    };

    loadLikedStatus();
  }, [blogPosts, user, isGuest]);

  // Refresh handler
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await fetchBlogPosts({
        category: activeFilter === 'All Posts' ? null : activeFilter,
      });
    } finally {
      setRefreshing(false);
    }
  }, [activeFilter, fetchBlogPosts]);

  // Memoize filtered posts to prevent recalculation
  const filteredPosts = useMemo(() => {
    return blogPosts.filter(post => {
      // Category filter
      if (activeFilter !== 'All Posts') {
        if (!post.category || post.category.toLowerCase() !== activeFilter.toLowerCase()) {
          return false;
        }
      }
      
      // Search filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        return (
          post.title?.toLowerCase().includes(query) ||
          post.summary?.toLowerCase().includes(query) ||
          post.author?.toLowerCase().includes(query)
        );
      }
      
      return true;
    });
  }, [blogPosts, activeFilter, searchQuery]);

  // Handle like
  const handleLike = useCallback(async (post, e) => {
    e?.stopPropagation();
    
    if (isGuest || !user) {
      Alert.alert('Sign In Required', 'Please sign in to like posts');
      return;
    }

    if (likingPosts.has(post.id)) return;

    try {
      setLikingPosts(prev => new Set(prev).add(post.id));
      const result = await likeBlogPost(post.id, user.uid);
      
      if (result.success) {
        setLikedPosts(prev => {
          const next = new Set(prev);
          if (result.liked) {
            next.add(post.id);
          } else {
            next.delete(post.id);
          }
          return next;
        });
      } else {
        Alert.alert('Error', result.error || 'Failed to like post');
      }
    } catch (error) {
      console.error('Error liking post:', error);
      Alert.alert('Error', 'Failed to like post');
    } finally {
      setLikingPosts(prev => {
        const next = new Set(prev);
        next.delete(post.id);
        return next;
      });
    }
  }, [user, isGuest, likingPosts]);

  // Handle post click
  const handlePostPress = useCallback((post) => {
    router.push({
      pathname: '/(tabs)/BlogDetailScreen',
      params: { postId: post.id },
    });
  }, [router]);


  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Blogs</Text>
        <View style={styles.headerIcons}>
          <TouchableOpacity onPress={() => router.push('/AddBlogPostScreen')}>
            <Ionicons name="add-circle-outline" size={26} color="#007bff" />
          </TouchableOpacity>
          <TouchableOpacity style={{ marginLeft: 15 }}>
            <Ionicons name="menu-outline" size={26} color="black" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Main ScrollView containing Search Bar, Filter Tabs, and Blog Posts */}
      <ScrollView
        style={styles.mainScrollContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Search Bar */}
        <View style={styles.searchBarContainer}>
          <Ionicons name="search-outline" size={20} color="gray" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search blogs..."
            placeholderTextColor="#777"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* Filter Tabs (now inside the main ScrollView) */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterTabsContainer} contentContainerStyle={styles.filterTabsContent}>
          <TouchableOpacity
            style={[styles.filterTab, activeFilter === 'All Posts' && styles.filterTabActive]}
            onPress={() => setActiveFilter('All Posts')}
          >
            <Text style={[styles.filterTabText, activeFilter === 'All Posts' && styles.filterTabTextActive]}>All Posts</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, activeFilter === 'Football' && styles.filterTabActive]}
            onPress={() => setActiveFilter('Football')}
          >
            <Text style={[styles.filterTabText, activeFilter === 'Football' && styles.filterTabTextActive]}>Football</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, activeFilter === 'Basketball' && styles.filterTabActive]}
            onPress={() => setActiveFilter('Basketball')}
          >
            <Text style={[styles.filterTabText, activeFilter === 'Basketball' && styles.filterTabTextActive]}>Basketball</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, activeFilter === 'Analysis' && styles.filterTabActive]}
            onPress={() => setActiveFilter('Analysis')}
          >
            <Text style={[styles.filterTabText, activeFilter === 'Analysis' && styles.filterTabTextActive]}>Analysis</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, activeFilter === 'Tennis' && styles.filterTabActive]}
            onPress={() => setActiveFilter('Tennis')}
          >
            <Text style={[styles.filterTabText, activeFilter === 'Tennis' && styles.filterTabTextActive]}>Tennis</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterTab, activeFilter === 'Technology' && styles.filterTabActive]}
            onPress={() => setActiveFilter('Technology')}
          >
            <Text style={[styles.filterTabText, activeFilter === 'Technology' && styles.filterTabTextActive]}>Technology</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Blog Post Listings */}
        <View style={styles.blogList}>
          {loading && !refreshing && filteredPosts.length === 0 ? (
            <View style={styles.skeletonContainer}>
              {Array.from({ length: 5 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </View>
          ) : error ? (
            <View style={styles.errorContainer}>
              <Ionicons name="alert-circle-outline" size={48} color="#ff4444" />
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity style={styles.retryButton} onPress={onRefresh}>
                <Text style={styles.retryButtonText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : filteredPosts.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={64} color="#ccc" />
              <Text style={styles.noPostsText}>
                {searchQuery.trim()
                  ? 'No blog posts match your search.'
                  : 'No blog posts found for this category.'}
              </Text>
              {!searchQuery.trim() && (
                <TouchableOpacity
                  style={styles.createFirstButton}
                  onPress={() => router.push('/AddBlogPostScreen')}
                >
                  <Text style={styles.createFirstButtonText}>Create First Post</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            filteredPosts.map((post) => {
              const isLiked = likedPosts.has(post.id);
              const isLiking = likingPosts.has(post.id);
              
              return (
                <TouchableOpacity 
                  key={post.id} 
                  style={styles.blogPostCard}
                  onPress={() => handlePostPress(post)}
                  activeOpacity={0.7}
                >
                  <View style={styles.blogContentWrapper}>
                    {post.imageUrl && (
                      <Image 
                        source={{ uri: post.imageUrl }} 
                        style={styles.blogImage} 
                        resizeMode="cover" 
                      />
                    )}
                    <View style={styles.blogTextContent}>
                      {post.category === 'Featured' && (
                        <View style={styles.featuredBadge}>
                          <Text style={styles.featuredBadgeText}>Featured</Text>
                        </View>
                      )}
                      <Text style={styles.blogTitle}>{post.title}</Text>
                      <Text style={styles.blogSummary} numberOfLines={3}>{post.summary}</Text>
                      <View style={styles.blogInfo}>
                        <View style={styles.authorInfo}>
                          {authorAvatars[post.authorId] ? (
                            <Image 
                              source={{ uri: authorAvatars[post.authorId] }} 
                              style={styles.authorAvatar} 
                            />
                          ) : (
                            <View style={styles.authorImagePlaceholder} />
                          )}
                          <Text style={styles.authorName}>{post.author}</Text>
                        </View>
                        <Text style={styles.timeAgo}>{post.timeAgo}</Text>
                      </View>
                      
                      {/* Like and Comment Actions */}
                      <View style={styles.postActions}>
                        <TouchableOpacity
                          style={[styles.actionButton, isLiked && styles.actionButtonLiked]}
                          onPress={(e) => handleLike(post, e)}
                          disabled={isLiking}
                        >
                          {isLiking ? (
                            <ActivityIndicator size="small" color={isLiked ? '#fff' : '#666'} />
                          ) : (
                            <Ionicons
                              name={isLiked ? 'heart' : 'heart-outline'}
                              size={16}
                              color={isLiked ? '#fff' : '#666'}
                            />
                          )}
                          <Text style={[styles.actionText, isLiked && styles.actionTextLiked]}>
                            {post.likes || 0}
                          </Text>
                        </TouchableOpacity>
                        
                        <TouchableOpacity
                          style={styles.actionButton}
                          onPress={(e) => {
                            e.stopPropagation();
                            handlePostPress(post);
                          }}
                        >
                          <Ionicons name="chatbubble-outline" size={16} color="#666" />
                          <Text style={styles.actionText}>{post.comments || 0}</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f8f8', // Lighter background
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50, // For status bar
    paddingBottom: 15,
    backgroundColor: 'white',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
    zIndex: 10, // Ensure header is above scrolling content
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  headerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mainScrollContainer: {
    flex: 1,
  },
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 25,
    paddingHorizontal: 15,
    marginHorizontal: 20,
    marginTop: 15,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    height: 45,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: 16,
    color: '#333',
  },
  filterTabsContainer: {
    paddingVertical: 8,
    marginBottom: 15,
  },
  filterTabsContent: {
    paddingHorizontal: 15,
    alignItems: 'center',
  },
  filterTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginHorizontal: 4,
    borderRadius: 18,
    backgroundColor: '#e9e9e9',
    borderWidth: 1,
    borderColor: '#e9e9e9',
  },
  filterTabText: {
    fontSize: 13,
    color: '#666',
    fontWeight: '500',
  },
  filterTabActive: {
    backgroundColor: '#007bff',
    borderColor: '#007bff',
  },
  filterTabTextActive: {
    color: 'white',
    fontWeight: 'bold',
  },
  blogList: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  blogPostCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    marginBottom: 15,
    ...(Platform.OS === 'web' ? {
      boxShadow: '0px 2px 6px rgba(0, 0, 0, 0.1)',
    } : {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 6,
      elevation: 3,
    }),
    overflow: 'hidden',
  },
  blogContentWrapper: {
    flexDirection: 'row',
    padding: 10,
  },
  blogImage: {
    width: width * 0.35,
    height: width * 0.35 * (2/3),
    borderRadius: 8,
    marginRight: 10,
  },
  blogTextContent: {
    flex: 1,
    justifyContent: 'space-between',
  },
  featuredBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#ff9800',
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 5,
    zIndex: 1,
  },
  featuredBadgeText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 10,
  },
  blogTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  blogSummary: {
    fontSize: 12,
    color: '#666',
    lineHeight: 18,
    marginBottom: 10,
  },
  blogInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 'auto',
  },
  authorAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    marginRight: 8,
    backgroundColor: '#ddd',
  },
  authorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  authorImagePlaceholder: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#ddd',
    marginRight: 6,
  },
  authorName: {
    fontSize: 12,
    color: '#555',
    fontWeight: 'bold',
  },
  timeAgo: {
    fontSize: 10,
    color: '#888',
  },
  postActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 16,
    backgroundColor: '#f5f5f5',
  },
  actionButtonLiked: {
    backgroundColor: '#ff3b30',
  },
  actionText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
  },
  actionTextLiked: {
    color: '#fff',
  },
  noPostsText: {
    textAlign: 'center',
    marginTop: 20,
    fontSize: 16,
    color: '#777',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#666',
  },
  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  errorText: {
    marginTop: 16,
    fontSize: 14,
    color: '#ff4444',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 20,
    backgroundColor: '#007bff',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  createFirstButton: {
    marginTop: 24,
    backgroundColor: '#007bff',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  createFirstButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default BlogScreen;