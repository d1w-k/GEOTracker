// 📄 theme/animations.ts — Animation system with consistent configurations, easing functions, and transition presets.

/**
 * Animation System - Consistent animation configurations
 * 
 * Features:
 * - Duration scales
 * - Easing functions
 * - Animation presets
 * - Transition configurations
 */

import { Easing } from 'react-native';

// Animation durations
export const durations = {
  fastest: 100,
  faster: 200,
  fast: 300,
  normal: 400,
  slow: 500,
  slower: 700,
  slowest: 1000,
};

// Easing functions
export const easings = {
  linear: Easing.linear,
  ease: Easing.ease,
  easeIn: Easing.in(Easing.ease),
  easeOut: Easing.out(Easing.ease),
  easeInOut: Easing.inOut(Easing.ease),
  
  // Custom easing functions
  easeInQuad: Easing.in(Easing.quad),
  easeOutQuad: Easing.out(Easing.quad),
  easeInOutQuad: Easing.inOut(Easing.quad),
  
  easeInCubic: Easing.in(Easing.cubic),
  easeOutCubic: Easing.out(Easing.cubic),
  easeInOutCubic: Easing.inOut(Easing.cubic),
  
  easeInBack: Easing.in(Easing.back(1.7)),
  easeOutBack: Easing.out(Easing.back(1.7)),
  easeInOutBack: Easing.inOut(Easing.back(1.7)),
  
  easeInElastic: Easing.in(Easing.elastic(1)),
  easeOutElastic: Easing.out(Easing.elastic(1)),
  easeInOutElastic: Easing.inOut(Easing.elastic(1)),
  
  easeInBounce: Easing.in(Easing.bounce),
  easeOutBounce: Easing.out(Easing.bounce),
  easeInOutBounce: Easing.inOut(Easing.bounce),
};

// Animation presets
export const animations = {
  // Fade animations
  fadeIn: {
    duration: durations.fast,
    easing: easings.easeOut,
    opacity: { from: 0, to: 1 },
  },
  fadeOut: {
    duration: durations.fast,
    easing: easings.easeIn,
    opacity: { from: 1, to: 0 },
  },
  fadeInUp: {
    duration: durations.normal,
    easing: easings.easeOut,
    opacity: { from: 0, to: 1 },
    translateY: { from: 20, to: 0 },
  },
  fadeInDown: {
    duration: durations.normal,
    easing: easings.easeOut,
    opacity: { from: 0, to: 1 },
    translateY: { from: -20, to: 0 },
  },
  fadeInLeft: {
    duration: durations.normal,
    easing: easings.easeOut,
    opacity: { from: 0, to: 1 },
    translateX: { from: -20, to: 0 },
  },
  fadeInRight: {
    duration: durations.normal,
    easing: easings.easeOut,
    opacity: { from: 0, to: 1 },
    translateX: { from: 20, to: 0 },
  },

  // Scale animations
  scaleIn: {
    duration: durations.fast,
    easing: easings.easeOutBack,
    scale: { from: 0, to: 1 },
  },
  scaleOut: {
    duration: durations.fast,
    easing: easings.easeInBack,
    scale: { from: 1, to: 0 },
  },
  scaleUp: {
    duration: durations.fast,
    easing: easings.easeOut,
    scale: { from: 1, to: 1.05 },
  },
  scaleDown: {
    duration: durations.fast,
    easing: easings.easeIn,
    scale: { from: 1.05, to: 1 },
  },

  // Slide animations
  slideInUp: {
    duration: durations.normal,
    easing: easings.easeOut,
    translateY: { from: 100, to: 0 },
  },
  slideInDown: {
    duration: durations.normal,
    easing: easings.easeOut,
    translateY: { from: -100, to: 0 },
  },
  slideInLeft: {
    duration: durations.normal,
    easing: easings.easeOut,
    translateX: { from: -100, to: 0 },
  },
  slideInRight: {
    duration: durations.normal,
    easing: easings.easeOut,
    translateX: { from: 100, to: 0 },
  },
  slideOutUp: {
    duration: durations.normal,
    easing: easings.easeIn,
    translateY: { from: 0, to: -100 },
  },
  slideOutDown: {
    duration: durations.normal,
    easing: easings.easeIn,
    translateY: { from: 0, to: 100 },
  },
  slideOutLeft: {
    duration: durations.normal,
    easing: easings.easeIn,
    translateX: { from: 0, to: -100 },
  },
  slideOutRight: {
    duration: durations.normal,
    easing: easings.easeIn,
    translateX: { from: 0, to: 100 },
  },

  // Rotation animations
  rotateIn: {
    duration: durations.normal,
    easing: easings.easeOut,
    rotate: { from: '-180deg', to: '0deg' },
  },
  rotateOut: {
    duration: durations.normal,
    easing: easings.easeIn,
    rotate: { from: '0deg', to: '180deg' },
  },
  spin: {
    duration: durations.slow,
    easing: easings.linear,
    rotate: { from: '0deg', to: '360deg' },
  },

  // Bounce animations
  bounceIn: {
    duration: durations.slow,
    easing: easings.easeOutBounce,
    scale: { from: 0, to: 1 },
  },
  bounceOut: {
    duration: durations.slow,
    easing: easings.easeInBounce,
    scale: { from: 1, to: 0 },
  },

  // Pulse animations
  pulse: {
    duration: durations.slow,
    easing: easings.easeInOut,
    scale: { from: 1, to: 1.1, to: 1 },
  },
  heartbeat: {
    duration: durations.slow,
    easing: easings.easeInOut,
    scale: { from: 1, to: 1.2, to: 1, to: 1.1, to: 1 },
  },

  // Shake animations
  shake: {
    duration: durations.fast,
    easing: easings.easeInOut,
    translateX: { from: 0, to: -10, to: 10, to: -10, to: 10, to: -10, to: 10, to: 0 },
  },

  // Wiggle animations
  wiggle: {
    duration: durations.slow,
    easing: easings.easeInOut,
    rotate: { from: '0deg', to: '3deg', to: '-3deg', to: '3deg', to: '-3deg', to: '0deg' },
  },
};

// Transition configurations
export const transitions = {
  // Page transitions
  pageSlide: {
    duration: durations.normal,
    easing: easings.easeInOut,
  },
  pageFade: {
    duration: durations.fast,
    easing: easings.easeInOut,
  },

  // Modal transitions
  modalSlide: {
    duration: durations.normal,
    easing: easings.easeOut,
  },
  modalFade: {
    duration: durations.fast,
    easing: easings.easeInOut,
  },

  // Button interactions
  buttonPress: {
    duration: durations.fastest,
    easing: easings.easeOut,
  },
  buttonHover: {
    duration: durations.faster,
    easing: easings.easeOut,
  },

  // Card interactions
  cardHover: {
    duration: durations.fast,
    easing: easings.easeOut,
  },
  cardPress: {
    duration: durations.fastest,
    easing: easings.easeOut,
  },

  // Loading states
  loadingSpin: {
    duration: durations.slow,
    easing: easings.linear,
  },
  loadingPulse: {
    duration: durations.slow,
    easing: easings.easeInOut,
  },

  // Status changes
  statusChange: {
    duration: durations.fast,
    easing: easings.easeOut,
  },
  notification: {
    duration: durations.normal,
    easing: easings.easeOutBack,
  },
};

// Animation utilities
export const animationUtils = {
  // Create staggered animation
  stagger: (animations: any[], delay: number = 100) => {
    return animations.map((animation, index) => ({
      ...animation,
      delay: index * delay,
    }));
  },

  // Create loop animation
  loop: (animation: any, iterations: number = -1) => {
    return {
      ...animation,
      iterations,
    };
  },

  // Create sequence animation
  sequence: (animations: any[]) => {
    return {
      animations,
      type: 'sequence',
    };
  },

  // Create parallel animation
  parallel: (animations: any[]) => {
    return {
      animations,
      type: 'parallel',
    };
  },
};

export default {
  durations,
  easings,
  animations,
  transitions,
  animationUtils,
};


