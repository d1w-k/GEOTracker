// 📄 ModernTabContainer.tsx — Container component for managing modern tab navigation and layout.

import React from 'react';
import {
  View,
  StyleSheet,
} from 'react-native';
import { useThemeContext } from '../contexts/ThemeContext';
import ModernTab from './ModernTab';

interface TabItem {
  id: string;
  icon: string;
  label?: string;
  accessibilityLabel: string;
  accessibilityHint: string;
}

interface ModernTabContainerProps {
  tabs: TabItem[];
  activeTab: string;
  onTabPress: (tabId: string) => void;
}

const ModernTabContainer: React.FC<ModernTabContainerProps> = ({
  tabs,
  activeTab,
  onTabPress,
}) => {
  const { theme } = useThemeContext();

  return (
    <View style={[styles.tabContainer, { borderBottomColor: theme.colors.borderLight }]}>
      <View style={[styles.tabWrapper, { backgroundColor: theme.colors.surfaceSecondary }]}>
        {tabs.map((tab) => (
          <ModernTab
            key={tab.id}
            icon={tab.icon}
            label={tab.label}
            isActive={activeTab === tab.id}
            onPress={() => onTabPress(tab.id)}
            accessibilityLabel={tab.accessibilityLabel}
            accessibilityHint={tab.accessibilityHint}
          />
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  tabContainer: {
    paddingHorizontal: 0,
    paddingVertical: 0,
    borderTopWidth: 1,
  },
  tabWrapper: {
    flexDirection: 'row',
    borderRadius: 0,
    padding: 0,
    gap: 0,
  },
});

export default ModernTabContainer;
