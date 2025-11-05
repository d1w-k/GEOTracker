// 📄 Card.tsx — Flexible card component with multiple variants, animations, and theme integration.

import React, { memo } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  TouchableOpacityProps,
  Animated,
} from 'react-native';
import { useThemeContext } from '../../contexts/ThemeContext';

export interface CardProps extends Omit<TouchableOpacityProps, 'style'> {
  children: React.ReactNode;
  
  // Visual variants
  variant?: 'default' | 'elevated' | 'outlined' | 'filled' | 'flat';
  
  // Size options
  size?: 'sm' | 'md' | 'lg';
  
  // Color variants
  color?: 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'info' | 'neutral';
  
  // Shape options
  shape?: 'rounded' | 'square' | 'pill';
  
  // Shadow levels
  shadow?: 'none' | 'sm' | 'md' | 'lg';
  
  // Interaction properties
  pressable?: boolean;
  pressEffect?: 'none' | 'scale' | 'opacity';
  
  // Flex properties
  flex?: number;
  flexGrow?: number;
  flexShrink?: number;
  alignSelf?: 'auto' | 'flex-start' | 'flex-end' | 'center' | 'stretch' | 'baseline';
  
  // Sizing
  width?: number | string;
  height?: number | string;
  minHeight?: number;
  maxHeight?: number;
  minWidth?: number;
  maxWidth?: number;
  
  // Custom styles
  style?: ViewStyle | ViewStyle[];
  
  // Durumlar
  disabled?: boolean;
  loading?: boolean;
  
  // Event handlers
  onPress?: () => void;
  onLongPress?: () => void;
  onPressIn?: () => void;
  onPressOut?: () => void;
}

/**
 * Renders a flexible card container with customizable variants, animations, and interactions.
 * Supports press effects, theme integration, and responsive design.
 */
const Card: React.FC<CardProps> = memo(({
  children,
  variant = 'default',
  size = 'md',
  color = 'neutral',
  shape = 'rounded',
  shadow = 'md',
  pressable = false,
  pressEffect = 'scale',
  flex,
  flexGrow,
  flexShrink,
  alignSelf,
  width,
  height,
  minHeight,
  maxHeight,
  minWidth,
  maxWidth,
  style,
  disabled = false,
  loading = false,
  onPress,
  onLongPress,
  onPressIn,
  onPressOut,
  ...props
}) => {
  const { theme, isDark } = useThemeContext();

  // Animation values
  const scaleValue = React.useRef(new Animated.Value(1)).current;
  const opacityValue = React.useRef(new Animated.Value(1)).current;

  // Press efektleri
  const handlePressIn = () => {
    if (pressEffect === 'scale') {
      Animated.spring(scaleValue, {
        toValue: 0.95,
        useNativeDriver: true,
        tension: 300,
        friction: 10,
      }).start();
    } else if (pressEffect === 'opacity') {
      Animated.timing(opacityValue, {
        toValue: 0.7,
        duration: 100,
        useNativeDriver: true,
      }).start();
    }
    onPressIn?.();
  };

  const handlePressOut = () => {
    if (pressEffect === 'scale') {
      Animated.spring(scaleValue, {
        toValue: 1,
        useNativeDriver: true,
        tension: 300,
        friction: 10,
      }).start();
    } else if (pressEffect === 'opacity') {
      Animated.timing(opacityValue, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }).start();
    }
    onPressOut?.();
  };

  // Style calculation
  const cardStyle = [
    styles.base,
    styles[`variant_${variant}`],
    styles[`size_${size}`],
    styles[`color_${color}`],
    styles[`shape_${shape}`],
    styles[`shadow_${shadow}`],
    // Flex properties
    flex !== undefined && { flex },
    flexGrow !== undefined && { flexGrow },
    flexShrink !== undefined && { flexShrink },
    alignSelf !== undefined && { alignSelf },
    // Sizing
    width !== undefined && { width },
    height !== undefined && { height },
    minHeight !== undefined && { minHeight },
    maxHeight !== undefined && { maxHeight },
    minWidth !== undefined && { minWidth },
    maxWidth !== undefined && { maxWidth },
    // Durumlar
    disabled && styles.disabled,
    loading && styles.loading,
    // Custom style
    style,
  ];

  // Tema renklerini uygula
  const getColorStyle = () => {
    const colorMap = {
      primary: { borderLeftColor: theme.colors.primary },
      secondary: { borderLeftColor: theme.colors.textPrimary },
      success: { borderLeftColor: theme.colors.success },
      warning: { borderLeftColor: theme.colors.warning },
      error: { borderLeftColor: theme.colors.error },
      info: { borderLeftColor: theme.colors.info },
      neutral: {},
    };
    return colorMap[color] || {};
  };

  // Make shadow color compatible with theme
  const getShadowColor = () => {
    return theme.colors.cardShadow;
  };

  // Calculate style based on variant
  const getVariantStyle = () => {
    switch (variant) {
      case 'outlined':
        return {
          backgroundColor: theme.colors.cardBackground,
          borderColor: theme.colors.cardBorder,
        };
      case 'filled':
        return {
          backgroundColor: theme.colors.surfaceSecondary,
          borderColor: theme.colors.cardBorder,
        };
      case 'flat':
        return {
          backgroundColor: 'transparent',
          borderColor: 'transparent',
        };
      default:
        return {
          backgroundColor: theme.colors.cardBackground,
          borderColor: theme.colors.cardBorder,
        };
    }
  };

  const themedStyle = {
    ...getVariantStyle(),
    shadowColor: getShadowColor(),
    ...getColorStyle(),
  };

  // Use TouchableOpacity if pressable, otherwise View
  if (pressable || onPress) {
    return (
      <Animated.View
        style={[
          cardStyle,
          themedStyle,
          pressEffect === 'scale' && { transform: [{ scale: scaleValue }] },
          pressEffect === 'opacity' && { opacity: opacityValue },
        ]}
      >
        <TouchableOpacity
          style={styles.pressable}
          disabled={disabled || loading}
          activeOpacity={pressEffect === 'none' ? 1 : 0.8}
          onPress={onPress}
          onLongPress={onLongPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          {...props}
        >
          {children}
        </TouchableOpacity>
      </Animated.View>
    );
  }

  return (
    <View style={[cardStyle, themedStyle]}>
      {children}
    </View>
  );
});

Card.displayName = 'Card';

const styles = StyleSheet.create({
  base: {
    // Basic flex behavior - automatic sizing based on content
    alignSelf: 'stretch',
    flexShrink: 1,
    flexGrow: 0,
    minHeight: 0,
    maxWidth: '100%',
    width: '100%',
    // Prevent text clipping
    overflow: 'visible',
  },
  
  pressable: {
    flex: 1,
    minHeight: 0,
  },

  // Varyantlar - Tema renkleri ile uyumlu
  variant_default: {
    // Tema renkleri uygulanacak
  },
  variant_elevated: {
    // Shadow colors will be applied with theme
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  variant_outlined: {
    // Theme colors will be applied - backgroundColor is not transparent
    borderWidth: 1,
  },
  variant_filled: {
    // Tema renkleri uygulanacak
  },
  variant_flat: {
    backgroundColor: 'transparent',
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },

  // Boyutlar - sadece padding
  size_sm: {
    padding: 12,
  },
  size_md: {
    padding: 16,
  },
  size_lg: {
    padding: 20,
  },

  // Renkler - sol border vurgusu (Geo Tracks renk sistemi)
  color_primary: {
    borderLeftWidth: 4,
    // borderLeftColor tema ile uygulanacak
  },
  color_secondary: {
    borderLeftWidth: 4,
    // borderLeftColor tema ile uygulanacak
  },
  color_success: {
    borderLeftWidth: 4,
    // borderLeftColor tema ile uygulanacak
  },
  color_warning: {
    borderLeftWidth: 4,
    // borderLeftColor tema ile uygulanacak
  },
  color_error: {
    borderLeftWidth: 4,
    // borderLeftColor tema ile uygulanacak
  },
  color_info: {
    borderLeftWidth: 4,
    // borderLeftColor tema ile uygulanacak
  },
  color_neutral: {
    // Default color, no border
  },

  // Shapes
  shape_rounded: {
    borderRadius: 12,
  },
  shape_square: {
    borderRadius: 4,
  },
  shape_pill: {
    borderRadius: 9999,
  },

  // Shadows - Compatible with theme colors
  shadow_none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  shadow_sm: {
    // Shadow color will be applied with theme
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  shadow_md: {
    // Shadow color will be applied with theme
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  shadow_lg: {
    // Shadow color will be applied with theme
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },

  // Durumlar
  disabled: {
    opacity: 0.6,
  },
  loading: {
    opacity: 0.8,
  },
});

export default Card;