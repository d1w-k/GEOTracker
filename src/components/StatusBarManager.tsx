// 📄 StatusBarManager.tsx — Manages StatusBar appearance based on theme and app state.

import React from 'react';
import { StatusBar } from 'react-native';
import { useThemeContext } from '../contexts/ThemeContext';

interface StatusBarManagerProps {
  appState: 'splash' | 'error' | 'home';
}

/**
 * Manages StatusBar appearance dynamically based on theme and app state.
 * Automatically updates when theme changes (dark/light mode).
 */
const StatusBarManager: React.FC<StatusBarManagerProps> = ({ appState }) => {
  const { isDark } = useThemeContext();

  // Splash screen uses specific blue background
  const isSplash = appState === 'splash';

  return (
    <StatusBar 
      barStyle={isDark ? 'light-content' : 'dark-content'}
      backgroundColor={isSplash ? '#2196F3' : 'transparent'}
      translucent={!isSplash}
    />
  );
};

export default StatusBarManager;

