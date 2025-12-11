// src/config/_blogStore.js
// Blog store with Firebase integration
import { create } from 'zustand';
import { getBlogPosts, createBlogPost as createPost, subscribeToBlogPosts } from '../services/blogService';

export const useBlogStore = create((set, get) => ({
  blogPosts: [],
  loading: false,
  error: null,
  unsubscribe: null,

  // Fetch blog posts from Firebase
  fetchBlogPosts: async (options = {}) => {
    set({ loading: true, error: null });
    try {
      const result = await getBlogPosts(options);
      if (result.success) {
        set({ blogPosts: result.posts, loading: false, error: null });
      } else {
        set({ blogPosts: [], loading: false, error: result.error });
      }
    } catch (error) {
      console.error('Error fetching blog posts:', error);
      set({ blogPosts: [], loading: false, error: error.message });
    }
  },

  // Subscribe to real-time blog posts updates
  subscribeToBlogPosts: (options = {}) => {
    // Unsubscribe from previous subscription if exists
    const { unsubscribe: prevUnsubscribe } = get();
    if (prevUnsubscribe) {
      prevUnsubscribe();
    }

    set({ loading: true, error: null });
    const unsubscribe = subscribeToBlogPosts(
      (result) => {
        if (result.success) {
          set({ blogPosts: result.posts, loading: false, error: null });
        } else {
          set({ blogPosts: [], loading: false, error: result.error });
        }
      },
      options
    );

    set({ unsubscribe });
    return unsubscribe;
  },

  // Create a new blog post
  addBlogPost: async (postData) => {
    set({ loading: true, error: null });
    try {
      // Add timeout to prevent hanging
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Request timeout. Please check your connection.')), 15000)
      );
      
      const createPromise = createPost(postData);
      const result = await Promise.race([createPromise, timeoutPromise]);
      
      if (result.success) {
        // Don't fetch all posts - the subscription will handle updates automatically
        // This makes blog creation much faster
        set({ loading: false, error: null });
        return { success: true, id: result.id };
      } else {
        set({ loading: false, error: result.error });
        return { success: false, error: result.error };
      }
    } catch (error) {
      console.error('Error adding blog post:', error);
      const errorMessage = error.message || 'Failed to create blog post. Please try again.';
      set({ loading: false, error: errorMessage });
      return { success: false, error: errorMessage };
    }
  },

  // Cleanup subscription
  cleanup: () => {
    const { unsubscribe } = get();
    if (unsubscribe) {
      unsubscribe();
      set({ unsubscribe: null });
    }
  },
}));