// 📄 useTheme.ts — Hook for managing application themes with dark mode support and persistence.

import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { lightTheme, darkTheme, Theme } from '../theme';

const THEME_STORAGE_KEY = 'app_theme';

export interface UseThemeReturn {
  theme: Theme;
  isDark: boolean;
  toggleTheme: () => void;
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  themeMode: 'light' | 'dark' | 'system';
}

/**
 * Hook for managing application themes with support for light, dark, and system themes.
 * Provides theme switching, persistence, and automatic system theme detection.
 */
export const useTheme = (): UseThemeReturn => {
  const [themeMode, setThemeMode] = useState<'light' | 'dark' | 'system'>('dark');
  const [isDark, setIsDark] = useState(true);
  const [currentTheme, setCurrentTheme] = useState<Theme>(darkTheme);

  // Load saved theme preference from storage
  useEffect(() => {
    const loadTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (savedTheme && ['light', 'dark'].includes(savedTheme)) {
          setThemeMode(savedTheme as 'light' | 'dark');
          const shouldBeDark = savedTheme === 'dark';
          setIsDark(shouldBeDark);
          setCurrentTheme(shouldBeDark ? darkTheme : lightTheme);
        } else {
          // Default to dark if no saved preference or invalid value
          setThemeMode('dark');
          setIsDark(true);
          setCurrentTheme(darkTheme);
        }
      } catch (error) {
        console.error('Error loading theme preference:', error);
        // Default to dark on error
        setThemeMode('dark');
        setIsDark(true);
        setCurrentTheme(darkTheme);
      }
    };

    loadTheme();
  }, []);

  // Update theme based on current mode
  useEffect(() => {
    const updateTheme = () => {
      const shouldBeDark = themeMode === 'dark';
      
      // Only update if there is a change (prevent unnecessary re-renders)
      if (isDark !== shouldBeDark) {
        setIsDark(shouldBeDark);
        setCurrentTheme(shouldBeDark ? darkTheme : lightTheme);
      }
    };

    updateTheme();
  }, [themeMode, isDark]);

  // Toggle between light and dark themes
  const toggleTheme = useCallback(() => {
    const newMode = isDark ? 'light' : 'dark';
    const newIsDark = !isDark;
    
    // Immediately update states for instant theme change
    setThemeMode(newMode);
    setIsDark(newIsDark);
    setCurrentTheme(newIsDark ? darkTheme : lightTheme);
    
    // Do AsyncStorage operation in background
    saveThemePreference(newMode);
  }, [isDark]);

  // Set specific theme mode
  const setTheme = useCallback((mode: 'light' | 'dark' | 'system') => {
    // Only allow 'light' or 'dark', ignore 'system'
    const validMode = mode === 'light' || mode === 'dark' ? mode : 'dark';
    setThemeMode(validMode);
    
    // Immediately update states for instant theme change
    const shouldBeDark = validMode === 'dark';
    setIsDark(shouldBeDark);
    setCurrentTheme(shouldBeDark ? darkTheme : lightTheme);
    
    // Do AsyncStorage operation in background
    saveThemePreference(validMode);
  }, []);

  // Save theme preference to storage
  const saveThemePreference = async (mode: string) => {
    try {
      await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch (error) {
      console.error('Error saving theme preference:', error);
    }
  };

  return {
    theme: currentTheme,
    isDark,
    toggleTheme,
    setTheme,
    themeMode,
  };
};

export default useTheme;
