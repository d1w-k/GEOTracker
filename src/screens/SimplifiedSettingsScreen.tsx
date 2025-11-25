// 📄 SimplifiedSettingsScreen.tsx — User-friendly settings management with simplified interface.

/**
 * SIMPLIFIED SETTINGS PAGE - User-friendly and understandable settings management
 * 
 * This page consists of 3 main sections:
 * 1. Basic Settings: Location interval and accuracy
 * 2. Battery Settings: Battery mode and saving
 * 3. Notifications: Notification settings
 * 
 * Features:
 * - Simple and understandable interface
 * - Instant setting changes
 * - Visual feedback
 * - Quick presets
 */
import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
// import { useBattery } from '../hooks/useBattery';
import { useLocationSettings } from '../hooks/useLocationSettings';
import { LocationSettings } from '../services/LocationSettingsService';
import { useI18n } from '../i18n/index';
import { BackgroundLocationService } from '../services/BackgroundLocationService';
import { RestartConfirmationModal } from '../components/RestartConfirmationModal';

// Modern UI Components
import Card from '../components/ui/Card';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import Icon from '../components/ui/Icon';
import { Body, Caption, Label } from '../components/ui/Text';
// import { Title } from '../components/ui/Text';

// Theme
import { useThemeContext } from '../contexts/ThemeContext';

const SimplifiedSettingsScreen: React.FC = () => {
  const [isApplying, setIsApplying] = useState(false);
  const [restartModalVisible, setRestartModalVisible] = useState(false);
  const [pendingChange, setPendingChange] = useState<{
    key: keyof LocationSettings | null;
    value: any;
  }>({ key: null, value: null });
  const { t } = useI18n();
  
  // Theme and responsive hooks
  const { theme, themeMode, setTheme } = useThemeContext();
  
  // Create dynamic styles with theme
  const styles = createStyles(theme);
  
  // const {
  //   batteryInfo,
  //   currentPowerMode,
  //   powerModes,
  //   loading: batteryLoading,
  //   setPowerMode,
  // } = useBattery();

  const {
    settings,
    // presets,
    loading: settingsLoading,
    updateSetting,
    // applyPreset,
  } = useLocationSettings();


  // Check if setting requires restart
  const requiresRestart = (key: keyof LocationSettings): boolean => {
    const restartKeys: (keyof LocationSettings)[] = [
      'locationInterval',
      'locationAccuracy',
      'maxAccuracyThreshold',
      'distanceFilter',
      'backgroundLocationEnabled',
      'backgroundInterval',
      'powerSaveMode',
      'enableHighAccuracy',
      'fastestInterval',
    ];
    return restartKeys.includes(key);
  };

  // Check if tracker is running
  const isTrackerRunning = (): boolean => {
    return BackgroundLocationService.getInstance().isTrackingActive;
  };

  // Update setting
  const handleSettingUpdate = async <K extends keyof LocationSettings>(
    key: K,
    value: LocationSettings[K]
  ) => {
    console.log('🔍 handleSettingUpdate called:', { key, value });
    const needsRestart = requiresRestart(key);
    const trackerRunning = isTrackerRunning();
    console.log('🔍 Check results:', { needsRestart, trackerRunning, willShowModal: needsRestart && trackerRunning });
    
    // Check if restart is required and tracker is running
    if (needsRestart && trackerRunning) {
      console.log('✅ Showing restart modal');
      // Show modal
      setPendingChange({ key, value });
      setRestartModalVisible(true);
      console.log('✅ Modal state set to true');
      return;
    }

    console.log('✅ No modal needed, updating directly');
    // No restart needed, update directly
    setIsApplying(true);
    try {
      await updateSetting(key, value);
    } catch {
      Alert.alert('❌ ' + t('common.error'), t('errors.settingsUpdateFailed'));
    } finally {
      setIsApplying(false);
    }
  };

  // Handle restart confirmation
  const handleRestartConfirm = async () => {
    if (!pendingChange.key) return;
    
    setRestartModalVisible(false);
    setIsApplying(true);
    try {
      await updateSetting(pendingChange.key, pendingChange.value);
    } catch {
      Alert.alert('❌ ' + t('common.error'), t('errors.settingsUpdateFailed'));
    } finally {
      setIsApplying(false);
      setPendingChange({ key: null, value: null });
    }
  };

  // Handle restart cancel
  const handleRestartCancel = () => {
    setRestartModalVisible(false);
    setPendingChange({ key: null, value: null });
  };

  // Apply preset
  // const handlePresetApply = async (presetId: string) => {
  //   setIsApplying(true);
  //   try {
  //     await applyPreset(presetId);
  //     Alert.alert('✅ ' + t('common.success'), t('settings.presetApplied'));
  //   } catch {
  //     Alert.alert('❌ ' + t('common.error'), t('errors.presetApplyFailed'));
  //   } finally {
  //     setIsApplying(false);
  //   }
  // };

  // Change power mode
  // const handlePowerModeChange = async (modeId: string) => {
  //   setIsApplying(true);
  //   try {
  //     await setPowerMode(modeId);
  //     console.log('✅ ' + t('debug.powerModeChanged') + ':', modeId);
  //   } catch {
  //     Alert.alert('❌ ' + t('common.error'), t('errors.powerModeChangeFailed'));
  //   } finally {
  //     setIsApplying(false);
  //   }
  // };

  // Format time
  const formatTime = (ms: number): string => {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${Math.floor(ms / 1000)}s`;
    if (ms < 3600000) return `${Math.floor(ms / 60000)}m`;
    return `${Math.floor(ms / 3600000)}h`;
  };

  // Format accuracy
  const formatAccuracy = (accuracy: string): string => {
    switch (accuracy) {
      case 'high': return t('settings.accuracy.high');
      case 'medium': return t('settings.accuracy.medium');
      case 'low': return t('settings.accuracy.low');
      default: return accuracy;
    }
  };

  // Loading indicator
  if (settingsLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.backgroundPrimary }]} edges={['top', 'bottom']}>
        <View style={styles.loadingContainer}>
          <LoadingSpinner 
            type="spinner" 
            size="large" 
            color={theme.colors.brand}
            text={t('settings.applyingSettings')}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.backgroundPrimary }]} edges={['top', 'bottom']}>
      <ScrollView 
        style={styles.scrollView} 
        contentContainerStyle={styles.scrollViewContent}
        showsVerticalScrollIndicator={false}
      >
        
        {/* Location Interval - Enhanced */}
        <Card variant="elevated" style={styles.settingCard}>
          <TouchableOpacity 
            activeOpacity={0.7}
          >
            <View style={styles.settingHeader}>
              <View style={styles.settingTitleContainer}>
                <View style={[styles.settingIconContainer, { backgroundColor: theme.colors.brand + '20' }]}>
                  <Icon name="clock" size="sm" color={theme.colors.brand} />
                </View>
                <View style={styles.settingTextContainer}>
                  <Label color="primary" style={styles.settingTitle}>
                    {t('settings.locationInterval')}
                  </Label>
                  <Caption color="secondary" style={styles.settingDescription}>
                    {t('settings.locationIntervalDescription')}
                  </Caption>
                </View>
              </View>
              <View style={styles.settingValueContainer}>
                <Body color="brand" style={styles.settingValue}>
                  {settings ? formatTime(settings.locationInterval) : t('common.loading')}
                </Body>
                <Icon name="chevron-right" size="sm" color={theme.colors.textSecondary} />
              </View>
            </View>
            
            {/* Quick Options with Better UX */}
            <View style={styles.quickOptions}>
              {[
                { label: '30s', value: 30000, icon: 'clock' },
                { label: '1m', value: 60000, icon: 'clock' },
                { label: '2m', value: 120000, icon: 'clock' },
                { label: '5m', value: 300000, icon: 'clock' },
                { label: '10m', value: 600000, icon: 'clock' },
              ].map((option) => {
                const isSelected = settings?.locationInterval === option.value;
                return (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.quickOptionButton,
                      { 
                        backgroundColor: isSelected 
                          ? theme.colors.brand 
                          : theme.colors.surfacePrimary,
                        borderColor: isSelected 
                          ? theme.colors.brand 
                          : theme.colors.borderLight
                      }
                    ]}
                    onPress={() => handleSettingUpdate('locationInterval', option.value)}
                    disabled={isApplying}
                  >
                    {isSelected && (
                      <Icon 
                        name={option.icon} 
                        size="xs" 
                        color={theme.colors.surfacePrimary}
                      />
                    )}
                    <Caption style={[
                      styles.quickOptionText,
                      { 
                        color: isSelected 
                          ? theme.colors.surfacePrimary 
                          : theme.colors.textSecondary
                      }
                    ]}>
                      {option.label}
                    </Caption>
                  </TouchableOpacity>
                );
              })}
            </View>
          </TouchableOpacity>
        </Card>

        {/* Location Accuracy - Enhanced */}
        <Card variant="elevated" style={styles.settingCard}>
          <TouchableOpacity 
            activeOpacity={0.7}
          >
            <View style={styles.settingHeader}>
              <View style={styles.settingTitleContainer}>
                <View style={[styles.settingIconContainer, { backgroundColor: theme.colors.warning + '20' }]}>
                  <Icon name="target" size="sm" color={theme.colors.warning} />
                </View>
                <View style={styles.settingTextContainer}>
                  <Label color="primary" style={styles.settingTitle}>
                    {t('settings.locationAccuracy')}
                  </Label>
                  <Caption color="secondary" style={styles.settingDescription}>
                    {t('settings.locationAccuracyDescription')}
                  </Caption>
                </View>
              </View>
              <View style={styles.settingValueContainer}>
                <Body color="brand" style={styles.settingValue}>
                  {settings ? formatAccuracy(settings.locationAccuracy) : t('common.loading')}
                </Body>
                <Icon name="chevron-right" size="sm" color={theme.colors.textSecondary} />
              </View>
            </View>
            
            {/* Accuracy Options with Visual Indicators */}
            <View style={styles.quickOptions}>
              {[
                { label: t('settings.accuracy.high'), value: 'high', icon: 'target', color: theme.colors.success },
                { label: t('settings.accuracy.medium'), value: 'medium', icon: 'target', color: theme.colors.warning },
                { label: t('settings.accuracy.low'), value: 'low', icon: 'target', color: theme.colors.error },
              ].map((option) => {
                const isSelected = settings?.locationAccuracy === option.value;
                return (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.quickOptionButton,
                      { 
                        backgroundColor: isSelected 
                          ? option.color 
                          : theme.colors.surfacePrimary,
                        borderColor: isSelected 
                          ? option.color 
                          : theme.colors.borderLight
                      }
                    ]}
                    onPress={() => handleSettingUpdate('locationAccuracy', option.value as 'high' | 'medium' | 'low')}
                    disabled={isApplying}
                  >
                    {isSelected && (
                      <Icon 
                        name={option.icon} 
                        size="xs" 
                        color={theme.colors.surfacePrimary}
                      />
                    )}
                    <Caption style={[
                      styles.quickOptionText,
                      { 
                        color: isSelected 
                          ? theme.colors.surfacePrimary 
                          : theme.colors.textSecondary
                      }
                    ]}>
                      {option.label}
                    </Caption>
                  </TouchableOpacity>
                );
              })}
            </View>
          </TouchableOpacity>
        </Card>

        {/* Accuracy Threshold - Minimal */}
        <Card variant="elevated" style={styles.settingCard}>
          <View>
            <View style={styles.settingHeader}>
              <View style={styles.settingTitleContainer}>
                <Label color="primary" style={styles.settingTitle}>
                  {t('settings.maxAccuracyThreshold')}
                </Label>
              </View>
            </View>
            <View style={styles.quickOptions}>
              {[
                { label: '10m', value: 10 },
                { label: '25m', value: 25 },
                { label: '50m', value: 50 },
                { label: '100m', value: 100 },
                { label: '200m', value: 200 },
              ].map((option) => {
                const isSelected = settings?.maxAccuracyThreshold === option.value;
                return (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.quickOptionButton,
                    { 
                      backgroundColor: isSelected 
                        ? theme.colors.brand 
                        : theme.colors.surfacePrimary,
                      borderColor: isSelected 
                        ? theme.colors.brand 
                        : theme.colors.borderLight
                    }
                  ]}
                  onPress={() => handleSettingUpdate('maxAccuracyThreshold', option.value)}
                  disabled={isApplying}
                >
                  <Caption style={[
                    styles.quickOptionText,
                    { 
                      color: isSelected 
                        ? theme.colors.surfacePrimary 
                        : theme.colors.textSecondary
                    }
                  ]}>
                    {option.label}
                  </Caption>
                </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </Card>

        {/* Arka Plan Takibi */}
        <Card variant="elevated" style={styles.settingCard}>
          <View style={styles.settingHeader}>
            <View style={styles.settingTitleContainer}>
              <View style={styles.settingTextContainer}>
                <Label color="primary" style={styles.settingTitle}>
                  {t('settings.backgroundTracking')}
                </Label>
                <Caption color="secondary" style={styles.settingDescription}>
                  {t('settings.backgroundTrackingDescription')}
                </Caption>
              </View>
            </View>
            <Switch
              value={settings?.backgroundLocationEnabled || false}
              onValueChange={(value) => handleSettingUpdate('backgroundLocationEnabled', value)}
              disabled={isApplying}
              trackColor={{ false: theme.colors.borderLight, true: theme.colors.brand }}
              thumbColor={theme.colors.surfacePrimary}
            />
          </View>
        </Card>

        {/* Battery Settings */}
        {/* <View style={styles.section}>
          <Title size="lg" color="primary" style={styles.sectionTitle}>
            🔋 {t('settings.batterySettings')}
          </Title>
          
          {/* Pil Durumu */}
          {/* {batteryInfo && (
            <View style={styles.settingCard}>
              <View style={styles.batteryInfo}>
                <Body color="success" style={styles.batteryLevel}>
                  {batteryInfo.batteryLevel}%
                </Body>
                <Caption color="secondary" style={styles.batteryStatus}>
                  {batteryInfo.isCharging ? '🔌 ' + t('settings.charging') : '🔋 ' + t('settings.notCharging')}
                </Caption>
              </View>
            </View>
          )}

          {/* Pil Modu */}
          {/* <View style={styles.settingCard}>
            <Label color="primary" style={styles.settingTitle}>
              {t('settings.powerMode')}
            </Label>
            <Caption color="secondary" style={styles.settingDescription}>
              {t('settings.currentMode')}: {currentPowerMode ? t(`settings.powerModes.${currentPowerMode.id}.name`) : t('common.loading')}
            </Caption>
            <View style={styles.powerModeGrid}>
              {powerModes.map((mode) => (
                <TouchableOpacity
                  key={mode.id}
                  style={[
                    styles.powerModeCard,
                    currentPowerMode?.id === mode.id && styles.selectedPowerModeCard
                  ]}
                  onPress={() => handlePowerModeChange(mode.id)}
                  disabled={isApplying}
                >
                  <Caption style={styles.powerModeIcon}>{mode.icon}</Caption>
                  <Label style={[
                    styles.powerModeName,
                    currentPowerMode?.id === mode.id && styles.selectedPowerModeName
                  ]}>
                    {t(`settings.powerModes.${mode.id}.name`)}
                  </Label>
                  <Caption style={styles.powerModeDescription}>
                    {t(`settings.powerModes.${mode.id}.description`)}
                  </Caption>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View> */}

        {/* Quick Settings */}
        {/* <View style={styles.section}>
          <Title size="lg" color="primary" style={styles.sectionTitle}>
            ⚡ {t('settings.quickSettings')}
          </Title>
          <Caption color="secondary" style={styles.sectionDescription}>
            {t('settings.quickSettingsDescription')}
          </Caption>
          
          <View style={styles.presetGrid}>
            {presets.map((preset) => (
              <TouchableOpacity
                key={preset.id}
                style={styles.presetCard}
                onPress={() => handlePresetApply(preset.id)}
                disabled={isApplying}
              >
                <Caption style={styles.presetIcon}>{preset.icon}</Caption>
                <Label style={styles.presetName}>
                  {t(`settings.presets.${preset.id}.name`)}
                </Label>
                <Caption style={styles.presetDescription}>
                  {t(`settings.presets.${preset.id}.description`)}
                </Caption>
              </TouchableOpacity>
            ))}
          </View>
        </View> */}

        {/* Notifications */}
        {/* <View style={styles.section}>
          <Title size="lg" color="primary" style={styles.sectionTitle}>
            🔔 {t('settings.notifications')}
          </Title>
          
          <View style={styles.settingCard}>
            <View style={styles.settingHeader}>
              <Label color="primary" style={styles.settingTitle}>
                {t('settings.locationNotifications')}
              </Label>
              <Switch
                value={settings?.enableLocationNotifications || false}
                onValueChange={(value) => handleSettingUpdate('enableLocationNotifications', value)}
                disabled={isApplying}
                trackColor={{ false: theme.colors.borderLight, true: theme.colors.brand }}
                thumbColor={theme.colors.surfacePrimary}
              />
            </View>
            <Caption color="secondary" style={styles.settingDescription}>
              {t('settings.locationNotificationsDescription')}
            </Caption>
          </View>
        </View> */}

        {/* Theme Mode */}
       {/* <Card variant="elevated" style={styles.settingCard}>
          <View style={styles.settingHeader}>
            <View style={styles.settingTitleContainer}>
              <View style={[styles.settingIconContainer, { backgroundColor: theme.colors.info + '20' }]}>
                <Icon name="moon" size="sm" color={theme.colors.info} />
              </View>
              <View style={styles.settingTextContainer}>
                <Label color="primary" style={styles.settingTitle}>
                  {t('settings.theme')}
                </Label>
                <Caption color="secondary" style={styles.settingDescription}>
                  {t('settings.themeDescription')}
                </Caption>
              </View>
            </View>
          </View>
          
          {/* Theme Options *//*}
          <View style={styles.quickOptions}>
            <TouchableOpacity
              style={[
                styles.quickOptionButton,
                { 
                  backgroundColor: themeMode === 'light' 
                    ? theme.colors.brand 
                    : theme.colors.surfacePrimary,
                  borderColor: themeMode === 'light' 
                    ? theme.colors.brand 
                    : theme.colors.borderLight
                }
              ]}
              onPress={() => setTheme('light')}
            >
              {themeMode === 'light' && (
                <Icon 
                  name="check" 
                  size="xs" 
                  color={theme.colors.surfacePrimary}
                />
              )}
              <Caption style={[
                styles.quickOptionText,
                { 
                  color: themeMode === 'light' 
                    ? theme.colors.surfacePrimary 
                    : theme.colors.textSecondary
                }
              ]}>
                {t('settings.lightMode')}
              </Caption>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.quickOptionButton,
                { 
                  backgroundColor: themeMode === 'dark' 
                    ? theme.colors.brand 
                    : theme.colors.surfacePrimary,
                  borderColor: themeMode === 'dark' 
                    ? theme.colors.brand 
                    : theme.colors.borderLight
                }
              ]}
              onPress={() => setTheme('dark')}
            >
              {themeMode === 'dark' && (
                <Icon 
                  name="check" 
                  size="xs" 
                  color={theme.colors.surfacePrimary}
                />
              )}
              <Caption style={[
                styles.quickOptionText,
                { 
                  color: themeMode === 'dark' 
                    ? theme.colors.surfacePrimary 
                    : theme.colors.textSecondary
                }
              ]}>
                {t('settings.darkMode')}
              </Caption>
            </TouchableOpacity>
          </View>
        </Card>*/}

      </ScrollView>
      
      {/* Restart Confirmation Modal */}
      <RestartConfirmationModal
        visible={restartModalVisible}
        onConfirm={handleRestartConfirm}
        onCancel={handleRestartCancel}
      />
    </SafeAreaView>
  );
};

const createStyles = (theme: any) => StyleSheet.create({
  container: {
    flex: 1,
  },
  iconSpacing: {
    marginRight: 8,
  },
  scrollView: {
    flex: 1,
  },
  scrollViewContent: {
    paddingHorizontal: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 8,
    fontSize: 13,
    // color will be applied with theme
  },
  // Enhanced Header Styles
  headerCard: { 
    marginBottom: 16,
    padding: 16,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  titleTextContainer: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    opacity: 0.7,
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  // Section Styles
  section: { 
    marginBottom: 16,
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  // Enhanced Setting Item Styles
  settingItem: {
    marginBottom: 16,
    padding: 16,
    // backgroundColor will be applied with theme
    borderRadius: 12,
    borderWidth: 1,
    // borderColor will be applied with theme
  },
  settingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  settingTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  settingTextContainer: {
    flex: 1,
  },
  settingValueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionDescription: {
    fontSize: 11,
    // color will be applied with theme
    marginBottom: 10,
  },
  settingCard: {
    marginBottom: 16,
    padding: 16,
  },
  settingTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textPrimary,
  },
  settingValue: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.brand,
  },
  settingDescription: {
    fontSize: 10,
    color: theme.colors.textSecondary,
    marginBottom: 8,
  },
  quickOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'flex-start',
  },
  quickOptionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    minWidth: 50,
  },
  quickOption: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: theme.colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  selectedQuickOption: {
    backgroundColor: theme.colors.brand,
    borderColor: theme.colors.brand,
  },
  quickOptionText: {
    fontSize: 13,
    fontWeight: '600',
  },
  selectedQuickOptionText: {
    color: theme.colors.surfacePrimary,
  },
  batteryInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  batteryLevel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.colors.success,
  },
  batteryStatus: {
    fontSize: 11,
    color: theme.colors.textSecondary,
  },
  powerModeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  powerModeCard: {
    flex: 1,
    minWidth: '45%',
    padding: 8,
    borderRadius: 6,
    backgroundColor: theme.colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
  },
  selectedPowerModeCard: {
    backgroundColor: theme.colors.brandLight,
    borderColor: theme.colors.brand,
  },
  powerModeIcon: {
    fontSize: 16,
    marginBottom: 3,
  },
  powerModeName: {
    fontSize: 10,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    textAlign: 'center',
    marginBottom: 2,
  },
  selectedPowerModeName: {
    color: theme.colors.brand,
  },
  powerModeDescription: {
    fontSize: 8,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetCard: {
    flex: 1,
    minWidth: '45%',
    padding: 12,
    borderRadius: 8,
    backgroundColor: theme.colors.surfacePrimary,
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
  },
  presetIcon: {
    fontSize: 18,
    marginBottom: 6,
  },
  presetName: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.textPrimary,
    textAlign: 'center',
    marginBottom: 3,
  },
  presetDescription: {
    fontSize: 9,
    color: theme.colors.textSecondary,
    textAlign: 'center',
  },
  statusCard: {
    marginHorizontal: 12,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
  },
  statusContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 12,
  },
  progressBar: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    width: '60%',
    borderRadius: 2,
  },
});

export default SimplifiedSettingsScreen;
