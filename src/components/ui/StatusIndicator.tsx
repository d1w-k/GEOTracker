// 📄 StatusIndicator.tsx — Visual status indicators with animations and theme integration.

import React, { useEffect, useRef, memo } from 'react';
import {
  View,
  Text,
  Animated,
  StyleSheet,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { useThemeContext } from '../../contexts/ThemeContext';

export interface StatusIndicatorProps {
  status: 'online' | 'offline' | 'syncing' | 'error' | 'warning' | 'success';
  size?: 'small' | 'medium' | 'large';
  showText?: boolean;
  text?: string;
  animated?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

/**
 * Renders visual status indicators with animated effects and customizable appearance.
 * Supports various status types and theme integration.
 */
const StatusIndicator: React.FC<StatusIndicatorProps> = memo(({
  status,
  size = 'medium',
  showText = false,
  text,
  animated = false,
  style,
  textStyle,
}) => {
  const { theme } = useThemeContext();
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (animated && status === 'syncing') {
      // Pulse animation for syncing
      const pulseAnimation = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.2,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      );

      // Rotate animation for syncing
      const rotateAnimation = Animated.loop(
        Animated.timing(rotateAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        })
      );

      pulseAnimation.start();
      rotateAnimation.start();

      return () => {
        pulseAnimation.stop();
        rotateAnimation.stop();
      };
    }
  }, [animated, status, pulseAnim, rotateAnim]);

  const getStatusConfig = () => {
    switch (status) {
      case 'online':
        return {
          color: theme.colors.success,
          icon: '🟢',
          label: 'Online',
        };
      case 'offline':
        return {
          color: theme.colors.error,
          icon: '🔴',
          label: 'Offline',
        };
      case 'syncing':
        return {
          color: theme.colors.primary,
          icon: '🔄',
          label: 'Syncing',
        };
      case 'error':
        return {
          color: theme.colors.error,
          icon: '❌',
          label: 'Error',
        };
      case 'warning':
        return {
          color: theme.colors.warning,
          icon: '⚠️',
          label: 'Warning',
        };
      case 'success':
        return {
          color: theme.colors.success,
          icon: '✅',
          label: 'Success',
        };
      default:
        return {
          color: theme.colors.textSecondary,
          icon: '⚪',
          label: 'Unknown',
        };
    }
  };

  const config = getStatusConfig();
  const displayText = text || config.label;

  const indicatorStyle = [
    styles.indicator,
    styles[size],
    { backgroundColor: config.color },
    style,
  ];

  const animatedStyle = animated && status === 'syncing' ? {
    transform: [
      { scale: pulseAnim },
      {
        rotate: rotateAnim.interpolate({
          inputRange: [0, 1],
          outputRange: ['0deg', '360deg'],
        }),
      },
    ],
  } : {};

  return (
    <View style={styles.container}>
      <Animated.View style={[indicatorStyle, animatedStyle]} />
      {showText && (
        <Text style={[styles.text, textStyle]}>
          {displayText}
        </Text>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  indicator: {
    borderRadius: 50,
  },
  small: {
    width: 8,
    height: 8,
  },
  medium: {
    width: 12,
    height: 12,
  },
  large: {
    width: 16,
    height: 16,
  },
  text: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
});

StatusIndicator.displayName = 'StatusIndicator';

export default StatusIndicator;


