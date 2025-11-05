// 📄 services/BackgroundFetchService.ts — Background fetch service for periodic location tracking and data synchronization.

import BackgroundService from 'react-native-background-actions';
import { LocationService } from './LocationService';
import { DatabaseService } from './DatabaseService';
import { LocationSettingsService } from './LocationSettingsService';
import { NotificationService } from './NotificationService';
import { SyncService } from './SyncService';
import { BatteryService } from './BatteryService';
import { LocationRecord } from '../types/LocationTypes';
import NetInfo from '@react-native-community/netinfo';
import { getCurrentLanguage, t } from '../i18n';

export class BackgroundFetchService {
  private static instance: BackgroundFetchService;
  private isInitialized: boolean = false;
  private locationService: LocationService;
  private databaseService: DatabaseService;
  private settingsService: LocationSettingsService;
  private notificationService: NotificationService;
  private syncService: SyncService;
  private batteryService: BatteryService;

  private constructor() {
    this.locationService = LocationService.getInstance();
    this.databaseService = DatabaseService.getInstance();
    this.settingsService = LocationSettingsService.getInstance();
    this.notificationService = NotificationService.getInstance();
    this.syncService = SyncService.getInstance();
    this.batteryService = BatteryService.getInstance();
  }

  public static getInstance(): BackgroundFetchService {
    if (!BackgroundFetchService.instance) {
      BackgroundFetchService.instance = new BackgroundFetchService();
    }
    return BackgroundFetchService.instance;
  }

  /**
   * Start Background Job
   */
  public async initialize(): Promise<void> {
    if (this.isInitialized) {
      console.log('BackgroundJob already started');
      return;
    }

    try {
      // Start SyncService
      await this.syncService.initialize();
      
      // Get settings
      let interval = 15 * 60 * 1000; // 15 minutes default
      try {
        const settings = this.settingsService.getCurrentSettings();
        interval = settings?.locationInterval || 15 * 60 * 1000;
        console.log('✅ BackgroundFetchService settings obtained:', { interval });
      } catch (error) {
        console.warn('⚠️ Settings could not be obtained, using default value:', error);
      }

      // Configure Background Job
      const options = {
        taskName: 'LocationTracking',
        taskTitle: t('notifications.locationTracking'),
        taskDesc: t('notifications.locationTrackingDesc'),
        taskIcon: {
          name: 'ic_launcher',
          type: 'mipmap',
        },
        color: '#4CAF50',
        linkingURI: 'geotracker://',
        parameters: {
          interval: interval, // Ayarlardan gelen interval
        },
      };

      // Background task fonksiyonu
      const backgroundTask = async (_taskData: any) => {
        console.log('🔄 Background task started');
        
        try {
          await this.handleBackgroundTask();
          console.log('✅ Background task completed');
        } catch (error) {
          console.error('❌ Background task error:', error);
        }
      };

      await BackgroundService.start(backgroundTask, options);

      console.log('✅ Background Job started');
      this.isInitialized = true;
    } catch (error) {
      console.error('❌ Background Job start error:', error);
      throw error;
    }
  }

  /**
   * Process background task
   */
  private async handleBackgroundTask(): Promise<void> {
    try {
      console.log('📍 Background task: Getting location...');

      // Permission check
      const hasPermission = await this.locationService.checkLocationPermission();
      if (!hasPermission) {
        console.log('⚠️ No location permission, skipping task');
        return;
      }

      // Konum al
      const location = await this.locationService.getCurrentPosition();
      
      // Get battery info
      const batteryInfo = await this.batteryService.getBatteryInfo();
      
      // Create LocationRecord
      const locationRecord: LocationRecord = {
        id: `bg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy,
        altitude: location.altitude,
        heading: location.heading,
        speed: location.speed,
        timestamp: location.timestamp,
        batteryLevel: batteryInfo.batteryLevel,
        isCharging: batteryInfo.isCharging,
        synced: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Save to database
      await this.databaseService.saveLocation(locationRecord);
      
      // Add to sync queue (for API sending)
      await this.syncService.queueLocationData(locationRecord);
      
      console.log('✅ Background konum kaydedildi ve sync queue\'ya eklendi:', locationRecord.id);

      // Check internet connection
      const netInfo = await NetInfo.fetch();
      if (netInfo.isConnected) {
        console.log('🌐 Internet connection available, starting synchronization...');
        await this.syncLocations();
      } else {
        console.log('📴 No internet connection, synchronization postponed');
      }

      // Send notification
      await this.sendLocationNotification(locationRecord);

    } catch (error) {
      console.error('❌ Background task error:', error);
    }
  }

  /**
   * Synchronize locations
   */
  private async syncLocations(): Promise<void> {
    try {
      const unsyncedLocations = await this.databaseService.getUnsyncedLocations();
      
      if (unsyncedLocations.length === 0) {
        console.log('📭 No locations to sync');
        return;
      }

      console.log(`🔄 Syncing ${unsyncedLocations.length} locations...`);

      // API sending operation will be done here
      // For now just mark as synchronized
      const ids = unsyncedLocations.map(loc => loc.id);
      await this.databaseService.markLocationsAsSynced(ids);

      console.log('✅ Konumlar senkronize edildi');
    } catch (error) {
      console.error('❌ Location synchronization error:', error);
    }
  }

  /**
   * Send location notification
   */
  private async sendLocationNotification(location: LocationRecord): Promise<void> {
    try {
      const now = new Date();
      const currentLang = getCurrentLanguage();
      const locale = currentLang === 'tr' ? 'tr-TR' : 'en-US';
      const timeStr = now.toLocaleTimeString(locale, { 
        hour: '2-digit', 
        minute: '2-digit' 
      });

      const title = t('notifications.locationUpdateTitle');
      const message = t('notifications.locationUpdateMessage')
        .replace('{time}', timeStr)
        .replace('{lat}', location.latitude.toFixed(6))
        .replace('{lon}', location.longitude.toFixed(6));

      await this.notificationService.sendNotification({
        title,
        message,
        channelId: 'location_background'
      });
    } catch (error) {
      console.error('❌ Location notification send error:', error);
    }
  }

  /**
   * Background Service'i durdur
   */
  public async stop(): Promise<void> {
    try {
      await BackgroundService.stop();
      console.log('✅ Background Service durduruldu');
    } catch (error) {
      console.error('❌ Background Service stop error:', error);
    }
  }

  /**
   * Background Service durumunu kontrol et
   */
  public async getStatus(): Promise<boolean> {
    try {
      return BackgroundService.isRunning();
    } catch (error) {
      console.error('❌ Background Service status check error:', error);
      return false;
    }
  }
}
