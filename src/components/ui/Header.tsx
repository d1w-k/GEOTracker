// 📄 Header.tsx — Reusable header component with back button and customizable right content.

import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Title } from './Text';
import Icon from './Icon';
import { useThemeContext } from '../../contexts/ThemeContext';

interface HeaderProps {
  title: string;
  onBack?: () => void;
  showBackButton?: boolean;
  rightComponent?: React.ReactNode;
  backgroundColor?: string;
  borderColor?: string;
}

/**
 * Renders a header with title, optional back button, and customizable right content.
 * Supports theme integration and accessibility features.
 */
const Header: React.FC<HeaderProps> = ({
  title,
  onBack,
  showBackButton = true,
  rightComponent,
  backgroundColor,
  borderColor,
}) => {
  const { theme } = useThemeContext();

  const headerStyle = {
    backgroundColor: backgroundColor || theme.colors.surfacePrimary,
    borderBottomColor: borderColor || theme.colors.borderLight,
  };

  return (
    <View style={[styles.headerContainer, headerStyle]}>
      {showBackButton && onBack ? (
        <TouchableOpacity 
          style={styles.backButton}
          onPress={onBack}
          accessibilityLabel="Back"
          accessibilityHint="Go back to previous screen"
        >
          <Icon name="arrow-left" size="md" color={theme.colors.textPrimary} />
        </TouchableOpacity>
      ) : (
        <View style={styles.placeholder} />
      )}
      
      <View style={styles.titleContainer}>
        <Title size="lg" color="primary" style={styles.titleText}>
          {title}
        </Title>
      </View>
      
      <View style={styles.rightContainer}>
        {rightComponent || <View style={styles.placeholder} />}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    minHeight: 56,
  },
  backButton: {
    padding: 8,
    borderRadius: 8,
    marginRight: 12,
  },
  titleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  titleText: {
    fontSize: 18,
    fontWeight: '600',
  },
  rightContainer: {
    width: 40,
    alignItems: 'flex-end',
  },
  placeholder: {
    width: 40,
  },
});

export default Header;
