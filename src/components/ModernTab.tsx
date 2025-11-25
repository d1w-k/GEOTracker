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
  label?: string;
  isActive: boolean;
  onPress: () => void;
  accessibilityLabel: string;
  accessibilityHint: string;
}

const ModernTab: React.FC<ModernTabProps> = ({
  icon,
  label,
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
      <View style={styles.tabContent}>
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
            isActive && styles.activeTabIcon,
            { color: isActive ? '#FFFFFF' : theme.colors.textSecondary }
          ]}>
            {icon}
          </Text>
        </View>
        {label && (
          <Text style={[
            styles.tabLabel,
            { color: isActive ? '#FFFFFF' : theme.colors.textSecondary }
          ]}>
            {label}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: 8,
    minHeight: 50,
  },
  activeTab: {
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  tabContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconContainer: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
  },
  activeTabIconContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  tabIcon: {
    fontSize: 16,
  },
  activeTabIcon: {
    fontSize: 16,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '500',
    textAlign: 'center',
  },
});

export default ModernTab;
