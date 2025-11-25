// 📄 Icon.tsx — Consistent icon system with emoji-based icons and theme integration.

import React, { memo } from 'react';
import {
  Text,
  StyleSheet,
  TextStyle,
  ViewStyle,
} from 'react-native';
import { useThemeContext } from '../../contexts/ThemeContext';

export interface IconProps {
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  color?: string;
  style?: TextStyle | ViewStyle;
}

/**
 * Renders an icon using emoji characters with consistent sizing and theming.
 * Provides a comprehensive icon library for various UI elements.
 */
const Icon: React.FC<IconProps> = memo(({
  name,
  size = 'md',
  color,
  style,
}) => {
  const { theme } = useThemeContext();
  const iconColor = color || theme.colors.textPrimary;
  const iconStyle = [
    styles.base,
    styles[size],
    { color: iconColor },
    style,
  ];

  return (
    <Text style={iconStyle}>
      {getIconUnicode(name)}
    </Text>
  );
});

/**
 * Maps icon names to their corresponding emoji unicode characters.
 * Returns fallback emoji if icon name is not found.
 */
const getIconUnicode = (name: string): string => {
  const iconMap: { [key: string]: string } = {
    // Navigation
    'home': '🏠',
    'location': '📍',
    'map': '🗺️',
    'settings': '⚙️',
    'history': '📊',
    
    // Status
    'online': '🟢',
    'offline': '🔴',
    'syncing': '🔄',
    'success': '✅',
    'error': '❌',
    'warning': '⚠️',
    'info': 'ℹ️',
    'circle': '⚪',
    'radio-button-unchecked': '⚪',
    'radio-button-checked': '🔵',
    
    // Actions
    'play': '▶️',
    'pause': '⏸️',
    'stop': '⏹️',
    'refresh': '🔄',
    'download': '⬇️',
    'upload': '⬆️',
    'sync': '🔄',
    'check': '✓',
    'cross': '✗',
    'plus': '+',
    'minus': '-',
    'edit': '✏️',
    'delete': '🗑️',
    'save': '💾',
    'search': '🔍',
    'filter': '🔽',
    'sort': '⇅',
    'zap': '⚡',
    'hourglass': '⏳',
    
    // Communication
    'phone': '📞',
    'email': '📧',
    'message': '💬',
    'notification': '🔔',
    'bell': '🔔',
    
    // Transportation
    'car': '🚗',
    'truck': '🚛',
    'bike': '🚲',
    'walk': '🚶',
    'run': '🏃',
    'plane': '✈️',
    'train': '🚂',
    'bus': '🚌',
    
    // Weather
    'sun': '☀️',
    'cloud': '☁️',
    'rain': '🌧️',
    'snow': '❄️',
    'storm': '⛈️',
    'route': '🛤️',
    
    // Time
    'clock': '🕐',
    'calendar': '📅',
    'timer': '⏱️',
    'stopwatch': '⏱️',
    
    // Technology
    'wifi': '📶',
    'bluetooth': '📶',
    'battery': '🔋',
    'signal': '📶',
    'gps': '📍',
    'camera': '📷',
    'video': '📹',
    'microphone': '🎤',
    'speaker': '🔊',
    'analytics': '📊',
    'speed': '⚡',
    'target': '🎯',
    'ruler': '📏',
    'location-off': '🚫',
    'hash': '#',
    'number': '#',
    'send': '✈️',
    'paper-plane': '✈️',
    
    // Sports & Events
    'trophy': '🏆',
    'medal': '🏅',
    'flag': '🏁',
    'finish': '🏁',
    'start': '🚩',
    'event': '🎯',
    'race': '🏃‍♂️',
    'marathon': '🏃‍♂️',
    'cycling': '🚴‍♂️',
    'swimming': '🏊‍♂️',
    
    // UI Elements
    'menu': '☰',
    'hamburger': '☰',
    'close': '✕',
    'back': '←',
    'forward': '→',
    'up': '↑',
    'down': '↓',
    'left': '←',
    'right': '→',
    'expand': '⤢',
    'collapse': '⤡',
    'more': '⋯',
    'dots': '⋯',
    'chevron-right': '›',
    'chevron-left': '‹',
    'arrow-up': '⬆️',
    'arrow-down': '⬇️',
    'arrow-left': '⬅️',
    'arrow-right': '➡️',
    
    // Social
    'user': '👤',
    'users': '👥',
    'profile': '👤',
    'account': '👤',
    'login': '🔑',
    'logout': '🚪',
    'register': '📝',
    
    // Files & Documents
    'file': '📄',
    'folder': '📁',
    'document': '📄',
    'pdf': '📄',
    'image': '🖼️',
    'video-file': '🎬',
    'audio': '🎵',
    'archive': '📦',
    
    // Security
    'lock': '🔒',
    'unlock': '🔓',
    'key': '🔑',
    'shield': '🛡️',
    'security': '🛡️',
    'privacy': '🔒',
    
    // Shopping & Commerce
    'cart': '🛒',
    'bag': '👜',
    'shopping': '🛍️',
    'money': '💰',
    'credit-card': '💳',
    'payment': '💳',
    'receipt': '🧾',
    
    // Health & Medical
    'heart': '❤️',
    'health': '🏥',
    'medical': '🏥',
    'pill': '💊',
    'bandage': '🩹',
    'thermometer': '🌡️',
    
    // Food & Drink
    'food': '🍽️',
    'restaurant': '🍽️',
    'coffee': '☕',
    'water': '💧',
    'drink': '🥤',
    'pizza': '🍕',
    'burger': '🍔',
    
    // Entertainment
    'music': '🎵',
    'movie': '🎬',
    'game': '🎮',
    'book': '📚',
    'news': '📰',
    'tv': '📺',
    'radio': '📻',
    
    // Nature & Environment
    'tree': '🌳',
    'flower': '🌸',
    'leaf': '🍃',
    'mountain': '🏔️',
    'ocean': '🌊',
    'fire': '🔥',
    'earth': '🌍',
    
    // Objects
    'hammer': '🔨',
    'wrench': '🔧',
    'screwdriver': '🔧',
    'tool': '🔧',
    'box': '📦',
    'package': '📦',
    'gift': '🎁',
    'ball': '⚽',
    'star': '⭐',
    'moon': '🌙',
  };

  return iconMap[name] || '❓';
};

const styles = StyleSheet.create({
  base: {
    textAlign: 'center',
    includeFontPadding: false,
  },
  xs: {
    fontSize: 12,
  },
  sm: {
    fontSize: 16,
  },
  md: {
    fontSize: 20,
  },
  lg: {
    fontSize: 24,
  },
  xl: {
    fontSize: 28,
  },
  '2xl': {
    fontSize: 32,
  },
});

Icon.displayName = 'Icon';

export default Icon;


