// src/services/blogService.js
// Service for managing blog posts with Firebase Firestore

import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  increment,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { db } from '../config/_firebaseConfig';
import { getUsername, getUsernames } from '../utils/userUtils';

const BLOG_COLLECTION = 'blogPosts';

/**
 * Convert Firestore timestamp to time ago string
 */
const getTimeAgo = (timestamp) => {
  if (!timestamp) return 'Unknown';
  
  const date = timestamp instanceof Timestamp ? timestamp.toDate() : new Date(timestamp);
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);
  
  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
  if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 604800)}w ago`;
  return `${Math.floor(diffInSeconds / 2592000)}mo ago`;
};

/**
 * Create a new blog post
 */
export const createBlogPost = async (postData) => {
  try {
    const postId = doc(collection(db, BLOG_COLLECTION)).id;
    const postRef = doc(db, BLOG_COLLECTION, postId);
    
    const newPost = {
      id: postId,
      title: postData.title,
      summary: postData.summary,
      category: postData.category,
      authorId: postData.authorId,
      author: postData.author || 'Anonymous',
      imageUrl: postData.imageUrl || null,
      published: postData.published !== false, // Default to true
      likes: 0,
      comments: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    
    await setDoc(postRef, newPost);
    return { success: true, id: postId };
  } catch (error) {
    console.error('Error creating blog post:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Get all blog posts (with optional filters)
 */
export const getBlogPosts = async (options = {}) => {
  try {
    const {
      category = null,
      limitCount = null, // Remove limit - get all posts
      orderByField = 'createdAt',
      orderDirection = 'desc',
    } = options;
    
    let q = query(
      collection(db, BLOG_COLLECTION),
      where('published', '==', true),
      orderBy(orderByField, orderDirection)
    );
    
    if (limitCount) {
      q = query(q, limit(limitCount));
    }
    
    if (category) {
      q = query(
        collection(db, BLOG_COLLECTION),
        where('published', '==', true),
        where('category', '==', category),
        orderBy(orderByField, orderDirection)
      );
      if (limitCount) {
        q = query(q, limit(limitCount));
      }
    }
    
    const snapshot = await getDocs(q);
    
    const postsData = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      postsData.push({
        id: docSnap.id,
        title: data.title,
        summary: data.summary,
        category: data.category,
        author: data.author, // Keep original for fallback
        authorId: data.authorId,
        imageUrl: data.imageUrl,
        likes: data.likes || 0,
        comments: data.comments || 0,
        timeAgo: getTimeAgo(data.createdAt),
        createdAt: data.createdAt?.toDate() || new Date(),
      });
    });
    
    // Fetch usernames for all posts
    const authorIds = postsData.map(p => p.authorId).filter(Boolean);
    const usernames = await getUsernames(authorIds);
    
    // Map usernames to posts
    const posts = postsData.map(post => ({
      ...post,
      author: usernames[post.authorId] || post.author || 'User',
    }));
    
    return { success: true, posts };
  } catch (error) {
    // Handle permission errors gracefully for guest users
    if (error.code === 'permission-denied' || error.message?.includes('permissions')) {
      // Guest users don't have permission - return empty array silently
      return { success: false, posts: [], error: 'permission-denied' };
    }
    console.error('Error fetching blog posts:', error);
    return { success: false, posts: [], error: error.message };
  }
};

/**
 * Get a single blog post by ID
 */
export const getBlogPostById = async (postId) => {
  try {
    const postRef = doc(db, BLOG_COLLECTION, postId);
    const postSnap = await getDoc(postRef);
    
    if (!postSnap.exists()) {
      return { success: false, post: null, error: 'Post not found' };
    }
    
    const data = postSnap.data();
    
    // Fetch username for author
    const username = data.authorId ? await getUsername(data.authorId) : (data.author || 'User');
    
    return {
      success: true,
      post: {
        id: postSnap.id,
        ...data,
        author: username,
        timeAgo: getTimeAgo(data.createdAt),
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || null,
      },
    };
  } catch (error) {
    console.error('Error fetching blog post:', error);
    return { success: false, post: null, error: error.message };
  }
};

/**
 * Update a blog post
 */
export const updateBlogPost = async (postId, updates) => {
  try {
    const postRef = doc(db, BLOG_COLLECTION, postId);
    await setDoc(
      postRef,
      {
        ...updates,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return { success: true };
  } catch (error) {
    console.error('Error updating blog post:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Delete a blog post
 */
export const deleteBlogPost = async (postId) => {
  try {
    const postRef = doc(db, BLOG_COLLECTION, postId);
    await deleteDoc(postRef);
    return { success: true };
  } catch (error) {
    console.error('Error deleting blog post:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Subscribe to blog posts (real-time updates)
 */
export const subscribeToBlogPosts = (callback, options = {}) => {
  const {
    category = null,
    limitCount = null, // Remove limit for real-time subscriptions
    orderByField = 'createdAt',
    orderDirection = 'desc',
  } = options;
  
  let q = query(
    collection(db, BLOG_COLLECTION),
    where('published', '==', true),
    orderBy(orderByField, orderDirection)
  );
  
  if (limitCount) {
    q = query(q, limit(limitCount));
  }
  
  if (category) {
    q = query(
      collection(db, BLOG_COLLECTION),
      where('published', '==', true),
      where('category', '==', category),
      orderBy(orderByField, orderDirection)
    );
    if (limitCount) {
      q = query(q, limit(limitCount));
    }
  }
  
  return onSnapshot(
    q,
    async (snapshot) => {
      const postsData = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        postsData.push({
          id: docSnap.id,
          title: data.title,
          summary: data.summary,
          category: data.category,
          author: data.author,
          authorId: data.authorId,
          imageUrl: data.imageUrl,
          likes: data.likes || 0,
          comments: data.comments || 0,
          timeAgo: getTimeAgo(data.createdAt),
          createdAt: data.createdAt?.toDate() || new Date(),
        });
      });
      
      // Fetch usernames for all posts
      const authorIds = postsData.map(p => p.authorId).filter(Boolean);
      try {
        const usernames = await getUsernames(authorIds);
        const posts = postsData.map(post => ({
          ...post,
          author: usernames[post.authorId] || post.author || 'User',
        }));
        callback({ success: true, posts });
      } catch (error) {
        console.error('Error fetching usernames:', error);
        // Fallback to original author names
        callback({ success: true, posts: postsData });
      }
    },
    (error) => {
      console.error('Error in blog posts subscription:', error);
      callback({ success: false, posts: [], error: error.message });
    }
  );
};

/**
 * Like a blog post (toggle like)
 */
export const likeBlogPost = async (postId, userId) => {
  try {
    const postRef = doc(db, BLOG_COLLECTION, postId);
    const likesCollection = collection(db, BLOG_COLLECTION, postId, 'likes');
    const likeRef = doc(likesCollection, userId);
    const likeSnap = await getDoc(likeRef);
    const postSnap = await getDoc(postRef);
    
    if (!postSnap.exists()) {
      return { success: false, error: 'Post not found' };
    }
    
    if (likeSnap.exists()) {
      // Unlike - remove like document and decrement count
      await deleteDoc(likeRef);
      await updateDoc(postRef, {
        likes: increment(-1),
      });
      return { success: true, liked: false };
    } else {
      // Like - create like document and increment count
      await setDoc(likeRef, {
        userId,
        createdAt: serverTimestamp(),
      });
      await updateDoc(postRef, {
        likes: increment(1),
      });
      return { success: true, liked: true };
    }
  } catch (error) {
    console.error('Error liking blog post:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Check if user has liked a post
 */
export const hasUserLikedPost = async (postId, userId) => {
  try {
    const likesCollection = collection(db, BLOG_COLLECTION, postId, 'likes');
    const likeRef = doc(likesCollection, userId);
    const likeSnap = await getDoc(likeRef);
    return likeSnap.exists();
  } catch (error) {
    console.error('Error checking like status:', error);
    return false;
  }
};

/**
 * Add comment to blog post
 */
export const addComment = async (postId, commentData) => {
  try {
    const commentsRef = collection(db, BLOG_COLLECTION, postId, 'comments');
    const commentRef = doc(commentsRef);
    const commentId = commentRef.id;
    
    // Get username from user ID
    const username = commentData.authorId ? await getUsername(commentData.authorId) : (commentData.author || 'Anonymous');
    
    const comment = {
      id: commentId,
      content: commentData.content,
      authorId: commentData.authorId,
      author: username, // Use username instead of email
      authorAvatar: commentData.authorAvatar || null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      likes: 0,
    };
    
    await setDoc(commentRef, comment);
    
    // Increment comment count on post
    const postRef = doc(db, BLOG_COLLECTION, postId);
    await updateDoc(postRef, {
      comments: increment(1),
    });
    
    return { success: true, commentId };
  } catch (error) {
    console.error('Error adding comment:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Get comments for a blog post
 */
export const getComments = async (postId, limitCount = 50) => {
  try {
    const commentsRef = collection(db, BLOG_COLLECTION, postId, 'comments');
    const q = query(
      commentsRef,
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );
    
    const snapshot = await getDocs(q);
    
    const commentsData = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      commentsData.push({
        id: docSnap.id,
        ...data,
        timeAgo: getTimeAgo(data.createdAt),
        createdAt: data.createdAt?.toDate() || new Date(),
      });
    });
    
    // Fetch usernames for all comments
    const authorIds = commentsData.map(c => c.authorId).filter(Boolean);
    const usernames = await getUsernames(authorIds);
    
    // Map usernames to comments
    const comments = commentsData.map(comment => ({
      ...comment,
      author: usernames[comment.authorId] || comment.author || 'User',
    }));
    
    return { success: true, comments };
  } catch (error) {
    console.error('Error fetching comments:', error);
    return { success: false, comments: [], error: error.message };
  }
};

/**
 * Subscribe to comments (real-time)
 */
export const subscribeToComments = (postId, callback, limitCount = 50) => {
  const commentsRef = collection(db, BLOG_COLLECTION, postId, 'comments');
  const q = query(
    commentsRef,
    orderBy('createdAt', 'desc'),
    limit(limitCount)
  );
  
  return onSnapshot(
    q,
    (snapshot) => {
      const commentsData = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        commentsData.push({
          id: docSnap.id,
          ...data,
          timeAgo: getTimeAgo(data.createdAt),
          createdAt: data.createdAt?.toDate() || new Date(),
        });
      });
      
      // Fetch usernames for all comments
      const authorIds = commentsData.map(c => c.authorId).filter(Boolean);
      getUsernames(authorIds).then(usernames => {
        const comments = commentsData.map(comment => ({
          ...comment,
          author: usernames[comment.authorId] || comment.author || 'User',
        }));
        callback({ success: true, comments });
      }).catch(error => {
        console.error('Error fetching usernames:', error);
        // Fallback to original author names
        callback({ success: true, comments: commentsData });
      });
    },
    (error) => {
      console.error('Error in comments subscription:', error);
      callback({ success: false, comments: [], error: error.message });
    }
  );
};

/**
 * Delete comment
 */
export const deleteComment = async (postId, commentId, userId) => {
  try {
    const commentRef = doc(db, BLOG_COLLECTION, postId, 'comments', commentId);
    const commentSnap = await getDoc(commentRef);
    
    if (!commentSnap.exists()) {
      return { success: false, error: 'Comment not found' };
    }
    
    const commentData = commentSnap.data();
    if (commentData.authorId !== userId) {
      return { success: false, error: 'Unauthorized' };
    }
    
    await deleteDoc(commentRef);
    
    // Decrement comment count on post
    const postRef = doc(db, BLOG_COLLECTION, postId);
    await updateDoc(postRef, {
      comments: increment(-1),
    });
    
    return { success: true };
  } catch (error) {
    console.error('Error deleting comment:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Get user's blog posts
 */
export const getUserBlogPosts = async (userId, limitCount = 50) => {
  try {
    const q = query(
      collection(db, BLOG_COLLECTION),
      where('authorId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );
    
    const snapshot = await getDocs(q);
    const posts = [];
    
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      posts.push({
        id: docSnap.id,
        ...data,
        timeAgo: getTimeAgo(data.createdAt),
        createdAt: data.createdAt?.toDate() || new Date(),
      });
    });
    
    return { success: true, posts };
  } catch (error) {
    console.error('Error fetching user blog posts:', error);
    return { success: false, posts: [], error: error.message };
  }
};

