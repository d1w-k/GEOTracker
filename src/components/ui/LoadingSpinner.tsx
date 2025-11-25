// 📄 LoadingSpinner.tsx — Custom loading animations with multiple types, sizes, and overlay support.

import React, { useEffect, useRef, memo } from 'react';
import {
  View,
  Text,
  Animated,
  StyleSheet,
  ViewStyle,
  TextStyle,
  Modal,
} from 'react-native';

export interface LoadingSpinnerProps {
  type?: 'spinner' | 'dots' | 'pulse' | 'wave';
  size?: 'small' | 'medium' | 'large';
  color?: string;
  text?: string;
  overlay?: boolean;
  visible?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

/**
 * Renders animated loading indicators with multiple animation types and customizable appearance.
 * Supports overlay mode and various size configurations.
 */
const LoadingSpinner: React.FC<LoadingSpinnerProps> = memo(({
  type = 'spinner',
  size = 'medium',
  color = '#D96C05',
  text,
  overlay = false,
  visible = true,
  style,
  textStyle,
}) => {
  const spinValue = useRef(new Animated.Value(0)).current;
  const scaleValue = useRef(new Animated.Value(1)).current;
  const dotAnimations = useRef([
    new Animated.Value(0.3),
    new Animated.Value(0.3),
    new Animated.Value(0.3),
  ]).current;

  useEffect(() => {
    if (!visible) return;

    switch (type) {
      case 'spinner':
        const spinAnimation = Animated.loop(
          Animated.timing(spinValue, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          })
        );
        spinAnimation.start();
        return () => spinAnimation.stop();

      case 'pulse':
        const pulseAnimation = Animated.loop(
          Animated.sequence([
            Animated.timing(scaleValue, {
              toValue: 1.2,
              duration: 600,
              useNativeDriver: true,
            }),
            Animated.timing(scaleValue, {
              toValue: 1,
              duration: 600,
              useNativeDriver: true,
            }),
          ])
        );
        pulseAnimation.start();
        return () => pulseAnimation.stop();

      case 'dots':
        const dotAnimation = Animated.loop(
          Animated.stagger(200, [
            Animated.sequence([
              Animated.timing(dotAnimations[0], {
                toValue: 1,
                duration: 400,
                useNativeDriver: true,
              }),
              Animated.timing(dotAnimations[0], {
                toValue: 0.3,
                duration: 400,
                useNativeDriver: true,
              }),
            ]),
            Animated.sequence([
              Animated.timing(dotAnimations[1], {
                toValue: 1,
                duration: 400,
                useNativeDriver: true,
              }),
              Animated.timing(dotAnimations[1], {
                toValue: 0.3,
                duration: 400,
                useNativeDriver: true,
              }),
            ]),
            Animated.sequence([
              Animated.timing(dotAnimations[2], {
                toValue: 1,
                duration: 400,
                useNativeDriver: true,
              }),
              Animated.timing(dotAnimations[2], {
                toValue: 0.3,
                duration: 400,
                useNativeDriver: true,
              }),
            ]),
          ])
        );
        dotAnimation.start();
        return () => dotAnimation.stop();

      case 'wave':
        const waveAnimation = Animated.loop(
          Animated.sequence([
            Animated.timing(scaleValue, {
              toValue: 1.5,
              duration: 800,
              useNativeDriver: true,
            }),
            Animated.timing(scaleValue, {
              toValue: 1,
              duration: 800,
              useNativeDriver: true,
            }),
          ])
        );
        waveAnimation.start();
        return () => waveAnimation.stop();
    }
  }, [type, visible, spinValue, scaleValue, dotAnimations]);

  const getSizeConfig = () => {
    switch (size) {
      case 'small':
        return { size: 20, fontSize: 12 };
      case 'medium':
        return { size: 32, fontSize: 14 };
      case 'large':
        return { size: 48, fontSize: 16 };
      default:
        return { size: 32, fontSize: 14 };
    }
  };

  const sizeConfig = getSizeConfig();

  const renderSpinner = () => {
    switch (type) {
      case 'spinner':
        return (
          <Animated.View
            style={[
              styles.spinner,
              {
                width: sizeConfig.size,
                height: sizeConfig.size,
                borderColor: color,
                borderTopColor: 'transparent',
                transform: [
                  {
                    rotate: spinValue.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0deg', '360deg'],
                    }),
                  },
                ],
              },
            ]}
          />
        );

      case 'dots':
        return (
          <View style={styles.dotsContainer}>
            {dotAnimations.map((anim, index) => (
              <Animated.View
                key={index}
                style={[
                  styles.dot,
                  {
                    width: sizeConfig.size / 4,
                    height: sizeConfig.size / 4,
                    backgroundColor: color,
                    opacity: anim,
                  },
                ]}
              />
            ))}
          </View>
        );

      case 'pulse':
        return (
          <Animated.View
            style={[
              styles.pulse,
              {
                width: sizeConfig.size,
                height: sizeConfig.size,
                backgroundColor: color,
                transform: [{ scale: scaleValue }],
              },
            ]}
          />
        );

      case 'wave':
        return (
          <Animated.View
            style={[
              styles.wave,
              {
                width: sizeConfig.size,
                height: sizeConfig.size,
                backgroundColor: color,
                transform: [{ scale: scaleValue }],
              },
            ]}
          />
        );

      default:
        return null;
    }
  };

  const content = (
    <View style={[styles.container, style]}>
      {renderSpinner()}
      {text && (
        <Text style={[styles.text, { fontSize: sizeConfig.fontSize }, textStyle]}>
          {text}
        </Text>
      )}
    </View>
  );

  if (overlay) {
    return (
      <Modal transparent visible={visible} animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.overlayContent}>
            {content}
          </View>
        </View>
      </Modal>
    );
  }

  return content;
});

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    marginTop: 12,
    color: '#374151',
    fontWeight: '500',
    textAlign: 'center',
  },
  spinner: {
    borderRadius: 50,
    borderWidth: 3,
  },
  dotsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    borderRadius: 50,
    marginHorizontal: 4,
  },
  pulse: {
    borderRadius: 50,
  },
  wave: {
    borderRadius: 50,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlayContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 120,
  },
});

LoadingSpinner.displayName = 'LoadingSpinner';

export default LoadingSpinner;


