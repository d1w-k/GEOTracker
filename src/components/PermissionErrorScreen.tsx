// 📄 PermissionErrorScreen.tsx — Screen component for displaying permission errors and retry options.

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PermissionError, PermissionStatus, PermissionService, PermissionResult } from '../services/PermissionService';
import { useI18n } from '../i18n';
import { Title, Body, Caption, Label } from './ui/Text';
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

  // PermissionService instance
  const permissionService = PermissionService.getInstance();

  // Update local state when permissions prop changes
  useEffect(() => {
    setLocalPermissions(permissions);
  }, [permissions]);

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
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Compact Header */}
          <View style={styles.header}>
            <View style={styles.iconContainer}>
              <Title size="4xl" color="error" style={styles.icon}>{getErrorIcon()}</Title>
            </View>
            <View style={styles.headerText}>
              <Title size="xl" color="primary" style={styles.title}>{getErrorTitle()}</Title>
              <Body color="secondary" style={styles.description}>
                {getErrorDescription()}
              </Body>
            </View>
          </View>

          {/* Progress Indicator */}
          <View style={styles.progressSection}>
            <View style={styles.progressHeader}>
              <Label color="primary" style={styles.progressTitle}>{t('permissionError.permissionStatus')}</Label>
              <Caption color="secondary" style={styles.progressCounter}>
                {currentStep + 1} / {steps.length}
              </Caption>
            </View>
            <View style={styles.progressBar}>
              <View 
                style={[
                  styles.progressFill, 
                  { width: `${((currentStep + 1) / steps.length) * 100}%` }
                ]} 
              />
            </View>
          </View>

          {/* Current Step Card */}
          {currentStepData && (
            <View style={styles.currentStepCard}>
              <View style={styles.stepHeader}>
                <View style={styles.stepIconContainer}>
                  <Title size="lg" color="primary" style={styles.stepIcon}>{currentStepData.icon}</Title>
                </View>
                <View style={styles.stepInfo}>
                  <Title size="lg" color="primary" style={styles.stepTitle}>{currentStepData.title}</Title>
                  <Body color="secondary" style={styles.stepDescription}>{currentStepData.description}</Body>
                </View>
                {(() => {
                  const currentPermission = localPermissions?.[currentStepData.id as keyof typeof localPermissions] as PermissionStatus | undefined;
                  const isBlocked = currentPermission?.blocked || false;
                  const isDenied = currentPermission?.denied || false;
                  const isUnavailable = currentPermission?.unavailable || false;
                  const isCompleted = currentStepData.granted;
                  
                  let statusIcon = '⏳';
                  let statusStyle = styles.statusBadgePending;
                  let textStyle = styles.statusBadgeTextPending;
                  
                  if (isCompleted) {
                    statusIcon = '✓';
                    statusStyle = styles.statusBadgeSuccess;
                    textStyle = styles.statusBadgeTextSuccess;
                  } else if (isBlocked) {
                    statusIcon = '🚫';
                    statusStyle = styles.statusBadgeBlocked;
                    textStyle = styles.statusBadgeTextBlocked;
                  } else if (isUnavailable) {
                    statusIcon = '❓';
                    statusStyle = styles.statusBadgeUnavailable;
                    textStyle = styles.statusBadgeTextUnavailable;
                  } else if (isDenied) {
                    statusIcon = '⚠️';
                    statusStyle = styles.statusBadgeDenied;
                    textStyle = styles.statusBadgeTextDenied;
                  }
                  
                  return (
                    <View style={[styles.statusBadge, statusStyle]}>
                      <Text style={[styles.statusBadgeText, textStyle]}>
                        {statusIcon}
                      </Text>
                    </View>
                  );
                })()}
              </View>

              {/* Loading State */}
              {(loading || isRequesting) && (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="small" color="#3B82F6" />
                  <Text style={styles.loadingText}>
                    {isRequesting ? t('permissionError.requestingPermission') : t('permissionError.checkingPermission')}
                  </Text>
                </View>
              )}
            </View>
          )}

          {/* Permissions Overview */}
          <View style={styles.permissionsOverview}>
            <Text style={styles.overviewTitle}>{t('permissionError.allPermissionsStatus')}</Text>
            <View style={styles.permissionsList}>
              {steps.map((step, stepIndex) => {
                const currentPermission = localPermissions?.[step.id as keyof typeof localPermissions] as PermissionStatus | undefined;
                const isCompleted = step.granted;
                const isBlocked = currentPermission?.blocked || false;
                const isDenied = currentPermission?.denied || false;
                const isUnavailable = currentPermission?.unavailable || false;
                const isCurrentStep = stepIndex === currentStep;
                
                let statusIcon = '○';
                let statusStyle = styles.permissionStatusPending;
                let textStyle = styles.permissionStatusTextPending;
                let itemStyle = styles.permissionItem;
                let titleStyle = styles.permissionTitlePending;
                let descText = step.description;
                
                if (isCompleted) {
                  statusIcon = '✓';
                  statusStyle = styles.permissionStatusSuccess;
                  textStyle = styles.permissionStatusTextSuccess;
                  itemStyle = styles.permissionItemCompleted;
                  titleStyle = styles.permissionTitleCompleted;
                } else if (isBlocked) {
                  statusIcon = '🚫';
                  statusStyle = styles.permissionStatusBlocked;
                  textStyle = styles.permissionStatusTextBlocked;
                  itemStyle = styles.permissionItemBlocked;
                  titleStyle = styles.permissionTitleBlocked;
                  descText = t('permissionError.permanentlyDeniedSettings');
                } else if (isUnavailable) {
                  statusIcon = '❓';
                  statusStyle = styles.permissionStatusUnavailable;
                  textStyle = styles.permissionStatusTextUnavailable;
                  itemStyle = styles.permissionItemUnavailable;
                  titleStyle = styles.permissionTitleUnavailable;
                  descText = t('permissionError.permissionUnavailableSettings');
                } else if (isDenied) {
                  statusIcon = '⚠️';
                  statusStyle = styles.permissionStatusDenied;
                  textStyle = styles.permissionStatusTextDenied;
                  itemStyle = styles.permissionItemDenied;
                  titleStyle = styles.permissionTitleDenied;
                  descText = t('permissionError.permissionDeniedSettings');
                } else if (isCurrentStep) {
                  statusIcon = '⏳';
                  statusStyle = styles.permissionStatusActive;
                  textStyle = styles.permissionStatusTextActive;
                  itemStyle = styles.permissionItemActive;
                  titleStyle = styles.permissionTitleActive;
                }
                
                return (
                  <View 
                    key={step.id} 
                    style={[itemStyle]}
                  >
                    <View style={styles.permissionIcon}>
                      <Text style={styles.permissionIconText}>{step.icon}</Text>
                    </View>
                    <View style={styles.permissionContent}>
                      <Text style={[styles.permissionTitle, titleStyle]}>
                        {step.title}
                      </Text>
                      <Text style={styles.permissionDesc}>
                        {descText}
                      </Text>
                    </View>
                    <View style={[styles.permissionStatus, statusStyle]}>
                      <Text style={[styles.permissionStatusText, textStyle]}>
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
              <View style={styles.completedContainer}>
                <Text style={styles.completedIcon}>🎉</Text>
                <Text style={styles.completedTitle}>{t('permissionError.allCompleted')}</Text>
                <Text style={styles.completedDescription}>{t('permissionError.allCompletedDesc')}</Text>
              </View>
            )}

            {/* Primary Action */}
            {!currentStepData?.granted && !allPermissionsGranted && (() => {
              const currentPermission = localPermissions?.[currentStepData?.id as keyof typeof localPermissions] as PermissionStatus | undefined;
              const isBlocked = currentPermission?.blocked || false;
              
              if (isBlocked) {
                return (
                  <TouchableOpacity
                    style={styles.blockedAction}
                    onPress={handleOpenSettings}
                  >
                    <Text style={styles.blockedActionIcon}>⚙️</Text>
                    <Text style={styles.blockedActionText}>
                      {t('permissionError.goToSettings')}
                    </Text>
                  </TouchableOpacity>
                );
              } else {
                return (
                  <TouchableOpacity
                    style={[styles.primaryAction, (loading || isRequesting) && styles.primaryActionDisabled]}
                    onPress={handleRequestSpecificPermission}
                    disabled={loading || isRequesting}
                  >
                    <Text style={styles.primaryActionIcon}>
                      {isRequesting ? '⏳' : '🔑'}
                    </Text>
                    <Text style={styles.primaryActionText}>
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
                  style={styles.secondaryAction}
                  onPress={handlePreviousStep}
                >
                  <Text style={styles.secondaryActionIcon}>⬅️</Text>
                  <Text style={styles.secondaryActionText}>{t('common.back')}</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[styles.secondaryAction, (loading || isRequesting) && styles.secondaryActionDisabled]}
                onPress={handleRequestAllPermissions}
                disabled={loading || isRequesting}
              >
                <Text style={styles.secondaryActionIcon}>🔄</Text>
                <Text style={styles.secondaryActionText}>{t('permissionError.requestAll')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.secondaryAction}
                onPress={handleOpenSettings}
              >
                <Text style={styles.secondaryActionIcon}>⚙️</Text>
                <Text style={styles.secondaryActionText}>{t('permissions.openSettings')}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Help Section */}
          <View style={styles.helpSection}>
            <View style={styles.helpHeader}>
              <Text style={styles.helpIcon}>💡</Text>
              <Text style={styles.helpTitle}>{t('permissionError.howToGrant')}</Text>
            </View>
            <Text style={styles.helpText}>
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
    backgroundColor: '#F8FAFC',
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
    backgroundColor: '#FEF3C7',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#F59E0B',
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
    color: '#1F2937',
    marginBottom: 4,
    letterSpacing: -0.2,
  },
  description: {
    fontSize: 12,
    color: '#6B7280',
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
    color: '#374151',
  },
  progressCounter: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#3B82F6',
    borderRadius: 4,
  },
  // Current Step Card Styles
  currentStepCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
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
    color: '#1F2937',
    marginBottom: 2,
  },
  stepDescription: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 16,
  },
  statusBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusBadgeSuccess: {
    backgroundColor: '#D1FAE5',
  },
  statusBadgeError: {
    backgroundColor: '#FEE2E2',
  },
  statusBadgeBlocked: {
    backgroundColor: '#FEE2E2',
  },
  statusBadgeDenied: {
    backgroundColor: '#FEF3C7',
  },
  statusBadgeUnavailable: {
    backgroundColor: '#E5E7EB',
  },
  statusBadgePending: {
    backgroundColor: '#FEF3C7',
  },
  statusBadgeText: {
    fontSize: 14,
    fontWeight: '700',
  },
  statusBadgeTextSuccess: {
    color: '#059669',
  },
  statusBadgeTextError: {
    color: '#DC2626',
  },
  statusBadgeTextBlocked: {
    color: '#DC2626',
  },
  statusBadgeTextDenied: {
    color: '#D97706',
  },
  statusBadgeTextUnavailable: {
    color: '#6B7280',
  },
  statusBadgeTextPending: {
    color: '#D97706',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  loadingText: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 6,
  },
  // Permissions Overview Styles
  permissionsOverview: {
    marginBottom: 16,
  },
  overviewTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  permissionsList: {
    gap: 6,
  },
  permissionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  permissionItemActive: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#3B82F6',
  },
  permissionItemCompleted: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#10B981',
  },
  permissionItemBlocked: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#EF4444',
  },
  permissionItemDenied: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  permissionItemUnavailable: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#6B7280',
  },
  permissionIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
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
  permissionTitleCompleted: {
    color: '#10B981',
  },
  permissionTitleBlocked: {
    color: '#EF4444',
  },
  permissionTitleDenied: {
    color: '#F59E0B',
  },
  permissionTitleUnavailable: {
    color: '#6B7280',
  },
  permissionTitleActive: {
    color: '#3B82F6',
  },
  permissionTitlePending: {
    color: '#6B7280',
  },
  permissionDesc: {
    fontSize: 10,
    color: '#9CA3AF',
    lineHeight: 12,
  },
  permissionStatus: {
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  permissionStatusSuccess: {
    backgroundColor: '#10B981',
  },
  permissionStatusError: {
    backgroundColor: '#EF4444',
  },
  permissionStatusBlocked: {
    backgroundColor: '#EF4444',
  },
  permissionStatusDenied: {
    backgroundColor: '#F59E0B',
  },
  permissionStatusUnavailable: {
    backgroundColor: '#6B7280',
  },
  permissionStatusActive: {
    backgroundColor: '#3B82F6',
  },
  permissionStatusPending: {
    backgroundColor: '#D1D5DB',
  },
  permissionStatusText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  permissionStatusTextSuccess: {
    color: '#FFFFFF',
  },
  permissionStatusTextError: {
    color: '#FFFFFF',
  },
  permissionStatusTextBlocked: {
    color: '#FFFFFF',
  },
  permissionStatusTextDenied: {
    color: '#FFFFFF',
  },
  permissionStatusTextUnavailable: {
    color: '#FFFFFF',
  },
  permissionStatusTextActive: {
    color: '#FFFFFF',
  },
  permissionStatusTextPending: {
    color: '#6B7280',
  },
  // Action Buttons Container Styles
  actionsContainer: {
    marginBottom: 16,
  },
  completedContainer: {
    backgroundColor: '#ECFDF5',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#10B981',
    marginBottom: 16,
  },
  completedIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  completedTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#10B981',
    marginBottom: 8,
    textAlign: 'center',
  },
  completedDescription: {
    fontSize: 14,
    color: '#059669',
    textAlign: 'center',
    lineHeight: 20,
  },
  primaryAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3B82F6',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginBottom: 8,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  primaryActionCompleted: {
    backgroundColor: '#10B981',
    shadowColor: '#10B981',
  },
  primaryActionDisabled: {
    backgroundColor: '#9CA3AF',
    shadowOpacity: 0,
    elevation: 0,
  },
  primaryActionIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  primaryActionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  blockedAction: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EF4444',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginBottom: 8,
    shadowColor: '#EF4444',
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
    color: '#FFFFFF',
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
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  secondaryActionDisabled: {
    backgroundColor: '#F9FAFB',
    borderColor: '#E5E7EB',
  },
  secondaryActionIcon: {
    fontSize: 14,
    marginRight: 4,
  },
  secondaryActionText: {
    color: '#374151',
    fontSize: 12,
    fontWeight: '600',
  },
  // Help Section Styles
  helpSection: {
    backgroundColor: '#F0F9FF',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BAE6FD',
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
    color: '#1E40AF',
  },
  helpText: {
    fontSize: 12,
    color: '#1E40AF',
    lineHeight: 16,
  },
});

export default PermissionErrorScreen;
