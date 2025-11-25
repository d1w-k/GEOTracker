// 📄 DatabaseDebug.tsx — Debug component for testing database operations and location data management.

import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { DatabaseService } from '../services/DatabaseService';
import { BatteryService } from '../services/BatteryService';
import { LocationRecord } from '../types/LocationTypes';
import { useI18n } from '../i18n';
import ErrorModal from './ui/ErrorModal';
import { EventService } from '../services/EventService';

/**
 * Debug component for testing database operations and location data management.
 * Provides tools to add test data, clear database, and monitor location records.
 */
const DatabaseDebug: React.FC = () => {
  const [recentRecords, setRecentRecords] = useState<LocationRecord[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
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

  const databaseService = DatabaseService.getInstance();
  const eventService = EventService.getInstance();
  const batteryService = BatteryService.getInstance();

  /**
   * Loads recent location records and total count from database.
   * Updates component state with fresh data and handles errors.
   */
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [records, count] = await Promise.all([
        databaseService.getAllLocations(),
        databaseService.getLocationCount()
      ]);
      
      setRecentRecords(records.slice(0, 10)); // Show last 10 records
      setTotalCount(count);
      setLastRefresh(new Date());
      
      console.log('Database Debug: Data loaded', {
        recordCount: records.length,
        totalRecords: count
      });
    } catch (error) {
      console.error('Database Debug: Data loading error:', error);
      setErrorModal({
        visible: true,
        title: t('common.error'),
        message: t('alerts.dataLoadError'),
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  }, [databaseService, t]);

  /**
   * Adds a test location record with random coordinates around Istanbul.
   * Used for testing database operations and location tracking functionality.
   */
  const addTestLocation = async () => {
    try {
      // Get battery info
      const batteryInfo = await batteryService.getBatteryInfo();
      
      const testLocation: LocationRecord = {
        id: Date.now().toString(),
        latitude: 41.0082 + (Math.random() - 0.5) * 0.01, // Around Istanbul coordinates
        longitude: 28.9784 + (Math.random() - 0.5) * 0.01,
        accuracy: 10 + Math.random() * 20,
        altitude: 100 + Math.random() * 50,
        speed: Math.random() * 10,
        timestamp: Date.now(),
        batteryLevel: batteryInfo.batteryLevel,
        isCharging: batteryInfo.isCharging,
        synced: false,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const recordId = await databaseService.saveLocation(testLocation);
      console.log('Test location added:', recordId);
      
      setErrorModal({
        visible: true,
        title: t('common.success'),
        message: `${t('alerts.testLocationAdded')} (ID: ${recordId})`,
        type: 'success'
      });
      await loadData(); // Refresh data after adding test location
    } catch (error) {
      console.error('Test location add error:', error);
      setErrorModal({
        visible: true,
        title: t('common.error'),
        message: t('alerts.testLocationAdded'),
        type: 'error'
      });
    }
  };

  /**
   * Shows confirmation modal before clearing all location records.
   * Prevents accidental data loss by requiring user confirmation.
   */
  const clearDatabase = async () => {
    setErrorModal({
      visible: true,
      title: t('debug.clearDatabase'),
      message: t('debug.clearDatabaseConfirm'),
      type: 'warning'
    });
  };

  /**
   * Executes database clearing operation after user confirmation.
   * Removes all location records and refreshes the data display.
   */
  const confirmClearDatabase = async () => {
    try {
      await databaseService.clearAllLocations();
      setErrorModal({
        visible: true,
        title: t('common.success'),
        message: t('alerts.databaseCleared'),
        type: 'success'
      });
      await loadData();
    } catch (error) {
      console.error('Database clear error:', error);
      setErrorModal({
        visible: true,
        title: t('common.error'),
        message: t('alerts.databaseClearFailed'),
        type: 'error'
      });
    }
  };

  /**
   * Tests Virtual Event location update functionality.
   * Sends a test location update to verify event service integration.
   */
  const testVirtualEvent = async () => {
    try {
      setErrorModal({
        visible: true,
        title: 'Starting Test',
        message: 'Testing Virtual Event location update...',
        type: 'info'
      });

      const success = await eventService.testVirtualLocationUpdate();
      
      setErrorModal({
        visible: true,
        title: success ? 'Test Successful' : 'Test Failed',
        message: success ? 'Virtual Event location update sent successfully!' : 'Virtual Event location update could not be sent.',
        type: success ? 'success' : 'error'
      });
    } catch (error) {
      console.error('Virtual Event test error:', error);
      setErrorModal({
        visible: true,
        title: 'Test Error',
        message: 'Error occurred during Virtual Event test.',
        type: 'error'
      });
    }
  };

  // Initial data load on component mount
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Periodic data refresh every 5 seconds
  useEffect(() => {
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, [loadData]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🗄️ {t('debug.databaseDebug')}</Text>
      
      {/* Statistics */}
      <View style={styles.statsContainer}>
        <Text style={styles.statsText}>
          📊 {t('debug.totalRecords')}: {totalCount}
        </Text>
        <Text style={styles.statsText}>
          🔄 {t('debug.lastRefresh')}: {lastRefresh.toLocaleTimeString()}
        </Text>
        <Text style={styles.statsText}>
          📱 {t('debug.last10Records')}: {recentRecords.length}
        </Text>
      </View>

      {/* Control Buttons */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.button, styles.refreshButton]}
          onPress={loadData}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            {loading ? `⏳ ${t('debug.loading')}` : `🔄 ${t('debug.refresh')}`}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.testButton]}
          onPress={addTestLocation}
        >
          <Text style={styles.buttonText}>➕ Add Test Location</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.clearButton]}
          onPress={clearDatabase}
        >
          <Text style={styles.buttonText}>🗑️ Clear</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.testButton]}
          onPress={testVirtualEvent}
        >
          <Text style={styles.buttonText}>🧪 Virtual Event Test</Text>
        </TouchableOpacity>
      </View>

      {/* Last Records */}
      <ScrollView style={styles.recordsContainer}>
        <Text style={styles.recordsTitle}>📋 {t('debug.lastRecords')}</Text>
        {recentRecords.length === 0 ? (
          <Text style={styles.noRecordsText}>{t('debug.noRecordsYet')}</Text>
        ) : (
          recentRecords.map((record, index) => (
            <View key={record.id || index} style={styles.recordItem}>
              <Text style={styles.recordId}>ID: {record.id}</Text>
              <Text style={styles.recordLocation}>
                📍 {record.latitude.toFixed(6)}, {record.longitude.toFixed(6)}
              </Text>
              <Text style={styles.recordAccuracy}>
                🎯 Accuracy: {record.accuracy?.toFixed(1)}m
              </Text>
              <Text style={styles.recordTime}>
                ⏰ {new Date(record.timestamp).toLocaleString('tr-TR')}
              </Text>
              <Text style={styles.recordSession}>
                🔗 ID: {record.id}
              </Text>
            </View>
          ))
        )}
      </ScrollView>

      {/* Error Modal */}
      <ErrorModal
        visible={errorModal.visible}
        title={errorModal.title}
        message={errorModal.message}
        type={errorModal.type}
        onClose={() => setErrorModal(prev => ({ ...prev, visible: false }))}
        showRetry={errorModal.type === 'warning'}
        onRetry={errorModal.type === 'warning' ? confirmClearDatabase : undefined}
        retryText={t('debug.delete')}
        closeText={t('debug.cancel')}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#F8F9FA',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#212529',
    marginBottom: 16,
    textAlign: 'center',
  },
  statsContainer: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  statsText: {
    fontSize: 14,
    color: '#495057',
    marginBottom: 4,
    fontWeight: '500',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
    gap: 8,
  },
  button: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  refreshButton: {
    backgroundColor: '#007BFF',
  },
  testButton: {
    backgroundColor: '#28A745',
  },
  clearButton: {
    backgroundColor: '#DC3545',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  recordsContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  recordsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#212529',
    marginBottom: 12,
  },
  noRecordsText: {
    fontSize: 14,
    color: '#6C757D',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  recordItem: {
    backgroundColor: '#F8F9FA',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#007BFF',
  },
  recordId: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#007BFF',
    marginBottom: 4,
  },
  recordLocation: {
    fontSize: 14,
    color: '#212529',
    marginBottom: 2,
  },
  recordAccuracy: {
    fontSize: 12,
    color: '#6C757D',
    marginBottom: 2,
  },
  recordTime: {
    fontSize: 12,
    color: '#6C757D',
    marginBottom: 2,
  },
  recordSession: {
    fontSize: 10,
    color: '#ADB5BD',
  },
});

export default DatabaseDebug;
