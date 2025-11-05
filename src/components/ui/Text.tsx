// 📄 Text.tsx — Modern text component with multiple variants, responsive sizing, and theme integration.

import React, { memo } from 'react';
import {
  Text as RNText,
  StyleSheet,
  TextStyle,
  TextProps as RNTextProps,
  StyleProp,
} from 'react-native';
import { useThemeContext } from '../../contexts/ThemeContext';
import useResponsive from '../../hooks/useResponsive';

export interface TextProps extends RNTextProps {
  // Text types
  variant?: 'title' | 'subtitle' | 'body' | 'caption' | 'label' | 'button' | 'code';
  size?: 'xs' | 'sm' | 'base' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl';
  weight?: 'thin' | 'extralight' | 'light' | 'normal' | 'medium' | 'semibold' | 'bold' | 'extrabold' | 'black';
  
  // Color variants
  color?: 'primary' | 'secondary' | 'tertiary' | 'inverse' | 'disabled' | 'brand' | 'success' | 'warning' | 'error' | 'info';
  customColor?: string;
  
  // Style properties
  align?: 'left' | 'center' | 'right' | 'justify';
  transform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize';
  decoration?: 'none' | 'underline' | 'line-through';
  
  // Custom styles
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  
  // Responsive
  responsive?: boolean;
  
  // Custom style
  style?: any;
}

/**
 * Renders customizable text with multiple variants, sizes, and theme integration.
 * Supports responsive design and accessibility features.
 */
const Text: React.FC<TextProps> = memo(({
  variant = 'body',
  size,
  weight,
  color = 'primary',
  customColor,
  align = 'left',
  transform = 'none',
  decoration = 'none',
  bold = false,
  italic = false,
  underline = false,
  strikethrough = false,
  responsive = true,
  style,
  children,
  ...props
}) => {
  const { theme, isDark } = useThemeContext();
  const { getResponsiveValue } = useResponsive();

  // Size determination
  const getSize = () => {
    if (size) {
      const sizeMap = {
        xs: 12,
        sm: 14,
        base: 16,
        lg: 18,
        xl: 20,
        '2xl': 24,
        '3xl': 30,
        '4xl': 36,
        '5xl': 48,
        '6xl': 60,
      };
      return sizeMap[size];
    }
    
    // Default size based on variant
    const variantSizes = {
      title: 24,
      subtitle: 18,
      body: 16,
      caption: 12,
      label: 14,
      button: 16,
      code: 14,
    };
    return variantSizes[variant] || 16;
  };

  // Determine weight
  const getWeight = () => {
    if (weight) {
      const weightMap = {
        thin: '100' as const,
        extralight: '200' as const,
        light: '300' as const,
        normal: '400' as const,
        medium: '500' as const,
        semibold: '600' as const,
        bold: '700' as const,
        extrabold: '800' as const,
        black: '900' as const,
      };
      return weightMap[weight];
    }
    
    if (bold) return '700' as const;
    
    // Default weight based on variant
    const variantWeights = {
      title: '700' as const,
      subtitle: '500' as const,
      body: '400' as const,
      caption: '500' as const,
      label: '500' as const,
      button: '600' as const,
      code: '400' as const,
    };
    return variantWeights[variant] || '400' as const;
  };

  // Color determination
  const getColor = () => {
    if (customColor) return customColor;
    
    const colorMap = {
      primary: theme.colors.textPrimary,
      secondary: theme.colors.textSecondary,
      tertiary: theme.colors.textTertiary,
      inverse: theme.colors.textInverse,
      disabled: theme.colors.textDisabled,
      brand: theme.colors.brand,
      success: theme.colors.success,
      warning: theme.colors.warning,
      error: theme.colors.error,
      info: theme.colors.info,
    };

    return colorMap[color] || theme.colors.textPrimary;
  };

  // Responsive size
  const getResponsiveSize = () => {
    if (!responsive) return getSize();
    
    const baseSize = getSize();
    return getResponsiveValue({
      sm: baseSize * 0.9,
      md: baseSize,
      lg: baseSize * 1.1,
      default: baseSize,
    });
  };

  // Create style
  const textStyle: TextStyle = {
    fontSize: getResponsiveSize(),
    fontWeight: getWeight(),
    color: getColor(),
    textAlign: align,
    textTransform: transform,
    textDecorationLine: underline ? 'underline' : strikethrough ? 'line-through' : decoration === 'none' 
      ? 'none' 
      : decoration === 'underline' 
        ? 'underline' 
        : 'line-through',
    fontStyle: italic ? 'italic' : 'normal',
    ...style,
  };

  return (
    <RNText style={textStyle} {...props}>
      {children}
    </RNText>
  );
});

Text.displayName = 'Text';

// 🧩 Pre-configured text components for common use cases
export const Title: React.FC<Omit<TextProps, 'variant'>> = memo((props) => (
  <Text variant="title" {...props} />
));

export const Subtitle: React.FC<Omit<TextProps, 'variant'>> = memo((props) => (
  <Text variant="subtitle" {...props} />
));

export const Body: React.FC<Omit<TextProps, 'variant'>> = memo((props) => (
  <Text variant="body" {...props} />
));

export const Caption: React.FC<Omit<TextProps, 'variant'>> = memo((props) => (
  <Text variant="caption" {...props} />
));

export const Label: React.FC<Omit<TextProps, 'variant'>> = memo((props) => (
  <Text variant="label" {...props} />
));

export const ButtonText: React.FC<Omit<TextProps, 'variant'>> = memo((props) => (
  <Text variant="button" {...props} />
));

export const Code: React.FC<Omit<TextProps, 'variant'>> = memo((props) => (
  <Text variant="code" {...props} />
));

export default Text;
