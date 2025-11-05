// 📄 useResponsive.ts — Hook for responsive design utilities including screen size detection and breakpoint management.

import { useState, useEffect } from 'react';
import { Dimensions, ScaledSize } from 'react-native';
import { layout } from '../theme';

export interface UseResponsiveReturn {
  screenWidth: number;
  screenHeight: number;
  isSmallScreen: boolean;
  isMediumScreen: boolean;
  isLargeScreen: boolean;
  isXLargeScreen: boolean;
  isTablet: boolean;
  isLandscape: boolean;
  isPortrait: boolean;
  breakpoint: 'sm' | 'md' | 'lg' | 'xl';
  getResponsiveValue: <T>(values: ResponsiveValues<T>) => T;
}

export interface ResponsiveValues<T> {
  sm?: T;
  md?: T;
  lg?: T;
  xl?: T;
  default?: T;
}

/**
 * Hook for responsive design utilities including screen size detection, breakpoint management, and responsive value calculation.
 * Supports orientation detection and dynamic value adjustment based on screen dimensions.
 */
export const useResponsive = (): UseResponsiveReturn => {
  const [screenData, setScreenData] = useState(() => {
    const { width, height } = Dimensions.get('window');
    return { width, height };
  });

  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setScreenData({ width: window.width, height: window.height });
    });

    return () => subscription?.remove();
  }, []);

  const { width: screenWidth, height: screenHeight } = screenData;

  // Breakpoint detection
  const isSmallScreen = screenWidth < layout.breakpoints.sm;
  const isMediumScreen = screenWidth >= layout.breakpoints.sm && screenWidth < layout.breakpoints.md;
  const isLargeScreen = screenWidth >= layout.breakpoints.md && screenWidth < layout.breakpoints.lg;
  const isXLargeScreen = screenWidth >= layout.breakpoints.lg;
  const isTablet = screenWidth >= layout.breakpoints.md;

  // Orientation detection
  const isLandscape = screenWidth > screenHeight;
  const isPortrait = screenHeight > screenWidth;

  // Current breakpoint
  const getBreakpoint = (): 'sm' | 'md' | 'lg' | 'xl' => {
    if (isSmallScreen) return 'sm';
    if (isMediumScreen) return 'md';
    if (isLargeScreen) return 'lg';
    return 'xl';
  };

  const breakpoint = getBreakpoint();

  // Get responsive value based on current breakpoint
  const getResponsiveValue = <T>(values: ResponsiveValues<T>): T => {
    switch (breakpoint) {
      case 'sm':
        return values.sm ?? values.default;
      case 'md':
        return values.md ?? values.sm ?? values.default;
      case 'lg':
        return values.lg ?? values.md ?? values.sm ?? values.default;
      case 'xl':
        return values.xl ?? values.lg ?? values.md ?? values.sm ?? values.default;
      default:
        return values.default;
    }
  };

  return {
    screenWidth,
    screenHeight,
    isSmallScreen,
    isMediumScreen,
    isLargeScreen,
    isXLargeScreen,
    isTablet,
    isLandscape,
    isPortrait,
    breakpoint,
    getResponsiveValue,
  };
};

export default useResponsive;


