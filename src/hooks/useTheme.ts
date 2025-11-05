// 📄 useTheme.ts — Hook for managing application themes with dark mode support and persistence.

import { useState, useEffect, useCallback } from 'react';
import { Appearance } from 'react-native';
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
  const [themeMode, setThemeMode] = useState<'light' | 'dark' | 'system'>('system');
  const [isDark, setIsDark] = useState(false);
  const [currentTheme, setCurrentTheme] = useState<Theme>(lightTheme);

  // Load saved theme preference from storage
  useEffect(() => {
    const loadTheme = async () => {
      try {
        const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (savedTheme && ['light', 'dark', 'system'].includes(savedTheme)) {
          setThemeMode(savedTheme as 'light' | 'dark' | 'system');
        }
      } catch (error) {
        console.error('Error loading theme preference:', error);
      }
    };

    loadTheme();
  }, []);

  // Update theme based on current mode and system preference
  useEffect(() => {
    const updateTheme = () => {
      let shouldBeDark = false;

      if (themeMode === 'system') {
        const systemTheme = Appearance.getColorScheme();
        shouldBeDark = systemTheme === 'dark';
      } else {
        shouldBeDark = themeMode === 'dark';
      }

      // Only update if there is a change (prevent unnecessary re-renders)
      if (isDark !== shouldBeDark) {
        setIsDark(shouldBeDark);
        setCurrentTheme(shouldBeDark ? darkTheme : lightTheme);
      }
    };

    updateTheme();

    // Listen for system theme changes
    const subscription = Appearance.addChangeListener(({ colorScheme }) => {
      if (themeMode === 'system') {
        const shouldBeDark = colorScheme === 'dark';
        if (isDark !== shouldBeDark) {
          setIsDark(shouldBeDark);
          setCurrentTheme(shouldBeDark ? darkTheme : lightTheme);
        }
      }
    });

    return () => subscription?.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [themeMode]);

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
    setThemeMode(mode);
    
    // Immediately update states for instant theme change
    let shouldBeDark = false;
    if (mode === 'system') {
      const systemTheme = Appearance.getColorScheme();
      shouldBeDark = systemTheme === 'dark';
    } else {
      shouldBeDark = mode === 'dark';
    }
    
    setIsDark(shouldBeDark);
    setCurrentTheme(shouldBeDark ? darkTheme : lightTheme);
    
    // Do AsyncStorage operation in background
    saveThemePreference(mode);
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
