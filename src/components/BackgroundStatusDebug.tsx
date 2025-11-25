// 📄 BackgroundStatusDebug.tsx — Debug component for testing background tracking status and service health.

/**
 * BACKGROUND STATUS DEBUG COMPONENT - Tests background tracking status
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import LocationManager from '../services/LocationManager';
import { BackgroundLocationService } from '../services/BackgroundLocationService';
import { useI18n } from '../i18n';

/**
 * Debug component for monitoring background location tracking status.
 * Displays real-time status of LocationManager and BackgroundLocationService.
 */
const BackgroundStatusDebug: React.FC = () => {
  const [locationManagerStatus, setLocationManagerStatus] = useState<any>(null);
  const [backgroundServiceStatus, setBackgroundServiceStatus] = useState<boolean>(false);
  const { t } = useI18n();

  const locationManager = LocationManager.getInstance();
  const backgroundService = BackgroundLocationService.getInstance();

  /**
   * Loads current status from both location services.
   * Updates component state with real-time tracking information.
   */
  const loadStatuses = useCallback(async () => {
    try {
      const lmStatus = locationManager.getStatus();
      setLocationManagerStatus(lmStatus);
      
      const bgStatus = backgroundService.isTrackingActive;
      setBackgroundServiceStatus(bgStatus);
    } catch (err) {
      console.error('Status loading error:', err);
    }
  }, [locationManager, backgroundService]);

  /**
   * Toggles background tracking on/off for testing purposes.
   * Shows success/error alerts based on operation result.
   */
  const testBackgroundTracking = async () => {
    try {
      if (backgroundServiceStatus) {
        await backgroundService.stopLocationTracking();
        Alert.alert(t('common.success'), t('alerts.trackingStopped'));
      } else {
        await backgroundService.startLocationTracking();
        Alert.alert(t('common.success'), t('alerts.backgroundTrackingStarted'));
      }
      loadStatuses();
    } catch (err) {
      Alert.alert(t('common.error'), t('alerts.trackingStopFailed'));
    }
  };

  useEffect(() => {
    loadStatuses();
    
    // Update status every 2 seconds
    const interval = setInterval(loadStatuses, 2000);
    return () => clearInterval(interval);
  }, [loadStatuses]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🔧 {t('debug.backgroundStatusDebug')}</Text>
      
      {/* LocationManager Status Display */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('debug.locationManagerStatus')}</Text>
        <Text style={styles.statusText}>
          Running: {locationManagerStatus?.isRunning ? '✅ Yes' : '❌ No'}
        </Text>
        <Text style={styles.statusText}>
          Watching: {locationManagerStatus?.isWatching ? '✅ Yes' : '❌ No'}
        </Text>
        <Text style={styles.statusText}>
          Background: {locationManagerStatus?.isBackgroundRunning ? '✅ Yes' : '❌ No'}
        </Text>
        <Text style={styles.statusText}>
          Location Count: {locationManagerStatus?.locationCount || 0}
        </Text>
        <Text style={styles.statusText}>
          Last Update: {locationManagerStatus?.lastUpdateTime ? new Date(locationManagerStatus.lastUpdateTime).toLocaleTimeString() : 'None'}
        </Text>
      </View>

      {/* BackgroundService Status Display */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('debug.backgroundServiceStatus')}</Text>
        <Text style={styles.statusText}>
          Running: {backgroundServiceStatus ? '✅ Yes' : '❌ No'}
        </Text>
      </View>

      {/* Test Operations */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Test Operations</Text>
        
        <TouchableOpacity style={styles.testButton} onPress={testBackgroundTracking}>
          <Text style={styles.testButtonText}>
            {backgroundServiceStatus ? t('alerts.trackingStopped') : t('alerts.trackingStarted')}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.testButton} onPress={loadStatuses}>
          <Text style={styles.testButtonText}>{t('debug.refresh')}</Text>
        </TouchableOpacity>
      </View>

      {/* Compatibility Check */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Compatibility Check</Text>
        <Text style={[
          styles.statusText,
          locationManagerStatus?.isBackgroundRunning === backgroundServiceStatus 
            ? styles.successText 
            : styles.errorText
        ]}>
          {locationManagerStatus?.isBackgroundRunning === backgroundServiceStatus 
            ? '✅ Durumlar uyumlu' 
            : '❌ Durumlar uyumsuz!'}
        </Text>
      </View>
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
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 16,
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
  statusText: {
    fontSize: 12,
    color: '#666666',
    marginBottom: 4,
  },
  successText: {
    color: '#4CAF50',
    fontWeight: '600',
  },
  errorText: {
    color: '#F44336',
    fontWeight: '600',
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

export default BackgroundStatusDebug;
