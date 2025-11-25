// 📄 Button.tsx — Modern button component with multiple variants, loading states, and icon support.

import React, { memo } from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle,
  TouchableOpacityProps,
} from 'react-native';
import { useThemeContext } from '../../contexts/ThemeContext';

export interface ButtonProps extends TouchableOpacityProps {
  title: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'small' | 'medium' | 'large';
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

/**
 * Renders a customizable button with multiple variants, sizes, and states.
 * Supports loading indicators, icons, and theme integration.
 */
const Button: React.FC<ButtonProps> = memo(({
  title,
  variant = 'primary',
  size = 'medium',
  loading = false,
  disabled = false,
  icon,
  iconPosition = 'left',
  fullWidth = false,
  style,
  textStyle,
  ...props
}) => {
  const { theme } = useThemeContext();
  const getVariantStyle = () => {
    const variantStyles = {
      primary: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
      secondary: { backgroundColor: theme.colors.textPrimary, borderColor: theme.colors.textPrimary },
      outline: { backgroundColor: 'transparent', borderColor: theme.colors.primary },
      ghost: { backgroundColor: 'transparent', borderColor: 'transparent' },
      danger: { backgroundColor: theme.colors.error, borderColor: theme.colors.error },
    };
    return variantStyles[variant];
  };

  const buttonStyle = [
    styles.base,
    styles[variant],
    styles[size],
    getVariantStyle(),
    fullWidth && styles.fullWidth,
    (disabled || loading) && styles.disabled,
    style,
  ];

  const getTextColor = () => {
    const textColors = {
      primary: theme.colors.textInverse,
      secondary: theme.colors.textInverse,
      outline: theme.colors.primary,
      ghost: theme.colors.primary,
      danger: theme.colors.textInverse,
    };
    return { color: textColors[variant] };
  };

  const textStyleCombined = [
    styles.text,
    styles[`${size}Text`],
    getTextColor(),
    (disabled || loading) && styles.disabledText,
    textStyle,
  ];

  const renderContent = () => {
    if (loading) {
      return (
        <>
          <ActivityIndicator 
            size="small" 
            color={variant === 'primary' || variant === 'secondary' || variant === 'danger' ? theme.colors.textInverse : theme.colors.primary} 
          />
          <Text style={[textStyleCombined, styles.loadingText]}>
            {title}
          </Text>
        </>
      );
    }

    if (icon) {
      return (
        <>
          {iconPosition === 'left' && icon}
          <Text style={[textStyleCombined, icon ? styles.iconText : null]}>
            {title}
          </Text>
          {iconPosition === 'right' && icon}
        </>
      );
    }

    return <Text style={textStyleCombined}>{title}</Text>;
  };

  return (
    <TouchableOpacity
      style={buttonStyle}
      disabled={disabled || loading}
      activeOpacity={0.8}
      {...props}
    >
      {renderContent()}
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
  },
  
  // Variants - Dynamic with theme colors
  primary: {
    // backgroundColor and borderColor applied with theme
  },
  secondary: {
    // backgroundColor and borderColor applied with theme
  },
  outline: {
    backgroundColor: 'transparent',
    // borderColor applied with theme
  },
  ghost: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
  danger: {
    // backgroundColor and borderColor applied with theme
  },
  
  // Sizes
  small: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 32,
  },
  medium: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 44,
  },
  large: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    minHeight: 52,
  },
  
  // Text styles - Dynamic with theme colors
  text: {
    fontWeight: '600',
    textAlign: 'center',
  },
  
  // Size text
  smallText: {
    fontSize: 14,
  },
  mediumText: {
    fontSize: 16,
  },
  largeText: {
    fontSize: 18,
  },
  
  // States
  disabled: {
    opacity: 0.6,
  },
  disabledText: {
    opacity: 0.8,
  },
  fullWidth: {
    width: '100%',
  },
  
  // Icon and loading text spacing
  loadingText: {
    marginLeft: 8,
  },
  iconText: {
    marginHorizontal: 8,
  },
});

Button.displayName = 'Button';

export default Button;


