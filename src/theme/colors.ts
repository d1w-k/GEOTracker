// 📄 theme/colors.ts — Professional color system with pastel tones and energy-efficient design.

// Base Colors - Pastel & Eye-Friendly Palette
export const colors = {
  // Brand Colors - Pastel Orange
  primary: '#FF8855',        // Pastel orange - Main accent color
  primaryDark: '#E07244',    // Warmer accent - Dark mode
  primaryLight: '#FF9966',   // Light pastel orange - Light mode alternative
  
  // Neutral Colors - Pastel Tones
  black: '#1E1E1E',          // Main text color - Soft black
  white: '#FFFFFF',          // Main background
  gray: {
    50: '#FAFAFA',           // Soft white - Light mode surface
    100: '#F2F2F2',          // Light gray - Disabled backgrounds
    200: '#E6E6E6',          // Medium light gray - Borders
    300: '#D1D1D1',          // Medium gray - Disabled text
    400: '#AAAAAA',          // Dark gray - Placeholders
    500: '#666666',          // Medium dark gray - Secondary text
    600: '#555555',          // Dark gray - Secondary text
    700: '#333333',          // Very dark gray - Dark mode borders
    800: '#2A2A2A',          // Dark gray - Dark mode cards
    900: '#212121',          // Very dark gray - Dark mode surface
    950: '#181818',          // Darkest gray - Dark mode background
  },
  
  // Status Colors - Pastel Tones
  success: '#7ACB94',        // Soft green - GPS active, connection successful
  successDark: '#7ACB94',    // Same pastel green - Dark mode
  error: '#F28B82',          // Pastel red - Error messages
  warning: '#FFD166',        // Pastel yellow - Low battery warning
  warningDark: '#FFD166',    // Same pastel yellow - Dark mode
  info: '#81BDF2',           // Pastel blue - Information messages
  infoDark: '#81BDF2',       // Same pastel blue - Dark mode
  
  // Special Colors
  transparent: 'transparent',
  overlay: 'rgba(0, 0, 0, 0.5)',
  shadow: '#EFEFEF',         // Light mode shadow - Softer
  shadowDark: '#000000',     // Dark mode shadow
};

// Light Theme Semantic Colors
export const semanticColors = {
  // Primary
  primary: colors.primary,
  primaryDark: colors.primaryDark,
  primaryLight: colors.primaryLight,
  
  // Backgrounds
  backgroundPrimary: colors.white,
  backgroundSecondary: colors.gray[50],
  backgroundTertiary: colors.gray[100],
  
  // Surfaces
  surfacePrimary: colors.white,
  surfaceSecondary: colors.gray[50],
  surfaceTertiary: colors.gray[100],
  
  // Cards
  cardBackground: colors.white,
  cardBorder: colors.gray[200],
  cardShadow: colors.shadow,
  
  // Text
  textPrimary: colors.black,
  textSecondary: colors.gray[600],
  textTertiary: colors.gray[500],
  textInverse: colors.white,
  textDisabled: colors.gray[300],
  
  // Borders
  borderLight: colors.gray[200],
  borderMedium: colors.gray[300],
  borderDark: colors.gray[400],
  
  // Interactive
  brand: colors.primary,
  success: colors.success,
  warning: colors.warning,
  error: colors.error,
  info: colors.info,
  
  // Disabled
  disabled: colors.gray[300],
  disabledBackground: colors.gray[100],
  
  // Placeholders
  placeholder: colors.gray[400],
  
  // Status Bar
  statusBar: colors.primary,
  statusBarContent: 'light-content',
};

// Dark Theme Semantic Colors
export const darkSemanticColors = {
  // Primary
  primary: colors.primary,
  primaryDark: colors.primaryLight,  // Lighter orange in dark mode
  primaryLight: colors.primaryLight,
  
  // Backgrounds - Pastel Dark
  backgroundPrimary: colors.gray[950],    // #181818 - Deep gray-black
  backgroundSecondary: colors.gray[900],  // #212121 - Light contrast surface
  backgroundTertiary: colors.gray[800],   // #2A2A2A
  
  // Surfaces - Pastel Dark
  surfacePrimary: colors.gray[900],       // #212121 - Light contrast surface
  surfaceSecondary: colors.gray[800],     // #2A2A2A
  surfaceTertiary: colors.gray[700],      // #333333
  
  // Cards - Pastel Dark
  cardBackground: colors.gray[800],       // #2A2A2A
  cardBorder: colors.gray[700],           // #333333
  cardShadow: colors.shadowDark,          // #000000
  
  // Text - Pastel Dark
  textPrimary: '#EFEFEF',                 // Soft white
  textSecondary: '#B5B5B5',               // Pastel gray
  textTertiary: '#7A7A7A',                // Placeholder gray
  textInverse: colors.black,
  textDisabled: '#777777',                // Disabled gray
  
  // Borders
  borderLight: colors.gray[700],          // #333333
  borderMedium: colors.gray[600],         // #555555
  borderDark: colors.gray[500],           // #666666
  
  // Interactive
  brand: colors.primary,
  success: colors.successDark,
  warning: colors.warningDark,
  error: colors.error,
  info: colors.infoDark,
  
  // Disabled
  disabled: colors.gray[500],
  disabledBackground: colors.gray[700],
  
  // Placeholders
  placeholder: colors.gray[500],
  
  // Status Bar
  statusBar: colors.gray[950],
  statusBarContent: 'light-content',
};

// Component-specific colors - Pastel Light
export const componentColors = {
  button: {
    primary: {
      background: colors.primary,        // #FF8855
      text: colors.white,
      border: colors.primary,
    },
    secondary: {
      background: colors.white,
      text: colors.primary,
      border: colors.primary,
    },
    disabled: {
      background: '#F2F2F2',            // Pastel disabled
      text: '#A8A8A8',                  // Pastel disabled text
      border: colors.gray[200],
    },
  },
  input: {
    background: colors.white,
    border: colors.gray[200],            // #E6E6E6
    text: colors.black,                  // #1E1E1E
    placeholder: '#AAAAAA',              // Pastel placeholder
    focus: colors.primary,
  },
  card: {
    background: colors.white,
    shadow: colors.shadow,               // #EFEFEF
    border: colors.gray[200],            // #E6E6E6
  },
  notification: {
    background: '#FFF3E8',               // Pastel orange notification
    text: colors.black,
    border: colors.gray[200],
  },
};

// Component-specific colors - Pastel Dark
export const darkComponentColors = {
  button: {
    primary: {
      background: colors.primary,        // #FF8855
      text: colors.white,
      border: colors.primary,
    },
    secondary: {
      background: colors.gray[800],      // #2A2A2A
      text: colors.primary,
      border: colors.primary,
    },
    disabled: {
      background: '#2C2C2C',            // Pastel dark disabled
      text: '#777777',                  // Pastel dark disabled text
      border: colors.gray[600],
    },
  },
  input: {
    background: colors.gray[900],        // #212121
    border: colors.gray[700],            // #333333
    text: '#EFEFEF',                    // Soft white
    placeholder: '#777777',              // Pastel dark placeholder
    focus: colors.primary,
  },
  card: {
    background: colors.gray[900],        // #212121
    shadow: colors.shadowDark,
    border: colors.gray[700],            // #333333
  },
  notification: {
    background: '#2C2C2C',              // Pastel dark notification
    text: '#FF9966',                    // Pastel orange text
    border: colors.gray[700],
  },
};

export default colors;