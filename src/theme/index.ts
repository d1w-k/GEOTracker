// 📄 theme/index.ts — Central theme configuration combining all design tokens into a cohesive system.

import { colors, semanticColors, darkSemanticColors } from './colors';
import { textStyles, textColors, darkTextColors } from './typography';
import { spacing, semanticSpacing, layout, zIndex } from './spacing';

export interface Theme {
  colors: typeof semanticColors;
  textStyles: typeof textStyles;
  textColors: typeof textColors;
  spacing: typeof spacing;
  semanticSpacing: typeof semanticSpacing;
  layout: typeof layout;
  zIndex: typeof zIndex;
}

// Light theme
export const lightTheme: Theme = {
  colors: semanticColors,
  textStyles,
  textColors,
  spacing,
  semanticSpacing,
  layout,
  zIndex,
};

// Dark theme
export const darkTheme: Theme = {
  colors: darkSemanticColors,
  textStyles,
  textColors: darkTextColors,
  spacing,
  semanticSpacing,
  layout,
  zIndex,
};

// Default theme
export const defaultTheme = lightTheme;

// Theme provider context type
export interface ThemeContextType {
  theme: Theme;
  isDark: boolean;
  toggleTheme: () => void;
}

// Export individual theme tokens
export {
  colors,
  semanticColors,
  darkSemanticColors,
  textStyles,
  textColors,
  darkTextColors,
  spacing,
  semanticSpacing,
  layout,
  zIndex,
};

export default defaultTheme;


