// 📄 GeneralModal.tsx — Flexible modal component with customizable content, types, and responsive design.

import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ScrollView,
} from 'react-native';
import Icon from './Icon';
import { useThemeContext } from '../../contexts/ThemeContext';

interface GeneralModalProps {
  visible: boolean;
  title?: string;
  message?: string;
  children?: React.ReactNode;
  onClose: () => void;
  showRetry?: boolean;
  onRetry?: () => void;
  retryText?: string;
  closeText?: string;
  type?: 'error' | 'warning' | 'info' | 'success' | 'custom';
  showCloseButton?: boolean;
  closeOnBackdrop?: boolean;
  size?: 'small' | 'medium' | 'large' | 'fullscreen';
  scrollable?: boolean;
}

const { width, height } = Dimensions.get('window');

/**
 * Renders a flexible modal with customizable content, multiple types, and responsive sizing.
 * Supports backdrop dismissal, scrollable content, and theme integration.
 */
export const GeneralModal: React.FC<GeneralModalProps> = ({
  visible,
  title,
  message,
  children,
  onClose,
  showRetry = false,
  onRetry,
  retryText = 'Try Again',
  closeText = 'OK',
  type = 'custom',
  showCloseButton = true,
  closeOnBackdrop = true,
  size = 'medium',
  scrollable = false,
}) => {
  const { theme } = useThemeContext();
  const { colors, spacing } = theme;

  // Determine color and icon based on type
  const getTypeConfig = () => {
    switch (type) {
      case 'success':
        return {
          icon: 'check-circle',
          iconColor: colors.success,
          backgroundColor: colors.success + '20',
          titleColor: colors.success,
        };
      case 'warning':
        return {
          icon: 'warning',
          iconColor: colors.warning,
          backgroundColor: colors.warning + '20',
          titleColor: colors.warning,
        };
      case 'info':
        return {
          icon: 'info',
          iconColor: colors.info,
          backgroundColor: colors.info + '20',
          titleColor: colors.info,
        };
      case 'error':
        return {
          icon: 'error',
          iconColor: colors.error,
          backgroundColor: colors.error + '20',
          titleColor: colors.error,
        };
      default: // custom
        return {
          icon: null,
          iconColor: colors.textPrimary,
          backgroundColor: colors.surfacePrimary + '20',
          titleColor: colors.textPrimary,
        };
    }
  };

  // Determine modal size based on size
  const getSizeConfig = () => {
    switch (size) {
      case 'small':
        return {
          width: width * 0.8,
          maxHeight: height * 0.4,
        };
      case 'large':
        return {
          width: width * 0.95,
          maxHeight: height * 0.8,
        };
      case 'fullscreen':
        return {
          width: width,
          maxHeight: height,
        };
      default: // medium
        return {
          width: width * 0.9,
          maxHeight: height * 0.6,
        };
    }
  };

  const typeConfig = getTypeConfig();
  const sizeConfig = getSizeConfig();

  const styles = StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modal: {
      backgroundColor: colors.surfacePrimary,
      borderRadius: size === 'fullscreen' ? 0 : 16,
      padding: spacing[4],
      margin: size === 'fullscreen' ? 0 : spacing[4],
      width: sizeConfig.width,
      maxHeight: sizeConfig.maxHeight,
      shadowColor: '#000',
      shadowOffset: {
        width: 0,
        height: 4,
      },
      shadowOpacity: 0.25,
      shadowRadius: 8,
      elevation: 8,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: spacing[3],
    },
    iconContainer: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: typeConfig.backgroundColor,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: spacing[3],
    },
    titleContainer: {
      flex: 1,
    },
    title: {
      fontSize: 18,
      fontWeight: 'bold',
      color: typeConfig.titleColor,
    },
    closeButton: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: colors.backgroundSecondary,
      justifyContent: 'center',
      alignItems: 'center',
    },
    content: {
      marginBottom: spacing[4],
    },
    message: {
      fontSize: 16,
      color: colors.textSecondary,
      lineHeight: 22,
    },
    buttonContainer: {
      flexDirection: 'row',
      gap: spacing[2],
    },
    button: {
      flex: 1,
      paddingVertical: spacing[3],
      paddingHorizontal: spacing[4],
      borderRadius: 8,
      alignItems: 'center',
      justifyContent: 'center',
    },
    closeButtonStyle: {
      backgroundColor: colors.primary,
    },
    retryButton: {
      backgroundColor: colors.primaryLight,
    },
    buttonText: {
      fontSize: 16,
      fontWeight: '600',
      color: colors.surfacePrimary,
    },
  });

  const handleBackdropPress = () => {
    if (closeOnBackdrop) {
      onClose();
    }
  };

  const renderContent = () => {
    if (children) {
      return children;
    }

    return (
      <View style={styles.content}>
        {message && <Text style={styles.message}>{message}</Text>}
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={handleBackdropPress}
      >
        <TouchableOpacity
          style={styles.modal}
          activeOpacity={1}
          onPress={(e) => e.stopPropagation()}
        >
          {/* Header */}
          {(title || type !== 'custom') && (
            <View style={styles.header}>
              {typeConfig.icon && (
                <View style={styles.iconContainer}>
                  <Icon name={typeConfig.icon} size="lg" color={typeConfig.iconColor} />
                </View>
              )}
              <View style={styles.titleContainer}>
                {title && <Text style={styles.title}>{title}</Text>}
              </View>
              {showCloseButton && (
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={onClose}
                >
                  <Icon name="close" size="sm" color={colors.textSecondary} />
                </TouchableOpacity>
              )}
            </View>
          )}

          {/* Content */}
          {scrollable ? (
            <ScrollView showsVerticalScrollIndicator={false}>
              {renderContent()}
            </ScrollView>
          ) : (
            renderContent()
          )}

          {/* Buttons */}
          {(showRetry || showCloseButton) && (
            <View style={styles.buttonContainer}>
              {showRetry && onRetry && (
                <TouchableOpacity
                  style={[styles.button, styles.retryButton]}
                  onPress={onRetry}
                >
                  <Text style={styles.buttonText}>
                    {retryText}
                  </Text>
                </TouchableOpacity>
              )}
              
              {showCloseButton && (
                <TouchableOpacity
                  style={[styles.button, styles.closeButtonStyle]}
                  onPress={onClose}
                >
                  <Text style={styles.buttonText}>
                    {closeText}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

export default GeneralModal;


