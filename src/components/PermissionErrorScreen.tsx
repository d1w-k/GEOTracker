// 📄 PermissionErrorScreen.tsx — Screen component for displaying permission errors and retry options.

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
  AppState,
  AppStateStatus,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PermissionError, PermissionStatus, PermissionService, PermissionResult } from '../services/PermissionService';
import { useI18n } from '../i18n';
import { Title, Body, Caption, Label } from './ui/Text';
import { useThemeContext } from '../contexts/ThemeContext';
// PermissionSteps component removed

interface PermissionErrorScreenProps {
  error: PermissionError;
  permissions: PermissionResult | null;
  onPermissionsGranted?: () => void;
  loading?: boolean;
}

const PermissionErrorScreen: React.FC<PermissionErrorScreenProps> = ({
  error,
  permissions,
  onPermissionsGranted,
  loading = false,
}) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [isRequesting, setIsRequesting] = useState(false);
  const [localPermissions, setLocalPermissions] = useState<PermissionResult | null>(permissions);
  const { t } = useI18n();
  const { theme } = useThemeContext();

  // PermissionService instance
  const permissionService = PermissionService.getInstance();
  
  // Track app state for focus detection
  const appState = useRef(AppState.currentState);

  // Update local state when permissions prop changes
  useEffect(() => {
    setLocalPermissions(permissions);
  }, [permissions]);

  // Check permissions when component mounts or becomes visible
  useEffect(() => {
    const checkPermissions = async () => {
      try {
        console.log('🔍 Checking permissions on PermissionErrorScreen focus...');
        const permissionStatus = await permissionService.checkAllPermissions();
        setLocalPermissions(permissionStatus);
        console.log('✅ Permissions checked:', permissionStatus);
      } catch (err) {
        console.error('❌ Permission check error:', err);
      }
    };

    const requestPermissions = async () => {
      try {
        console.log('🔐 Requesting permissions on PermissionErrorScreen mount...');
        await permissionService.requestAllPermissions();
        // Check permissions after requesting
        await checkPermissions();
      } catch (err) {
        console.error('❌ Permission request error:', err);
        // Still check permissions even if request fails
        await checkPermissions();
      }
    };

    // Request permissions immediately when component mounts
    requestPermissions();

    // Listen to app state changes (when app comes to foreground)
    const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === 'active'
      ) {
        // App has come to the foreground, check permissions
        console.log('📱 App has come to the foreground, checking permissions...');
        checkPermissions();
      }
      appState.current = nextAppState;
    });

    // Also check periodically (every 5 seconds) when screen is visible
    const interval = setInterval(() => {
      checkPermissions();
    }, 5000);

    return () => {
      subscription?.remove();
      clearInterval(interval);
    };
  }, [permissionService]);

  // Define permission steps
  const getPermissionSteps = () => {
    const steps = [
      {
        id: 'locationWhenInUse',
        title: t('permissions.locationPermission'),
        description: t('permissions.locationPermissionDescription'),
        icon: '📍',
        required: true,
        granted: localPermissions?.locationWhenInUse?.granted || false,
        platform: 'both'
      },
      {
        id: 'locationAlways',
        title: t('permissions.backgroundLocationPermission'),
        description: t('permissions.backgroundLocationPermissionDescription'),
        icon: '🔄',
        required: true,
        granted: localPermissions?.locationAlways?.granted || false,
        platform: 'both'
      },
      {
        id: 'notification',
        title: t('permissions.notificationPermission'),
        description: t('permissions.notificationPermissionDescription'),
        icon: '🔔',
        required: true,
        granted: localPermissions?.notification?.granted || false,
        platform: 'both'
      }
    ];
    return steps;
  };

  const steps = getPermissionSteps();
  const currentStepData = steps[currentStep];
  const isLastStep = currentStep === steps.length - 1;
  const allPermissionsGranted = steps.every(step => step.granted);

  // Automatically move to next step when permission is granted
  useEffect(() => {
    if (currentStepData?.granted && !isLastStep) {
      console.log('✅ Permission granted, moving to next step...');
      const timer = setTimeout(() => {
        setCurrentStep(prev => prev + 1);
      }, 1000); // Wait 1 second before moving to next step
      
      return () => clearTimeout(timer);
    }
  }, [currentStepData?.granted, isLastStep]);

  // Check if all permissions are granted and notify parent
  useEffect(() => {
    if (allPermissionsGranted && onPermissionsGranted) {
      console.log('🎉 All permissions granted, notifying parent...');
      onPermissionsGranted();
    }
  }, [allPermissionsGranted, onPermissionsGranted]);

  // Permission handlers
  const handleRetryPermissions = async () => {
    try {
      await permissionService.requestAllPermissions();
      const permissionStatus = await permissionService.checkAllPermissions();
      setLocalPermissions(permissionStatus);
    } catch (err) {
      console.error('Permission request error:', err);
    }
  };

  const handleRetrySpecificPermission = async (permissionType: 'locationWhenInUse' | 'locationAlways' | 'notification') => {
    try {
      let success = false;
      
      switch (permissionType) {
        case 'locationWhenInUse':
          const locationResult = await permissionService.requestLocationWhenInUsePermission();
          success = locationResult.granted;
          break;
        case 'locationAlways':
          const alwaysResult = await permissionService.requestLocationAlwaysPermission();
          success = alwaysResult.granted;
          break;
        case 'notification':
          const notificationResult = await permissionService.requestNotificationPermission();
          success = notificationResult.granted;
          break;
      }
      
      // Check permissions after a short delay
      setTimeout(async () => {
        try {
          const permissionStatus = await permissionService.checkAllPermissions();
          setLocalPermissions(permissionStatus);
        } catch (err) {
          console.error('Permission check after request error:', err);
        }
      }, 500);
      
      return success;
    } catch (err) {
      console.error('Specific permission request error:', err);
      return false;
    }
  };

  const handleOpenSettings = async () => {
    try {
      await permissionService.openSettings();
    } catch (err) {
      console.error('Open settings error:', err);
    }
  };

  /**
   * Requests a specific permission and handles the response.
   * Updates local state and shows appropriate alerts based on permission status.
   */
  const handleRequestSpecificPermission = async () => {
    if (!currentStepData || isRequesting) return;

    setIsRequesting(true);
    try {
      const success = await handleRetrySpecificPermission(currentStepData.id as any);
      if (success) {
        // Permission granted, update local state
        console.log('✅ Permission successfully granted');
        setLocalPermissions((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            [currentStepData.id]: {
              ...prev[currentStepData.id as keyof typeof prev],
              granted: true,
              denied: false,
              blocked: false,
              unavailable: false
            }
          };
        });
      } else {
        // Permission denied or "never_ask_again" status
        const currentPermission = localPermissions?.[currentStepData.id as keyof typeof localPermissions] as PermissionStatus | undefined;
        const isBlocked = currentPermission?.blocked || false;
        const isDenied = currentPermission?.denied || false;
        const isUnavailable = currentPermission?.unavailable || false;
        
        if (isBlocked) {
          // Permission permanently denied, redirect to settings
          Alert.alert(
            t('permissionError.permanentlyDenied'),
            `${currentStepData.title} ${t('permissionError.permanentlyDeniedDesc')}`,
            [
              { text: t('common.cancel'), style: 'cancel' },
              { text: t('permissionError.goToSettings'), onPress: handleOpenSettings }
            ]
          );
        } else if (isUnavailable) {
          // Permission unavailable (device does not support)
          Alert.alert(
            t('permissionError.permissionUnavailable'),
            `${currentStepData.title} ${t('permissionError.permissionUnavailableDesc')}`,
            [
              { text: t('common.ok'), style: 'default' }
            ]
          );
        } else if (isDenied) {
          // Permission denied but can be requested again - Request with Modal
          showPermissionModal();
        } else {
          // Permission denied but can be requested again
          Alert.alert(
            t('permissionError.permissionRequired'),
            `${currentStepData.title} ${t('permissionError.permissionRequiredDesc')}`,
            [
              { text: t('common.cancel'), style: 'cancel' },
              { text: t('common.retry'), onPress: () => handleRequestSpecificPermission() },
              { text: t('permissionError.goToSettings'), onPress: handleOpenSettings }
            ]
          );
        }
      }
    } catch (err) {
      console.error('Permission request error:', err);
      Alert.alert(t('common.error'), t('alerts.permissionRequestError'));
    } finally {
      setIsRequesting(false);
    }
  };

  // Show permission modal
  const showPermissionModal = () => {
    Alert.alert(
      t('permissionError.permissionRequired'),
      `${currentStepData?.title} ${t('permissionError.permissionModalDesc')}`,
      [
        { 
          text: t('permissionError.askLater'), 
          style: 'cancel',
          onPress: () => {
            // Ask later selected, redirect to settings
            Alert.alert(
              t('permissionError.settingsRequired'),
              t('permissionError.settingsRequiredDesc'),
              [
                { text: t('common.cancel'), style: 'cancel' },
                { text: t('permissionError.goToSettings'), onPress: handleOpenSettings }
              ]
            );
          }
        },
        { 
          text: t('permissionError.grantPermission'), 
          onPress: () => handleRequestSpecificPermission()
        }
      ]
    );
  };

  // Request all permissions
  const handleRequestAllPermissions = async () => {
    setIsRequesting(true);
    try {
      await handleRetryPermissions();
    } finally {
      setIsRequesting(false);
    }
  };


  // Previous step
  const handlePreviousStep = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const getErrorIcon = () => {
    switch (error.code) {
      case 'PERMISSIONS_NOT_GRANTED':
        return '⚠️';
      case 'PERMISSION_CHECK_ERROR':
        return '❌';
      case 'PERMISSION_REQUEST_ERROR':
        return '❌';
      default:
        return '❌';
    }
  };

  const getErrorTitle = () => {
    switch (error.code) {
      case 'PERMISSIONS_NOT_GRANTED':
        return t('permissionError.permissionsNotGranted');
      case 'PERMISSION_CHECK_ERROR':
        return t('permissionError.permissionCheckError');
      case 'PERMISSION_REQUEST_ERROR':
        return t('permissionError.permissionRequestError');
      default:
        return t('permissionError.permissionError');
    }
  };

  const getErrorDescription = () => {
    switch (error.code) {
      case 'PERMISSIONS_NOT_GRANTED':
        return t('permissionError.permissionsNotGrantedDesc');
      case 'PERMISSION_CHECK_ERROR':
        return t('permissionError.permissionCheckErrorDesc');
      case 'PERMISSION_REQUEST_ERROR':
        return t('permissionError.permissionRequestErrorDesc');
      default:
        return t('permissionError.permissionErrorDesc');
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.backgroundPrimary }]} edges={['top', 'bottom']}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Compact Header */}
          <View style={styles.header}>
            <View style={[styles.iconContainer, { backgroundColor: theme.colors.warning + '20' }]}>
              <Title size="4xl" color="error" style={styles.icon}>{getErrorIcon()}</Title>
            </View>
            <View style={styles.headerText}>
              <Title size="xl" color="primary" style={[styles.title, { color: theme.colors.textPrimary }]}>{getErrorTitle()}</Title>
              <Body color="secondary" style={[styles.description, { color: theme.colors.textSecondary }]}>
                {getErrorDescription()}
              </Body>
            </View>
          </View>

          {/* Progress Indicator */}
          <View style={styles.progressSection}>
            <View style={styles.progressHeader}>
              <Label color="primary" style={[styles.progressTitle, { color: theme.colors.textPrimary }]}>{t('permissionError.permissionStatus')}</Label>
              <Caption color="secondary" style={[styles.progressCounter, { color: theme.colors.textSecondary, backgroundColor: theme.colors.surfaceSecondary }]}>
                {currentStep + 1} / {steps.length}
              </Caption>
            </View>
            <View style={[styles.progressBar, { backgroundColor: theme.colors.surfaceSecondary }]}>
              <View 
                style={[
                  styles.progressFill, 
                  { 
                    width: `${((currentStep + 1) / steps.length) * 100}%`,
                    backgroundColor: theme.colors.brand
                  }
                ]} 
              />
            </View>
          </View>

          {/* Current Step Card */}
          {currentStepData && (
            <View style={[styles.currentStepCard, { backgroundColor: theme.colors.surfacePrimary, borderColor: theme.colors.borderLight }]}>
              <View style={styles.stepHeader}>
                <View style={[styles.stepIconContainer, { backgroundColor: theme.colors.surfaceSecondary }]}>
                  <Title size="lg" color="primary" style={styles.stepIcon}>{currentStepData.icon}</Title>
                </View>
                <View style={styles.stepInfo}>
                  <Title size="lg" color="primary" style={[styles.stepTitle, { color: theme.colors.textPrimary }]}>{currentStepData.title}</Title>
                  <Body color="secondary" style={[styles.stepDescription, { color: theme.colors.textSecondary }]}>{currentStepData.description}</Body>
                </View>
                {(() => {
                  const currentPermission = localPermissions?.[currentStepData.id as keyof typeof localPermissions] as PermissionStatus | undefined;
                  const isBlocked = currentPermission?.blocked || false;
                  const isDenied = currentPermission?.denied || false;
                  const isUnavailable = currentPermission?.unavailable || false;
                  const isCompleted = currentStepData.granted;
                  
                  let statusIcon = '⏳';
                  
                  if (isCompleted) {
                    statusIcon = '✓';
                  } else if (isBlocked) {
                    statusIcon = '🚫';
                  } else if (isUnavailable) {
                    statusIcon = '❓';
                  } else if (isDenied) {
                    statusIcon = '⚠️';
                  }
                  
                  let badgeBgColor = theme.colors.surfaceSecondary;
                  let badgeTextColor = theme.colors.textSecondary;
                  
                  if (isCompleted) {
                    badgeBgColor = theme.colors.success + '20';
                    badgeTextColor = theme.colors.success;
                  } else if (isBlocked) {
                    badgeBgColor = theme.colors.error + '20';
                    badgeTextColor = theme.colors.error;
                  } else if (isUnavailable) {
                    badgeBgColor = theme.colors.surfaceSecondary;
                    badgeTextColor = theme.colors.textSecondary;
                  } else if (isDenied) {
                    badgeBgColor = theme.colors.warning + '20';
                    badgeTextColor = theme.colors.warning;
                  }
                  
                  return (
                    <View style={[styles.statusBadge, { backgroundColor: badgeBgColor }]}>
                      <Text style={[styles.statusBadgeText, { color: badgeTextColor }]}>
                        {statusIcon}
                      </Text>
                    </View>
                  );
                })()}
              </View>

              {/* Loading State */}
              {(loading || isRequesting) && (
                <View style={[styles.loadingContainer, { borderTopColor: theme.colors.borderLight }]}>
                  <ActivityIndicator size="small" color={theme.colors.brand} />
                  <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
                    {isRequesting ? t('permissionError.requestingPermission') : t('permissionError.checkingPermission')}
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Permissions Overview */}
          <View style={styles.permissionsOverview}>
            <Text style={[styles.overviewTitle, { color: theme.colors.textPrimary }]}>{t('permissionError.allPermissionsStatus')}</Text>
            <View style={styles.permissionsList}>
              {steps.map((step, stepIndex) => {
                const currentPermission = localPermissions?.[step.id as keyof typeof localPermissions] as PermissionStatus | undefined;
                const isCompleted = step.granted;
                const isBlocked = currentPermission?.blocked || false;
                const isDenied = currentPermission?.denied || false;
                const isUnavailable = currentPermission?.unavailable || false;
                const isCurrentStep = stepIndex === currentStep;
                
                let statusIcon = '○';
                let itemStyle = styles.permissionItem;
                let descText = step.description;
                
                if (isCompleted) {
                  statusIcon = '✓';
                  itemStyle = styles.permissionItemCompleted;
                } else if (isBlocked) {
                  statusIcon = '🚫';
                  itemStyle = styles.permissionItemBlocked;
                  descText = t('permissionError.permanentlyDeniedSettings');
                } else if (isUnavailable) {
                  statusIcon = '❓';
                  itemStyle = styles.permissionItemUnavailable;
                  descText = t('permissionError.permissionUnavailableSettings');
                } else if (isDenied) {
                  statusIcon = '⚠️';
                  itemStyle = styles.permissionItemDenied;
                  descText = t('permissionError.permissionDeniedSettings');
                } else if (isCurrentStep) {
                  statusIcon = '⏳';
                  itemStyle = styles.permissionItemActive;
                }
                
                let itemBgColor = theme.colors.surfacePrimary;
                let itemBorderColor = theme.colors.borderLight;
                let titleColor = theme.colors.textPrimary;
                let statusBgColor = theme.colors.surfaceSecondary;
                let statusTextColor = theme.colors.textSecondary;
                
                if (isCompleted) {
                  itemBgColor = theme.colors.success + '15';
                  itemBorderColor = theme.colors.success;
                  titleColor = theme.colors.success;
                  statusBgColor = theme.colors.success;
                  statusTextColor = theme.colors.surfacePrimary;
                } else if (isBlocked) {
                  itemBgColor = theme.colors.error + '15';
                  itemBorderColor = theme.colors.error;
                  titleColor = theme.colors.error;
                  statusBgColor = theme.colors.error;
                  statusTextColor = theme.colors.surfacePrimary;
                } else if (isUnavailable) {
                  itemBgColor = theme.colors.surfaceSecondary;
                  itemBorderColor = theme.colors.borderLight;
                  titleColor = theme.colors.textSecondary;
                  statusBgColor = theme.colors.surfaceTertiary;
                  statusTextColor = theme.colors.textSecondary;
                } else if (isDenied) {
                  itemBgColor = theme.colors.warning + '15';
                  itemBorderColor = theme.colors.warning;
                  titleColor = theme.colors.warning;
                  statusBgColor = theme.colors.warning;
                  statusTextColor = theme.colors.surfacePrimary;
                } else if (isCurrentStep) {
                  itemBgColor = theme.colors.brand + '15';
                  itemBorderColor = theme.colors.brand;
                  titleColor = theme.colors.brand;
                  statusBgColor = theme.colors.brand;
                  statusTextColor = theme.colors.surfacePrimary;
                }
                
                return (
                  <View 
                    key={step.id} 
                    style={[itemStyle, { backgroundColor: itemBgColor, borderColor: itemBorderColor }]}
                  >
                    <View style={[styles.permissionIcon, { backgroundColor: theme.colors.surfaceSecondary }]}>
                      <Text style={styles.permissionIconText}>{step.icon}</Text>
                    </View>
                    <View style={styles.permissionContent}>
                      <Text style={[styles.permissionTitle, { color: titleColor }]}>
                        {step.title}
                      </Text>
                      <Text style={[styles.permissionDesc, { color: theme.colors.textSecondary }]}>
                        {descText}
                      </Text>
                    </View>
                    <View style={[styles.permissionStatus, { backgroundColor: statusBgColor }]}>
                      <Text style={[styles.permissionStatusText, { color: statusTextColor }]}>
                        {statusIcon}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionsContainer}>
            {/* Show when all permissions are completed */}
            {allPermissionsGranted && (
              <View style={[styles.completedContainer, { backgroundColor: theme.colors.success + '15', borderColor: theme.colors.success }]}>
                <Text style={styles.completedIcon}>🎉</Text>
                <Text style={[styles.completedTitle, { color: theme.colors.success }]}>{t('permissionError.allCompleted')}</Text>
                <Text style={[styles.completedDescription, { color: theme.colors.success }]}>{t('permissionError.allCompletedDesc')}</Text>
              </View>
            )}

            {/* Primary Action */}
            {!currentStepData?.granted && !allPermissionsGranted && (() => {
              const currentPermission = localPermissions?.[currentStepData?.id as keyof typeof localPermissions] as PermissionStatus | undefined;
              const isBlocked = currentPermission?.blocked || false;
              
              if (isBlocked) {
                return (
                  <TouchableOpacity
                    style={[styles.blockedAction, { backgroundColor: theme.colors.error }]}
                    onPress={handleOpenSettings}
                  >
                    <Text style={styles.blockedActionIcon}>⚙️</Text>
                    <Text style={[styles.blockedActionText, { color: theme.colors.surfacePrimary }]}>
                      {t('permissionError.goToSettings')}
                    </Text>
                  </TouchableOpacity>
                );
              } else {
                return (
                  <TouchableOpacity
                    style={[
                      styles.primaryAction, 
                      { backgroundColor: theme.colors.brand },
                      (loading || isRequesting) && { backgroundColor: theme.colors.disabled }
                    ]}
                    onPress={handleRequestSpecificPermission}
                    disabled={loading || isRequesting}
                  >
                    <Text style={styles.primaryActionIcon}>
                      {isRequesting ? '⏳' : '🔑'}
                    </Text>
                    <Text style={[styles.primaryActionText, { color: theme.colors.surfacePrimary }]}>
                      {isRequesting ? t('permissionError.requesting') : t('permissionError.grantPermission')}
                    </Text>
                  </TouchableOpacity>
                );
              }
            })()}

            {/* Secondary Actions */}
            <View style={styles.secondaryActions}>
              {currentStep > 0 && (
              <TouchableOpacity
                style={[styles.secondaryAction, { backgroundColor: theme.colors.surfacePrimary, borderColor: theme.colors.borderLight }]}
                onPress={handlePreviousStep}
              >
                <Text style={styles.secondaryActionIcon}>⬅️</Text>
                <Text style={[styles.secondaryActionText, { color: theme.colors.textPrimary }]}>{t('common.back')}</Text>
              </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[
                  styles.secondaryAction, 
                  { backgroundColor: theme.colors.surfacePrimary, borderColor: theme.colors.borderLight },
                  (loading || isRequesting) && { backgroundColor: theme.colors.surfaceSecondary, borderColor: theme.colors.borderLight }
                ]}
                onPress={handleRequestAllPermissions}
                disabled={loading || isRequesting}
              >
                <Text style={styles.secondaryActionIcon}>🔄</Text>
                <Text style={[styles.secondaryActionText, { color: theme.colors.textPrimary }]}>{t('permissionError.requestAll')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.secondaryAction, { backgroundColor: theme.colors.surfacePrimary, borderColor: theme.colors.borderLight }]}
                onPress={handleOpenSettings}
              >
                <Text style={styles.secondaryActionIcon}>⚙️</Text>
                <Text style={[styles.secondaryActionText, { color: theme.colors.textPrimary }]}>{t('permissions.openSettings')}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Help Section */}
          <View style={[styles.helpSection, { backgroundColor: theme.colors.info + '15', borderColor: theme.colors.info + '40' }]}>
            <View style={styles.helpHeader}>
              <Text style={styles.helpIcon}>💡</Text>
              <Text style={[styles.helpTitle, { color: theme.colors.info }]}>{t('permissionError.howToGrant')}</Text>
            </View>
            <Text style={[styles.helpText, { color: theme.colors.textSecondary }]}>
              {Platform.OS === 'ios' ? t('permissionError.howToGrantIOS') : t('permissionError.howToGrantAndroid')}
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  // Compact Header Styles
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingVertical: 8,
  },
  headerText: {
    flex: 1,
    marginLeft: 12,
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  icon: {
    fontSize: 24,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
    letterSpacing: -0.2,
  },
  description: {
    fontSize: 12,
    lineHeight: 16,
  },
  // Progress Section Styles
  progressSection: {
    marginBottom: 16,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  progressCounter: {
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  // Current Step Card Styles
  currentStepCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
    borderWidth: 1,
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  stepIcon: {
    fontSize: 20,
  },
  stepInfo: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  stepDescription: {
    fontSize: 12,
    lineHeight: 16,
  },
  statusBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusBadgeText: {
    fontSize: 14,
    fontWeight: '700',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  loadingText: {
    fontSize: 12,
    marginLeft: 6,
  },
  // Permissions Overview Styles
  permissionsOverview: {
    marginBottom: 16,
  },
  overviewTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  permissionsList: {
    gap: 6,
  },
  permissionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
  },
  permissionItemActive: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
  },
  permissionItemCompleted: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
  },
  permissionItemBlocked: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
  },
  permissionItemDenied: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
  },
  permissionItemUnavailable: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
  },
  permissionIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  permissionIconText: {
    fontSize: 14,
  },
  permissionContent: {
    flex: 1,
  },
  permissionTitle: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 1,
  },
  permissionDesc: {
    fontSize: 10,
    lineHeight: 12,
  },
  permissionStatus: {
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  permissionStatusText: {
    fontSize: 9,
    fontWeight: '700',
  },
  // Action Buttons Container Styles
  actionsContainer: {
    marginBottom: 16,
  },
  completedContainer: {
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    marginBottom: 16,
  },
  completedIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  completedTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  completedDescription: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  primaryAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginBottom: 8,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  primaryActionDisabled: {
    shadowOpacity: 0,
    elevation: 0,
  },
  primaryActionIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  primaryActionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  blockedAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginBottom: 8,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  blockedActionIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  blockedActionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  secondaryActions: {
    flexDirection: 'row',
    gap: 6,
  },
  secondaryAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
  },
  secondaryActionIcon: {
    fontSize: 14,
    marginRight: 4,
  },
  secondaryActionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  // Help Section Styles
  helpSection: {
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
  },
  helpHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  helpIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  helpTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  helpText: {
    fontSize: 12,
    lineHeight: 16,
  },
});

export default PermissionErrorScreen;
