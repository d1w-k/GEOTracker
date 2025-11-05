// 📄 ModernTab.tsx — Modern tab component with theme integration and interactive states.

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useThemeContext } from '../contexts/ThemeContext';

interface ModernTabProps {
  icon: string;
  isActive: boolean;
  onPress: () => void;
  accessibilityLabel: string;
  accessibilityHint: string;
}

const ModernTab: React.FC<ModernTabProps> = ({
  icon,
  isActive,
  onPress,
  accessibilityLabel,
  accessibilityHint,
}) => {
  const { theme } = useThemeContext();

  return (
    <TouchableOpacity
      style={[
        styles.tab, 
        isActive && [
          styles.activeTab, 
          { 
            backgroundColor: theme.colors.primary,
            shadowColor: theme.colors.primary,
          }
        ]
      ]}
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityRole="tab"
      accessibilityState={{ selected: isActive }}
    >
      <View style={[
        styles.tabIconContainer, 
        isActive && styles.activeTabIconContainer,
        { 
          backgroundColor: isActive 
            ? 'rgba(255, 255, 255, 0.2)' 
            : `${theme.colors.primary}20` 
        }
      ]}>
        <Text style={[
          styles.tabIcon, 
          isActive && styles.activeTabIcon
        ]}>
          {icon}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    minHeight: 36,
  },
  activeTab: {
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  tabIconContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTabIconContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  tabIcon: {
    fontSize: 14,
  },
  activeTabIcon: {
    fontSize: 16,
  },
});

export default ModernTab;
