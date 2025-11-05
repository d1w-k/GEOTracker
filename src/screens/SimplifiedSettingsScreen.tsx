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
import { useBattery } from '../hooks/useBattery';
import { useLocationSettings } from '../hooks/useLocationSettings';
import { LocationSettings } from '../services/LocationSettingsService';
import { useI18n } from '../i18n/index';

// Modern UI Components
import Card from '../components/ui/Card';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import Icon from '../components/ui/Icon';
import { Title, Subtitle, Body, Caption, Label } from '../components/ui/Text';

// Theme
import { useThemeContext } from '../contexts/ThemeContext';

const SimplifiedSettingsScreen: React.FC = () => {
  const [isApplying, setIsApplying] = useState(false);
  const { t } = useI18n();
  
  // Theme and responsive hooks
  const { theme } = useThemeContext();
  
  // Create dynamic styles with theme
  const styles = createStyles(theme);
  
  const {
    batteryInfo,
    currentPowerMode,
    powerModes,
    loading: batteryLoading,
    setPowerMode,
  } = useBattery();

  const {
    settings,
    presets,
    loading: settingsLoading,
    updateSetting,
    applyPreset,
  } = useLocationSettings();


  // Update setting
  const handleSettingUpdate = async <K extends keyof LocationSettings>(
    key: K,
    value: LocationSettings[K]
  ) => {
    setIsApplying(true);
    try {
      await updateSetting(key, value);
    } catch {
      Alert.alert('❌ ' + t('common.error'), t('errors.settingsUpdateFailed'));
    } finally {
      setIsApplying(false);
    }
  };

  // Apply preset
  const handlePresetApply = async (presetId: string) => {
    setIsApplying(true);
    try {
      await applyPreset(presetId);
      Alert.alert('✅ ' + t('common.success'), t('settings.presetApplied'));
    } catch {
      Alert.alert('❌ ' + t('common.error'), t('errors.presetApplyFailed'));
    } finally {
      setIsApplying(false);
    }
  };

  // Change power mode
  const handlePowerModeChange = async (modeId: string) => {
    setIsApplying(true);
    try {
      await setPowerMode(modeId);
      console.log('✅ ' + t('debug.powerModeChanged') + ':', modeId);
    } catch {
      Alert.alert('❌ ' + t('common.error'), t('errors.powerModeChangeFailed'));
    } finally {
      setIsApplying(false);
    }
  };

  // Zaman formatla
  const formatTime = (ms: number): string => {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${Math.floor(ms / 1000)}s`;
    if (ms < 3600000) return `${Math.floor(ms / 60000)}m`;
    return `${Math.floor(ms / 3600000)}h`;
  };

  // Hassasiyet formatla
  const formatAccuracy = (accuracy: string): string => {
    switch (accuracy) {
      case 'high': return t('settings.accuracy.high');
      case 'medium': return t('settings.accuracy.medium');
      case 'low': return t('settings.accuracy.low');
      default: return accuracy;
    }
  };

  // Loading indicator
  if (settingsLoading || batteryLoading) {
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
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        
        {/* Enhanced Header with Status */}
        <Card variant="elevated" style={styles.headerCard}>
          <View style={styles.headerContent}>
            <View style={styles.titleSection}>
              <View style={[styles.headerIconContainer, { backgroundColor: theme.colors.brand + '20' }]}>
                <Icon name="settings" size="lg" color={theme.colors.brand} />
              </View>
              <View style={styles.titleTextContainer}>
                <Title size="xl" color="primary" style={styles.title}>
                  {t('settings.title')}
                </Title>
                <Subtitle color="secondary" style={styles.subtitle}>
                  {t('settings.subtitle')}
                </Subtitle>
              </View>
            </View>
            
            {/* Quick Status Indicator */}
            <View style={styles.statusIndicator}>
              <View style={[styles.statusDot, { backgroundColor: theme.colors.success }]} />
              <Caption color="secondary" style={styles.statusText}>
                {settings ? t('settings.status.active') : t('settings.status.loading')}
              </Caption>
            </View>
          </View>
        </Card>


        {/* Basic Settings */}
        <Card variant="elevated" style={styles.section}>
          <View style={styles.sectionHeader}>
            <Icon name="location" size="md" color={theme.colors.brand} />
            <Title size="lg" color="primary" style={styles.sectionTitle}>
              {t('settings.basicSettings')}
            </Title>
          </View>
          
          {/* Location Interval - Enhanced */}
          <TouchableOpacity 
            style={[styles.settingItem, { backgroundColor: theme.colors.backgroundSecondary }]}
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
                { label: t('settings.timeFormats.1m'), value: 60000, icon: 'zap' },
                { label: t('settings.timeFormats.3m'), value: 180000, icon: 'clock' },
                { label: t('settings.timeFormats.7m'), value: 420000, icon: 'timer' },
                { label: t('settings.timeFormats.15m'), value: 900000, icon: 'hourglass' },
              ].map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.quickOptionButton,
                    { 
                      backgroundColor: settings?.locationInterval === option.value 
                        ? theme.colors.brand 
                        : theme.colors.surfacePrimary,
                      borderColor: settings?.locationInterval === option.value 
                        ? theme.colors.brand 
                        : theme.colors.borderLight
                    }
                  ]}
                  onPress={() => handleSettingUpdate('locationInterval', option.value)}
                  disabled={isApplying}
                >
                  <Icon 
                    name={option.icon} 
                    size="xs" 
                    color={settings?.locationInterval === option.value 
                      ? theme.colors.surfacePrimary 
                      : theme.colors.textSecondary
                    } 
                  />
                  <Caption style={[
                    styles.quickOptionText,
                    { 
                      color: settings?.locationInterval === option.value 
                        ? theme.colors.surfacePrimary 
                        : theme.colors.textSecondary
                    }
                  ]}>
                    {option.label}
                  </Caption>
                </TouchableOpacity>
              ))}
            </View>
          </TouchableOpacity>

          {/* Location Accuracy - Enhanced */}
          <TouchableOpacity 
            style={[styles.settingItem, { backgroundColor: theme.colors.backgroundSecondary }]}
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
                { label: t('settings.accuracy.medium'), value: 'medium', icon: 'circle', color: theme.colors.warning },
                { label: t('settings.accuracy.low'), value: 'low', icon: 'radio-button-unchecked', color: theme.colors.error },
              ].map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.quickOptionButton,
                    { 
                      backgroundColor: settings?.locationAccuracy === option.value 
                        ? option.color 
                        : theme.colors.surfacePrimary,
                      borderColor: settings?.locationAccuracy === option.value 
                        ? option.color 
                        : theme.colors.borderLight
                    }
                  ]}
                  onPress={() => handleSettingUpdate('locationAccuracy', option.value as 'high' | 'medium' | 'low')}
                  disabled={isApplying}
                >
                  <Icon 
                    name={option.icon} 
                    size="xs" 
                    color={settings?.locationAccuracy === option.value 
                      ? theme.colors.surfacePrimary 
                      : option.color
                    } 
                  />
                  <Caption style={[
                    styles.quickOptionText,
                    { 
                      color: settings?.locationAccuracy === option.value 
                        ? theme.colors.surfacePrimary 
                        : theme.colors.textSecondary
                    }
                  ]}>
                    {option.label}
                  </Caption>
                </TouchableOpacity>
              ))}
            </View>
          </TouchableOpacity>

          {/* Accuracy Threshold - Minimal */}
          <View style={[styles.settingItem, { backgroundColor: theme.colors.backgroundSecondary }]}>
            <View style={styles.settingHeader}>
              <View style={styles.settingTitleContainer}>
                <Icon name="ruler" size="sm" color={theme.colors.textSecondary} />
                <Label color="primary" style={styles.settingTitle}>
                  {t('settings.maxAccuracyThreshold')}
                </Label>
              </View>
              <Body color="brand" style={styles.settingValue}>
                {settings ? `${settings.maxAccuracyThreshold}m` : t('common.loading')}
              </Body>
            </View>
            <View style={styles.quickOptions}>
              {[
                { label: t('settings.distanceFormats.10m'), value: 10 },
                { label: t('settings.distanceFormats.25m'), value: 25 },
                { label: t('settings.distanceFormats.50m'), value: 50 },
                { label: t('settings.distanceFormats.100m'), value: 100 },
                { label: t('settings.distanceFormats.200m'), value: 200 },
              ].map((option) => {
                const isSelected = settings?.maxAccuracyThreshold === option.value;
                return (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.quickOption,
                    isSelected && styles.selectedQuickOption
                  ]}
                  onPress={() => handleSettingUpdate('maxAccuracyThreshold', option.value)}
                  disabled={isApplying}
                >
                  <Caption style={[
                    styles.quickOptionText,
                    isSelected && styles.selectedQuickOptionText
                  ]}>
                    {option.label}
                  </Caption>
                </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Arka Plan Takibi */}
          <View style={styles.settingCard}>
            <View style={styles.settingHeader}>
              <Label color="primary" style={styles.settingTitle}>
              {t('settings.backgroundTracking')}
            </Label>
              <Switch
                value={settings?.backgroundLocationEnabled || false}
                onValueChange={(value) => handleSettingUpdate('backgroundLocationEnabled', value)}
                disabled={isApplying}
                trackColor={{ false: theme.colors.borderLight, true: theme.colors.success }}
                thumbColor={theme.colors.surfacePrimary}
              />
            </View>
            <Caption color="secondary" style={styles.settingDescription}>
              {t('settings.backgroundTrackingDescription')}
            </Caption>
          </View>
        </Card>

        {/* Battery Settings */}
        <View style={styles.section}>
          <Title size="lg" color="primary" style={styles.sectionTitle}>
            🔋 {t('settings.batterySettings')}
          </Title>
          
          {/* Pil Durumu */}
          {batteryInfo && (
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
          <View style={styles.settingCard}>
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
        </View>

        {/* Quick Settings */}
        <View style={styles.section}>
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
        </View>

        {/* Notifications */}
        <View style={styles.section}>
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
        </View>
 
       

      </ScrollView>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 8,
    fontSize: 13,
    // color tema ile uygulanacak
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
    // backgroundColor tema ile uygulanacak
    borderRadius: 12,
    borderWidth: 1,
    // borderColor tema ile uygulanacak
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
    // color tema ile uygulanacak
    marginBottom: 10,
    paddingHorizontal: 16,
  },
  settingCard: {
    backgroundColor: theme.colors.surfacePrimary,
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 12,
    borderRadius: 8,
    shadowColor: theme.colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
    borderWidth: 1,
    borderColor: theme.colors.borderLight,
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
    justifyContent: 'space-between',
  },
  quickOptionButton: {
    flex: 1,
    minWidth: 70,
    maxWidth: 90,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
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
    fontSize: 12,
    fontWeight: '500',
    color: theme.colors.textPrimary,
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
    paddingHorizontal: 16,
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
