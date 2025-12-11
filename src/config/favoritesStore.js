import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

const isBrowser = typeof window !== 'undefined';

const FAVORITES_KEY = '@sports_app_favorites';

const favoritesStore = create((set, get) => ({
  favorites: {
    teams: [],
    leagues: [],
    players: [],
    matches: [],
  },
  loading: false,

  // Load favorites from storage
  loadFavorites: async () => {
    set({ loading: true });
    try {
      if (!isBrowser) {
        // Avoid accessing web storage on the server
        set({ loading: false });
        return;
      }
      const stored = await AsyncStorage.getItem(FAVORITES_KEY);
      if (stored) {
        set({ favorites: JSON.parse(stored), loading: false });
      } else {
        set({ loading: false });
      }
    } catch (error) {
      console.error('Error loading favorites:', error);
      set({ loading: false });
    }
  },

  // Save favorites to storage
  saveFavorites: async (favorites) => {
    try {
      if (isBrowser) {
        await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
      }
      set({ favorites });
    } catch (error) {
      console.error('Error saving favorites:', error);
    }
  },

  // Add to favorites
  addFavorite: async (type, item) => {
    const { favorites } = get();
    const newFavorites = { ...favorites };
    
    if (!newFavorites[type].find(f => f.id === item.id)) {
      newFavorites[type].push(item);
      await get().saveFavorites(newFavorites);
    }
  },

  // Remove from favorites
  removeFavorite: async (type, id) => {
    const { favorites } = get();
    const newFavorites = {
      ...favorites,
      [type]: favorites[type].filter(f => f.id !== id),
    };
    await get().saveFavorites(newFavorites);
  },

  // Check if item is favorited
  isFavorite: (type, id) => {
    const { favorites } = get();
    return favorites[type].some(f => f.id === id);
  },

  // Get all favorites
  getAllFavorites: () => {
    return get().favorites;
  },
}));

// Load favorites on initialization
if (isBrowser) {
  favoritesStore.getState().loadFavorites();
}

export default favoritesStore;

