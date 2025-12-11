import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme } from 'react-native';
import { Colors } from '../constants/Colors';

const ThemeContext = createContext();

const THEME_STORAGE_KEY = '@sports_app_theme';
const THEME_MODE_KEY = '@sports_app_theme_mode'; // 'system', 'light', 'dark'

export const ThemeProvider = ({ children }) => {
  const systemColorScheme = useColorScheme();
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [themeMode, setThemeMode] = useState('system'); // 'system', 'light', 'dark'

  useEffect(() => {
    loadTheme();
  }, []);

  useEffect(() => {
    // Update theme when system color scheme changes (only if mode is 'system')
    if (themeMode === 'system') {
      setIsDarkMode(systemColorScheme === 'dark');
    }
  }, [systemColorScheme, themeMode]);

  const loadTheme = async () => {
    try {
      const [savedTheme, savedMode] = await Promise.all([
        AsyncStorage.getItem(THEME_STORAGE_KEY),
        AsyncStorage.getItem(THEME_MODE_KEY),
      ]);
      
      if (savedMode) {
        setThemeMode(savedMode);
        if (savedMode === 'system') {
          setIsDarkMode(systemColorScheme === 'dark');
        } else {
          setIsDarkMode(savedMode === 'dark');
        }
      } else if (savedTheme !== null) {
        // Legacy support - migrate old theme preference
        const isDark = savedTheme === 'dark';
        setIsDarkMode(isDark);
        setThemeMode(isDark ? 'dark' : 'light');
        await AsyncStorage.setItem(THEME_MODE_KEY, isDark ? 'dark' : 'light');
      } else {
        // Default to system
        setThemeMode('system');
        setIsDarkMode(systemColorScheme === 'dark');
      }
    } catch (error) {
      console.error('Error loading theme:', error);
      setThemeMode('system');
      setIsDarkMode(systemColorScheme === 'dark');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleTheme = async () => {
    const newTheme = !isDarkMode;
    const newMode = newTheme ? 'dark' : 'light';
    setIsDarkMode(newTheme);
    setThemeMode(newMode);
    try {
      await Promise.all([
        AsyncStorage.setItem(THEME_STORAGE_KEY, newTheme ? 'dark' : 'light'),
        AsyncStorage.setItem(THEME_MODE_KEY, newMode),
      ]);
    } catch (error) {
      console.error('Error saving theme:', error);
    }
  };

  const setTheme = async (dark) => {
    const newMode = dark ? 'dark' : 'light';
    setIsDarkMode(dark);
    setThemeMode(newMode);
    try {
      await Promise.all([
        AsyncStorage.setItem(THEME_STORAGE_KEY, dark ? 'dark' : 'light'),
        AsyncStorage.setItem(THEME_MODE_KEY, newMode),
      ]);
    } catch (error) {
      console.error('Error saving theme:', error);
    }
  };

  const setThemeModePreference = async (mode) => {
    setThemeMode(mode);
    try {
      await AsyncStorage.setItem(THEME_MODE_KEY, mode);
      if (mode === 'system') {
        setIsDarkMode(systemColorScheme === 'dark');
      } else {
        setIsDarkMode(mode === 'dark');
        await AsyncStorage.setItem(THEME_STORAGE_KEY, mode === 'dark' ? 'dark' : 'light');
      }
    } catch (error) {
      console.error('Error saving theme mode:', error);
    }
  };

  // Memoize theme object to prevent unnecessary re-renders
  const theme = useMemo(() => {
    const baseTheme = isDarkMode ? Colors.dark : Colors.light;
    return {
      ...baseTheme,
      // Add computed properties
      secondary: baseTheme.secondary || baseTheme.primary,
      subtleBackground: isDarkMode ? '#2a2a2a' : '#f5f5f5',
    };
  }, [isDarkMode]);

  return (
    <ThemeContext.Provider value={{ 
      isDarkMode, 
      toggleTheme, 
      setTheme,
      setThemeModePreference,
      themeMode,
      theme,
      isLoading 
    }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
};

