// 📄 SettingsDebug.tsx — Debug component for testing location settings and configuration management.

/**
 * SETTINGS DEBUG COMPONENT - Tests if settings are applied correctly
 */
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { LocationSettingsService } from '../services/LocationSettingsService';
import LocationManager from '../services/LocationManager';
import { useI18n } from '../i18n';
import ErrorModal from './ui/ErrorModal';

const SettingsDebug: React.FC = () => {
  const [currentSettings, setCurrentSettings] = useState<any>(null);
  const [locationStatus, setLocationStatus] = useState<any>(null);
  const [errorModal, setErrorModal] = useState<{
    visible: boolean;
    title: string;
    message: string;
    type?: 'error' | 'warning' | 'info' | 'success';
  }>({
    visible: false,
    title: '',
    message: '',
    type: 'error'
  });
  const { t } = useI18n();

  const settingsService = LocationSettingsService.getInstance();
  const locationManager = LocationManager.getInstance();

  // Load settings
  const loadSettings = async () => {
    try {
      const settings = settingsService.getCurrentSettings();
      setCurrentSettings(settings);
      
      const status = locationManager.getStatus();
      setLocationStatus(status);
    } catch (error) {
      console.error('Debug: Settings could not be loaded:', error);
    }
  };

  // Test setting change
  const testSettingChange = async () => {
    try {
      // Change location interval to 30 seconds for testing
      await settingsService.updateSetting('locationInterval', 30000);
      setErrorModal({
        visible: true,
        title: t('alerts.testSettingApplied'),
        message: t('alerts.locationIntervalChanged'),
        type: 'success'
      });
      loadSettings();
    } catch (error) {
      setErrorModal({
        visible: true,
        title: t('common.error'),
        message: t('alerts.settingChangeFailed'),
        type: 'error'
      });
    }
  };

  // Test location tracking
  const testLocationTracking = async () => {
    try {
      if (locationStatus?.isRunning) {
        await locationManager.stopLocationTracking();
        Alert.alert(t('common.success'), t('alerts.trackingStopped'));
      } else {
        await locationManager.startLocationTracking();
        Alert.alert(t('common.success'), t('alerts.trackingStarted'));
      }
      loadSettings();
    } catch (error) {
      Alert.alert(t('common.error'), t('alerts.trackingStopFailed'));
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  if (!currentSettings) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>{t('debug.loading')}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🔧 {t('debug.settingsDebug')}</Text>
      
      {/* Current Settings */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('debug.currentSettings')}</Text>
        <Text style={styles.settingText}>
          {t('debug.locationInterval')}: {currentSettings.locationInterval}ms ({Math.floor(currentSettings.locationInterval / 1000)}s)
        </Text>
        <Text style={styles.settingText}>
          {t('debug.locationAccuracy')}: {currentSettings.locationAccuracy}
        </Text>
        <Text style={styles.settingText}>
          {t('debug.distanceFilter')}: {currentSettings.distanceFilter}m
        </Text>
        <Text style={styles.settingText}>
          {t('debug.backgroundTracking')}: {currentSettings.backgroundLocationEnabled ? t('debug.active') : t('debug.inactive')}
        </Text>
        <Text style={styles.settingText}>
          {t('debug.highAccuracy')}: {currentSettings.enableHighAccuracy ? t('debug.active') : t('debug.inactive')}
        </Text>
      </View>

      {/* Location Status */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('debug.locationStatus')}</Text>
        <Text style={styles.settingText}>
          Running: {locationStatus?.isRunning ? t('common.yes') : t('common.no')}
        </Text>
        <Text style={styles.settingText}>
          Dinleniyor: {locationStatus?.isWatching ? t('common.yes') : t('common.no')}
        </Text>
        <Text style={styles.settingText}>
          {t('debug.locationCount')}: {locationStatus?.locationCount || 0}
        </Text>
        <Text style={styles.settingText}>
          {t('debug.lastUpdate')}: {locationStatus?.lastUpdateTime ? new Date(locationStatus.lastUpdateTime).toLocaleTimeString() : t('debug.none')}
        </Text>
      </View>

      {/* Test Buttons */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('debug.testOperations')}</Text>
        
        <TouchableOpacity style={styles.testButton} onPress={testSettingChange}>
          <Text style={styles.testButtonText}>{t('debug.changeSetting')}</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.testButton} onPress={testLocationTracking}>
          <Text style={styles.testButtonText}>
            {locationStatus?.isRunning ? t('home.stopTracking') : t('home.startTracking')}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.testButton} onPress={loadSettings}>
          <Text style={styles.testButtonText}>{t('debug.refreshSettings')}</Text>
        </TouchableOpacity>
      </View>

      {/* Error Modal */}
      <ErrorModal
        visible={errorModal.visible}
        title={errorModal.title}
        message={errorModal.message}
        type={errorModal.type}
        onClose={() => setErrorModal(prev => ({ ...prev, visible: false }))}
        closeText="OK"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 16,
    textAlign: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: '#666666',
    textAlign: 'center',
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2196F3',
    marginBottom: 8,
  },
  settingText: {
    fontSize: 12,
    color: '#666666',
    marginBottom: 4,
  },
  testButton: {
    backgroundColor: '#2196F3',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    marginBottom: 8,
    alignItems: 'center',
  },
  testButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
});

export default SettingsDebug;
