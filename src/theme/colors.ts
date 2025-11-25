// 📄 theme/colors.ts — Professional color system with pastel tones and energy-efficient design.

// Base Colors - Pastel & Eye-Friendly Palette
export const colors = {
  // Brand Colors - Geo Tracks Orange
  primary: '#D96C05',        // Geo Tracks orange - Main accent color
  primaryDark: '#D96C05',    // Same orange for dark mode
  primaryLight: '#FF8855',   // Lighter variant
  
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
    700: '#525252',          // Web site dark borders
    800: '#262626',          // Web site dark cards
    900: '#1f1f1f',          // Web site dark surface
    950: '#0a0a0a',          // Web site darkest background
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
  shadow: {
    light: {
      color: 'rgba(0, 0, 0, 0.15)',     // Light mode shadow color - more visible
      offset: { width: 0, height: 4 },   // Light mode shadow offset
      opacity: 0.2,                      // Light mode shadow opacity - increased
      radius: 12,                        // Light mode shadow blur radius
      elevation: 6,                      // Android elevation for light mode
    },
    dark: {
      color: 'rgba(0, 0, 0, 0.3)',      // Dark mode shadow color - lighter black (background already dark)
      offset: { width: 0, height: 1 },   // Dark mode shadow offset - closer
      opacity: 0.2,                      // Dark mode shadow opacity - more subtle
      radius: 4,                         // Dark mode shadow blur radius - tighter
      elevation: 4,                     // Android elevation for dark mode - lower
    },
  },
  // Legacy shadow colors for backward compatibility
  shadowLight: 'rgba(0, 0, 0, 0.1)',
  shadowDark: 'rgba(0, 0, 0, 0.8)',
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
  cardShadow: colors.shadow.light.color,
  subcardBackground: colors.gray[100],  // Lighter than main card for subcards
  // Shadow properties for light mode
  shadow: colors.shadow.light,
  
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

// Dark Theme Semantic Colors - Web Site Style
export const darkSemanticColors = {
  // Primary
  primary: '#D96C05',                     // Geo Tracks orange
  primaryDark: '#D96C05',                 // Same orange
  primaryLight: '#FF8855',                // Lighter variant
  
  // Backgrounds - Web Site Dark
  backgroundPrimary: '#050505',            // Page background color
  backgroundSecondary: '#0D0D0D',          // Card background color
  backgroundTertiary: colors.gray[800],    // #262626 - Web site dark card
  
  // Surfaces - Web Site Dark
  surfacePrimary: '#0D0D0D',               // Card background color
  surfaceSecondary: '#0D0D0D',            // Card background color
  surfaceTertiary: colors.gray[700],       // #525252 - Web site dark border
  
  // Cards - Web Site Dark
  cardBackground: '#0D0D0D',              // Card background color
  cardBorder: colors.gray[700],           // #525252 - Web site dark border
  cardShadow: colors.shadow.dark.color,
  subcardBackground: '#1A1A1A',           // Lighter than main card for subcards
  // Shadow properties for dark mode
  shadow: colors.shadow.dark,
  
  // Text - Web Site Dark
  textPrimary: '#FFFFFF',                 // Title and button text - white
  textSecondary: '#8F8F8F',               // Normal text color
  textTertiary: '#8F8F8F',                // Web site tertiary text
  textInverse: '#FFFFFF',                 // Button text - white
  textDisabled: '#525252',                // Web site disabled text
  
  // Borders - Web Site Dark
  borderLight: colors.gray[700],          // #525252 - Web site border
  borderMedium: colors.gray[600],         // #555555
  borderDark: colors.gray[500],           // #666666
  
  // Interactive
  brand: '#D96C05',                       // Geo Tracks orange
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
  statusBar: colors.gray[950],            // #0a0a0a - Web site darkest background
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
    shadow: colors.shadow.light,
    border: colors.gray[200],            // #E6E6E6
  },
  notification: {
    background: '#FFF3E8',               // Pastel orange notification
    text: colors.black,
    border: colors.gray[200],
  },
};

// Component-specific colors - Web Site Dark
export const darkComponentColors = {
  button: {
    primary: {
      background: '#D96C05',            // Geo Tracks orange
      text: colors.white,
      border: '#D96C05',
    },
    secondary: {
      background: colors.gray[800],      // #262626 - Web site dark card
      text: '#D96C05',                   // Geo Tracks orange
      border: '#D96C05',
    },
    disabled: {
      background: colors.gray[800],      // #262626
      text: colors.gray[500],            // #666666
      border: colors.gray[700],          // #525252
    },
  },
  input: {
    background: '#0D0D0D',               // Card background color - same as card
    border: colors.gray[700],            // #525252 - Web site border
    text: '#FFFFFF',                     // Web site white text
    placeholder: '#8F8F8F',              // Web site tertiary text
    focus: '#D96C05',                    // Geo Tracks orange
  },
  card: {
    background: colors.gray[800],        // #262626 - Web site dark card
    shadow: colors.shadow.dark,
    border: colors.gray[700],            // #525252 - Web site border
  },
  notification: {
    background: colors.gray[800],       // #262626 - Web site dark card
    text: '#D96C05',                     // Geo Tracks orange
    border: colors.gray[700],            // #525252
  },
};

export default colors;