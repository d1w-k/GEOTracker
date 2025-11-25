// 📄 BackgroundLocationService.ts — Service for background location tracking with periodic updates and data synchronization.

import { LocationService } from './LocationService';
import { DatabaseService } from './DatabaseService';
import { LocationSettingsService } from './LocationSettingsService';
import { NotificationService } from './NotificationService';
import { SyncService } from './SyncService';
import { BatteryService } from './BatteryService';
import { LocationRecord, LocationData } from '../types/LocationTypes';
import { NativeModules, Platform, DeviceEventEmitter, NativeEventEmitter } from 'react-native';
import { getCurrentLanguage, t } from '../i18n';

/**
 * Service for background location tracking with periodic updates and data synchronization.
 * Handles foreground tracking, background fetch, and notification management.
 */
export class BackgroundLocationService {
  private static instance: BackgroundLocationService;
  
  // State
  private isRunning: boolean = false;
  private isWatching: boolean = false;
  private locationCount: number = 0;
  private startTime: number = 0;
  
  // Periodic location tracking
  private locationTimer: ReturnType<typeof setInterval> | null = null;
  private isPeriodicTracking: boolean = false;
  
  // Event listeners
  private statusListeners: (() => void)[] = [];
  private locationListeners: ((location: LocationData) => void)[] = [];
  private notificationListener: any = null;
  private locationListener: any = null;
  
  // Services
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
    
    // SettingsService check
    console.log('🔍 Constructor - settingsService:', !!this.settingsService);
    console.log('🔍 Constructor - getCurrentSettings:', typeof this.settingsService?.getCurrentSettings);
    
    if (!this.settingsService) {
      console.error('❌ SettingsService could not be initialized!');
      throw new Error('SettingsService initialization failed');
    }
    
    // Listen for settings changes
    this.setupSettingsListener();
  }

  public static getInstance(): BackgroundLocationService {
    if (!BackgroundLocationService.instance) {
      BackgroundLocationService.instance = new BackgroundLocationService();
    }
    return BackgroundLocationService.instance;
  }

  /**
   * Initialize service
   */
  public async initialize(): Promise<void> {
    try {
      // Initialize database
      await this.databaseService.initialize();
      
      // Initialize NotificationService
      await this.notificationService.initialize();
      
      // Initialize SyncService
      await this.syncService.initialize();
      
      // Set up event listeners immediately (critical for iOS!)
      this.setupNativeLocationListener();
      console.log('🎧 Event listeners set up during initialization');
      
      // Temporarily disable Background Fetch
      // await this.backgroundFetchService.initialize();
      
      console.log('✅ BackgroundLocationService started');
    } catch (error) {
      console.error('❌ BackgroundLocationService initialization error:', error);
      throw error;
    }
  }

  /**
   * Start location tracking
   */
  public async startLocationTracking(): Promise<void> {
    if (this.isRunning) {
      console.log('⚠️ Location tracking is already running');
      return;
    }

    try {
      console.log('🚀 Starting location tracking...');
      console.log('📱 Platform:', Platform.OS);
      console.log('🤖 NativeModules.LocationServiceModule:', !!NativeModules.LocationServiceModule);

      // Event listeners are already set up in initialize
      console.log('🎧 Event listeners already set up');

      // Permission check is done at app startup, no need to check again here
      console.log('✅ Permissions checked at app startup, starting tracking...');

      // Reset state
      this.locationCount = 0;
      this.startTime = Date.now();

      // MAIN LOGIC: First get initial location, then start periodic tracking
      console.log('🚀 Main logic: Getting initial location...');
      
      // Get initial location
      try {
        console.log('📍 Getting initial location...');
        const initialLocation = await this.locationService.getCurrentPosition();
        console.log('✅ Initial location obtained:', initialLocation);
        
        // Process initial location (save to database)
        await this.handleLocationUpdate(initialLocation);
        console.log('✅ Initial location saved to database');
      } catch (error) {
        console.error('❌ Initial location error:', error);
        // Start periodic tracking even if initial location fails
        console.log('⚠️ Initial location failed, starting only periodic tracking');
      }
      
      // Start periodic location tracking (main logic)
      console.log('🚀 Starting periodic location tracking...');
      await this.startPeriodicLocationTracking();
      
      // Start native services for extra features (optional)
      if (Platform.OS === 'android' && NativeModules.LocationServiceModule) {
        console.log('🤖 Starting Native Android service for extra features...');
        try {
          await this.startNativeService();
        } catch (error) {
          console.warn('⚠️ Native Android service could not be started, only periodic tracking continues:', error);
        }
      } else if (Platform.OS === 'ios' && NativeModules.LocationServiceModule) {
        console.log('🍎 Starting Native iOS service for extra features...');
        try {
          await this.startNativeService();
        } catch (error) {
          console.warn('⚠️ Native iOS service could not be started, only periodic tracking continues:', error);
        }
      }
      
      // Start background service
      await this.startBackgroundService();
      
      // Send notification
      await this.sendNotification(
        '🚛 ' + t('notifications.trackingStartedTitle'), 
        t('notifications.trackingStartedMessage')
      );
      
      this.isRunning = true;
      this.startTime = Date.now();
      console.log('✅ Location tracking started');
      
      // Notify status change
      this.notifyStatusChange();
    } catch (error) {
      console.error('❌ Location tracking start error:', error);
      throw error;
    }
  }

  /**
   * Stop location tracking
   */
  public async stopLocationTracking(): Promise<void> {
    if (!this.isRunning) {
      console.log('⚠️ Location tracking is already stopped');
      return;
    }

    try {
      console.log('🛑 Stopping location tracking...');

      // MAIN LOGIC: Always stop periodic location tracking
      console.log('🛑 Main logic: Stopping periodic location tracking...');
      
      // Stop periodic location tracking (main logic)
      this.stopPeriodicLocationTracking();
      
      // Stop native services (optional)
      if (Platform.OS === 'android' && NativeModules.LocationServiceModule) {
        console.log('🤖 Stopping Native Android service...');
        try {
          await this.stopNativeService();
        } catch (error) {
          console.warn('⚠️ Native Android service could not be stopped:', error);
        }
      } else if (Platform.OS === 'ios' && NativeModules.LocationServiceModule) {
        console.log('🍎 Stopping Native iOS service...');
        try {
          await this.stopNativeService();
        } catch (error) {
          console.warn('⚠️ Native iOS service could not be stopped:', error);
        }
      }
      
      // Stop background service
      await this.stopBackgroundService();
      
      // Clear notification
      await this.clearNotification();
      
      this.isRunning = false;
      this.locationCount = 0;
      this.startTime = 0;
      console.log('✅ Location tracking stopped');
      
      // Notify status change
      this.notifyStatusChange();
    } catch (error) {
      console.error('❌ Location tracking stop error:', error);
      throw error;
    }
  }

  /**
   * Start foreground location tracking
   */
  private async startForegroundTracking(): Promise<void> {
    try {
      await this.locationService.startWatchingPosition(
        (location) => this.handleLocationUpdate(location),
        (error) => this.handleLocationError(error)
      );
      this.isWatching = true;
      console.log('✅ Foreground location tracking started');
    } catch (error) {
      console.error('❌ Foreground location tracking start error:', error);
      throw error;
    }
  }

  /**
   * Start background service (for iOS)
   */
  private async startBackgroundService(): Promise<void> {
    try {
      console.log('🚀 Starting background service...');
      
      // Background fetch can be used for iOS
      // For now just log
      console.log('📱 iOS background service - for now only foreground tracking');
      
      console.log('✅ Background service started');
    } catch (error) {
      console.error('❌ Background service start error:', error);
      // Background service error should not stop foreground
      console.log('⚠️ Background service could not be started, only foreground continues');
    }
  }

  /**
   * Stop foreground location tracking
   */
  private stopForegroundTracking(): void {
    this.locationService.stopWatchingPosition();
    this.isWatching = false;
    console.log('✅ Foreground location tracking stopped');
  }

  /**
   * Start native service (Android and iOS)
   */
  private async startNativeService(): Promise<void> {
    try {
      const platform = Platform.OS === 'ios' ? '🍎 Native iOS' : '🤖 Native Android';
      console.log(`${platform} service starting...`);
      
      // Native module check
      if (!NativeModules.LocationServiceModule) {
        throw new Error('LocationServiceModule not found');
      }
      
      console.log('🔍 NativeModules.LocationServiceModule methods:', Object.keys(NativeModules.LocationServiceModule));
      
      // First update settings
      await this.updateNativeServiceSettings();
      
      console.log('📞 Calling NativeModules.LocationServiceModule.startLocationService()...');
      const result = await NativeModules.LocationServiceModule.startLocationService();
      console.log(`✅ ${platform} service started:`, result);
    } catch (error) {
      console.error('❌ Native service start error:', error);
      console.error('❌ Error details:', error);
      throw error;
    }
  }

  /**
   * Listen to setting changes
   */
  private setupSettingsListener(): void {
    console.log('🎧 Setting up settings change listener...');
    
    this.settingsService.addSettingsListener(async (settings) => {
      console.log('⚙️ Settings change detected:', { 
        locationInterval: settings.locationInterval,
        isRunning: this.isRunning 
      });
      
      // If tracking is active, restart all services
      if (this.isRunning) {
        try {
          console.log('🔄 Restarting all services with new settings...');
          await this.restartAllServices();
          console.log('✅ All services restarted with new settings');
        } catch (error) {
          console.error('❌ Service restart error:', error);
        }
      }
    });
    
    console.log('✅ Settings change listener set up');
  }

  /**
   * Restart all services (native + JavaScript timers)
   */
  private async restartAllServices(): Promise<void> {
    try {
      // 1. Stop periodic tracking (foreground timer)
      if (this.isPeriodicTracking) {
        console.log('⏰ Stopping periodic tracking...');
        this.stopPeriodicLocationTracking();
      }
      
      // 2. Update and restart native service (Android & iOS)
      if (NativeModules.LocationServiceModule) {
        console.log('🔄 Updating native service settings...');
        await this.updateNativeServiceSettings();
        
        // Restart native service
        await this.restartNativeService();
        console.log('✅ Native service restarted');
      }
      
      // 3. Restart periodic tracking with new interval
      if (this.isPeriodicTracking) {
        console.log('⏰ Restarting periodic tracking with new interval...');
        await this.startPeriodicLocationTracking();
        console.log('✅ Periodic tracking restarted');
      }
    } catch (error) {
      console.error('❌ Restart all services error:', error);
      throw error;
    }
  }

  /**
   * Update native service settings
   */
  private async updateNativeServiceSettings(): Promise<void> {
    try {
      const settings = this.settingsService.getCurrentSettings();
      if (!settings) {
        console.log('⚠️ Settings not loaded, using default value');
        return;
      }

      console.log('⚙️ Updating native service settings:', {
        locationInterval: settings.locationInterval,
        locationAccuracy: settings.locationAccuracy,
        maxAccuracyThreshold: settings.maxAccuracyThreshold,
        distanceFilter: settings.distanceFilter,
        enableHighAccuracy: settings.enableHighAccuracy,
        fastestInterval: settings.fastestInterval
      });

      if (NativeModules.LocationServiceModule.updateLocationSettings) {
        // Send all settings
        await NativeModules.LocationServiceModule.updateLocationSettings({
          locationInterval: settings.locationInterval,
          locationAccuracy: settings.locationAccuracy,
          maxAccuracyThreshold: settings.maxAccuracyThreshold,
          distanceFilter: settings.distanceFilter,
          enableHighAccuracy: settings.enableHighAccuracy,
          fastestInterval: settings.fastestInterval
        });
        console.log('✅ Native service settings updated');
      } else if (NativeModules.LocationServiceModule.updateLocationInterval) {
        // Fallback: only send interval
        await NativeModules.LocationServiceModule.updateLocationInterval(settings.locationInterval);
        console.log('✅ Native service interval updated (fallback)');
      } else {
        console.log('⚠️ updateLocationSettings method not found');
      }
    } catch (error) {
      console.error('❌ Native service settings update error:', error);
    }
  }

  /**
   * Restart native service (for setting change)
   */
  private async restartNativeService(): Promise<void> {
    try {
      console.log('🔄 Restarting native service...');
      
      // First stop
      await NativeModules.LocationServiceModule.stopLocationService();
      console.log('⏹️ Native service stopped');
      
      // Short wait
      await new Promise<void>(resolve => setTimeout(resolve, 1000));
      
      // Restart
      await this.startNativeService();
      console.log('✅ Native service restarted');
    } catch (error) {
      console.error('❌ Native service restart error:', error);
    }
  }

  /**
   * Listen to location data from native service (Android and iOS)
   */
  public setupNativeLocationListener(): void {
    console.log('🎧 Setting up native location listener...');
    console.log('🔍 Platform.OS:', Platform.OS);
    
    // First clear existing listeners
    this.removeAllListeners();
    
    if (Platform.OS === 'ios') {
      this.setupIOSListeners();
    } else if (Platform.OS === 'android') {
      this.setupAndroidListeners();
    }
    
    console.log('✅ Native location listener set up');
  }

  /**
   * Set up iOS event listeners
   */
  private setupIOSListeners(): void {
    console.log('🍎 Setting up iOS event listeners...');
    
    // Null check for LocationServiceModule on iOS
    if (!NativeModules.LocationServiceModule) {
      console.error('❌ LocationServiceModule not available on iOS');
      return;
    }
    
    // Use NativeEventEmitter for iOS (for consistency)
    const eventEmitter = new NativeEventEmitter(NativeModules.LocationServiceModule);
    
    // Location event listener - set up only once
    if (!this.locationListener) {
      this.locationListener = eventEmitter.addListener('onLocationUpdate', (locationData: any) => {
        console.log('📍 iOS location received via NativeEventEmitter:', locationData);
        
        // Data validation
        if (!locationData || typeof locationData.latitude !== 'number' || typeof locationData.longitude !== 'number') {
          console.error('❌ Invalid location data:', locationData);
          return;
        }
        
        // Convert to LocationData format
        const location: LocationData = {
          latitude: locationData.latitude,
          longitude: locationData.longitude,
          accuracy: locationData.accuracy || 0,
          altitude: locationData.altitude || null,
          heading: locationData.heading || null,
          speed: locationData.speed || null,
          timestamp: locationData.timestamp || Date.now(),
        };
        
        // Process location
        this.handleLocationUpdate(location);
      });
      console.log('✅ iOS location listener added');
    }
    
    // Notification event listener - set up only once
    if (!this.notificationListener) {
      this.notificationListener = eventEmitter.addListener('onNotificationUpdate', (notificationData: any) => {
        console.log('📱 iOS notification received via NativeEventEmitter:', notificationData);
        this.sendNotification(notificationData.title, notificationData.message);
      });
      console.log('✅ iOS notification listener added');
    }
    
    console.log('✅ iOS event listeners setup completed');
  }

  /**
   * Set up Android event listeners
   */
  private setupAndroidListeners(): void {
    console.log('🤖 Setting up Android event listeners...');
    
    // Use NativeEventEmitter for Android - add check to prevent warnings
    let eventEmitter: NativeEventEmitter | null = null;
    
    // Check if NativeModule has addListener and removeListeners methods
    if (NativeModules.LocationServiceModule && 
        typeof NativeModules.LocationServiceModule.addListener === 'function' &&
        typeof NativeModules.LocationServiceModule.removeListeners === 'function') {
      eventEmitter = new NativeEventEmitter(NativeModules.LocationServiceModule);
    } else {
      console.warn('⚠️ LocationServiceModule addListener/removeListeners methods missing, event emitter cannot be created');
      return;
    }
    
    const eventName = 'onLocationUpdate'; // Same event name as iOS
    console.log(`📡 Listening for Android event: ${eventName}`);
    
    // Set up Android listener only once
    if (!this.locationListener) {
      this.locationListener = eventEmitter.addListener(eventName, (locationData: any) => {
        try {
          console.log('📍 Android location received via NativeEventEmitter:', locationData);
          
          // Data validation
          if (!locationData || typeof locationData.latitude !== 'number' || typeof locationData.longitude !== 'number') {
            console.error('❌ Invalid location data:', locationData);
            return;
          }
          
          // Convert to LocationData format
          const location: LocationData = {
            latitude: locationData.latitude,
            longitude: locationData.longitude,
            accuracy: locationData.accuracy || 0,
            altitude: locationData.altitude || null,
            heading: locationData.heading || null,
            speed: locationData.speed || null,
            timestamp: locationData.timestamp || Date.now(),
          };
          
          // Process location
          this.handleLocationUpdate(location);
        } catch (error) {
          console.error('❌ Android location listener error:', error);
        }
      });
      console.log('✅ Android location listener added');
    }
    
    // Notification listener for Android (optional)
    if (!this.notificationListener) {
      this.notificationListener = eventEmitter.addListener('onNotificationUpdate', (notificationData: any) => {
        console.log('📱 Android notification received via NativeEventEmitter:', notificationData);
        this.sendNotification(notificationData.title, notificationData.message);
      });
      console.log('✅ Android notification listener added');
    }
    
    console.log('✅ Android event listeners setup completed');
  }

  /**
   * Native service'i durdur (Android ve iOS)
   */
  private async stopNativeService(): Promise<void> {
    try {
      const platform = Platform.OS === 'ios' ? '🍎 Native iOS' : '🤖 Native Android';
      console.log(`🛑 ${platform} service durduruluyor...`);
      
      // Clear listeners (Android and iOS)
      DeviceEventEmitter.removeAllListeners('onLocationUpdate'); // For both platforms
      DeviceEventEmitter.removeAllListeners('onNotificationUpdate'); // For both platforms
      console.log('🧹 Native location listeners cleared');
      
      await NativeModules.LocationServiceModule.stopLocationService();
      console.log(`✅ ${platform} service durduruldu`);
    } catch (error) {
      console.error('❌ Native service stop error:', error);
    }
  }

  /**
   * Background service'i durdur (iOS için)
   */
  private async stopBackgroundService(): Promise<void> {
    try {
      console.log('🛑 Background service durduruluyor...');
      
      // Stop native service for Android
      if (Platform.OS === 'android' && NativeModules.LocationServiceModule) {
        await this.stopNativeService();
      } else {
        // For iOS just log for now
        console.log('📱 iOS background service stopping');
      }
      
      console.log('✅ Background service durduruldu');
    } catch (error) {
      console.error('❌ Background service stop error:', error);
    }
  }

  /**
   * Process location update
   */
  public async handleLocationUpdate(location: LocationData): Promise<void> {
    try {
      // Get battery info
      const batteryInfo = await this.batteryService.getBatteryInfo();
      
      // Create LocationRecord
      const locationRecord: LocationRecord = {
        id: `fg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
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
      
      // Update counter
      this.locationCount++;
      
      console.log('✅ Location updated, saved and added to sync queue:', {
        id: locationRecord.id,
        count: this.locationCount,
        location: location
      });
      
      // Event listeners'a bildir
      this.notifyLocationChange(location);
      
      // Update notification
      await this.updateNotification(location);
      
    } catch (error) {
      console.error('❌ Location update processing error:', error);
    }
  }

  /**
   * Handle location error
   */
  private handleLocationError(error: any): void {
    console.error('❌ Location error:', error);
  }

  /**
   * Get one-time location
   */
  public async getCurrentLocation(): Promise<LocationData> {
    console.log('🔍 Getting one-time location...');
    
    try {
      const location = await this.locationService.getCurrentPosition();
      
      // Get battery info
      const batteryInfo = await this.batteryService.getBatteryInfo();
      
      // Save to database
      const locationRecord: LocationRecord = {
        id: `single_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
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
      
      await this.databaseService.saveLocation(locationRecord);
      
      // Add to sync queue (for API sending)
      await this.syncService.queueLocationData(locationRecord);
      
      console.log('✅ One-time location obtained, saved and added to sync queue:', locationRecord.id);
      
      return location;
    } catch (error) {
      console.error('❌ One-time location error:', error);
      throw error;
    }
  }

  /**
   * Send notification
   * Android 8+ compatible, also supports notifications for iOS
   */
  public async sendNotification(title: string, message: string): Promise<void> {
    try {
      if (Platform.OS === 'android') {
        await this.notificationService.sendNotification({
          title,
          message,
          channelId: 'location_tracking_channel' // Foreground service channel
        }, 'persistent-location-tracking');
        
        console.log('📱 Android notification sent:', title);
      } else if (Platform.OS === 'ios') {
        // Send notification for iOS
        await this.notificationService.sendNotification({
          title,
          message,
          channelId: 'location-updates' // Normal channel for iOS
        });
        
        console.log('🍎 iOS notification sent:', title);
      }
    } catch (error) {
      console.error('❌ Notification send error:', error);
    }
  }

  /**
   * Update notification
   * Android 8+ compatible, also supports notifications for iOS
   */
  private async updateNotification(location: LocationData): Promise<void> {
    try {
      // OPTIMIZE: Update every 5 locations (reduces unnecessary updates)
      if (this.locationCount % 5 !== 0 && this.locationCount > 5) {
        return;
      }
      
      const now = new Date();
      const currentLang = getCurrentLanguage();
      const locale = currentLang === 'tr' ? 'tr-TR' : 'en-US';
      const timeStr = now.toLocaleTimeString(locale, { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
      
      // Get accuracy text
      const accuracyText = location.accuracy < 10 
        ? t('notifications.accuracyHigh')
        : location.accuracy < 50 
        ? t('notifications.accuracyMedium')
        : t('notifications.accuracyLow');
      
      // Build title and message with translations
      const title = '📍 ' + t('notifications.trackingActiveTitle');
      const message = t('notifications.trackingActiveMessage')
        .replace('{time}', timeStr)
        .replace('{accuracy}', accuracyText)
        .replace('{count}', this.locationCount.toString());
      
      await this.sendNotification(title, message);
      console.log('📱 Notification updated (every 5 locations):', this.locationCount);
    } catch (error) {
      console.error('❌ Notification update error:', error);
    }
  }


  /**
   * Status değişikliğini bildir
   */
  private notifyStatusChange(): void {
    this.statusListeners.forEach(listener => listener());
  }

  /**
   * Notify location change
   */
  private notifyLocationChange(location: LocationData): void {
    this.locationListeners.forEach(listener => listener(location));
  }

  /**
   * Add status listener
   */
  public addStatusListener(listener: () => void): () => void {
    this.statusListeners.push(listener);
    return () => this.removeStatusListener(listener);
  }

  /**
   * Remove status listener
   */
  public removeStatusListener(listener: () => void): void {
    this.statusListeners = this.statusListeners.filter(l => l !== listener);
  }

  /**
   * Add location listener
   */
  public addLocationListener(listener: (location: LocationData) => void): () => void {
    this.locationListeners.push(listener);
    return () => this.removeLocationListener(listener);
  }

  /**
   * Remove location listener
   */
  public removeLocationListener(listener: (location: LocationData) => void): void {
    this.locationListeners = this.locationListeners.filter(l => l !== listener);
  }

  /**
   * Clear all listeners
   */
  public removeAllListeners(): void {
    this.statusListeners = [];
    this.locationListeners = [];
    
    // Clear iOS NativeEventEmitter listeners
    if (this.notificationListener) {
      this.notificationListener.remove();
      this.notificationListener = null;
      console.log('🧹 iOS notification listener removed');
    }
    if (this.locationListener) {
      this.locationListener.remove();
      this.locationListener = null;
      console.log('🧹 iOS location listener removed');
    }
    
    // Clear Android DeviceEventEmitter listeners
    DeviceEventEmitter.removeAllListeners('onLocationUpdate');
    DeviceEventEmitter.removeAllListeners('onNotificationUpdate');
    
    console.log('🧹 All event listeners cleaned up');
  }

  /**
   * Completely destroy service (memory cleanup)
   */
  public destroy(): void {
    try {
      console.log('🧹 BackgroundLocationService cleaning...');
      
      // Clear all listeners
      this.removeAllListeners();
      
      // Clear native service listener
      DeviceEventEmitter.removeAllListeners('onLocationUpdate');
      
      // If running, stop it
      if (this.isRunning) {
        this.stopLocationTracking();
      }
      
      // Reset state
      this.isRunning = false;
      this.isWatching = false;
      this.locationCount = 0;
      this.startTime = 0;
      
      console.log('✅ BackgroundLocationService cleaned');
    } catch (error) {
      console.error('❌ BackgroundLocationService cleanup error:', error);
    }
  }

  /**
   * Getters
   */
  public get isTrackingActive(): boolean {
    return this.isRunning;
  }

  public get isWatchingActive(): boolean {
    return this.isWatching;
  }

  public get locationCountData(): number {
    return this.locationCount;
  }

  /**
   * Check native service status
   */
  public async isNativeServiceRunning(): Promise<boolean> {
    try {
      if (Platform.OS === 'android' && NativeModules.LocationServiceModule) {
        const isRunning = await NativeModules.LocationServiceModule.isLocationServiceRunning();
        console.log('🔍 Native service durumu:', isRunning);
        return isRunning;
      }
      return false;
    } catch (error) {
      console.error('❌ Native service status check error:', error);
      return false;
    }
  }

  /**
   * Get last location (from database)
   */
  public async getLastLocation(): Promise<LocationRecord | null> {
    return await this.databaseService.getLastLocation();
  }

  /**
   * Get all locations
   */
  public async getAllLocations(): Promise<LocationRecord[]> {
    return await this.databaseService.getAllLocations();
  }

  /**
   * Get location count
   */
  public async getLocationCount(): Promise<number> {
    return await this.databaseService.getLocationCount();
  }

  /**
   * Clear notification (public method)
   */
  public async clearNotification(): Promise<void> {
    try {
      await this.notificationService.cancelNotification('persistent-location-tracking');
      console.log('🧹 Notification cleared');
    } catch (error) {
      console.error('❌ Notification clear error:', error);
    }
  }

  // ==================== PERIODIC LOCATION TRACKING (MAIN LOGIC) ====================

  /**
   * Start periodic location tracking (main logic)
   * Hem Android hem iOS için gerçek arka plan takibi
   */
  private async startPeriodicLocationTracking(): Promise<void> {
    try {
      console.log('⏰ Starting periodic location tracking...');
      console.log('📱 Platform:', Platform.OS);
      
      // Clear previous timer
      this.stopPeriodicLocationTracking();
      
      // Get settings
      console.log('🔍 settingsService check:', !!this.settingsService);
      console.log('🔍 getCurrentSettings fonksiyonu:', typeof this.settingsService?.getCurrentSettings);
      
      if (!this.settingsService) {
        console.error('❌ settingsService undefined!');
        throw new Error('SettingsService not initialized');
      }
      
      let settings: any = null;
      let interval = 60000; // 1 minute default
      
      try {
        settings = this.settingsService.getCurrentSettings();
        interval = settings?.locationInterval || 60000;
        console.log('✅ Settings retrieved:', { interval, settings: !!settings });
      } catch (error) {
        console.error('❌ Settings could not be retrieved, using default value:', error);
        interval = 60000; // Default value
      }
      
      console.log(`⏰ Periodic location tracking: every ${interval}ms`);
      
      // Different approaches based on platform
      if (Platform.OS === 'android') {
        await this.startAndroidBackgroundTracking(interval);
      } else if (Platform.OS === 'ios') {
        await this.startIOSBackgroundTracking(interval);
      } else {
        // Fallback: Sadece foreground timer (web/development)
        this.startForegroundTimer(interval);
      }
      
      this.isPeriodicTracking = true;
      console.log('✅ Periodic location tracking started');
    } catch (error) {
      console.error('❌ Periodic location tracking start error:', error);
    }
  }

  /**
   * Stop periodic location tracking
   * Hem Android hem iOS için tüm arka plan servislerini durdur
   */
  private stopPeriodicLocationTracking(): void {
    try {
      console.log('🛑 Stopping periodic location tracking...');
      
      // 1. Stop foreground timer
      if (this.locationTimer) {
        clearInterval(this.locationTimer);
        this.locationTimer = null;
        console.log('✅ Foreground timer stopped');
      }
      
      // 2. Stop BackgroundFetchService
      this.stopBackgroundFetchService();
      
      this.isPeriodicTracking = false;
      console.log('✅ Periodic location tracking stopped');
    } catch (error) {
      console.error('❌ Periodic location tracking stop error:', error);
    }
  }

  /**
   * BackgroundFetchService'i durdur
   */
  private async stopBackgroundFetchService(): Promise<void> {
    try {
      const backgroundFetchService = (await import('./BackgroundFetchService')).BackgroundFetchService;
      const bgService = backgroundFetchService.getInstance();
      await bgService.stop();
      console.log('✅ BackgroundFetchService durduruldu');
    } catch (error) {
      console.warn('⚠️ BackgroundFetchService stop error:', error);
    }
  }

  /**
   * Process periodic location request (MAIN LOGIC)
   */
  private async handlePeriodicLocationRequest(): Promise<void> {
    try {
      console.log('📍 Processing periodic location request...');
      
      // Permission check
      const hasPermission = await this.locationService.checkLocationPermission();
      if (!hasPermission) {
        console.log('⚠️ No location permission, skipping periodic request');
        return;
      }

      // Get location
      console.log('🔍 Periodic: Getting location...');
      const location = await this.locationService.getCurrentPosition();
      console.log('✅ Periodic: Location obtained:', location);
      
      // Process location (write to database)
      await this.handleLocationUpdate(location);
      
      console.log('✅ Periodic location obtained and written to database');
    } catch (error) {
      console.error('❌ Periodic location retrieval error:', error);
    }
  }

  /**
   * Check periodic location tracking status
   */
  public isPeriodicTrackingActive(): boolean {
    return this.isPeriodicTracking;
  }

  // ==================== PLATFORM-SPECIFIC BACKGROUND TRACKING ====================

  /**
   * Background location tracking for Android
   * Native service + BackgroundFetchService combination
   */
  private async startAndroidBackgroundTracking(interval: number): Promise<void> {
    try {
      console.log('🤖 Starting Android background tracking...');
      
      // 1. Start native Android service (already done)
      if (NativeModules.LocationServiceModule) {
        console.log('🤖 Native Android service already started');
      }
      
      // 2. Start BackgroundFetchService (for real background)
      try {
        const backgroundFetchService = (await import('./BackgroundFetchService')).BackgroundFetchService;
        const bgService = backgroundFetchService.getInstance();
        await bgService.initialize();
        console.log('✅ Android BackgroundFetchService started');
      } catch (error) {
        console.warn('⚠️ BackgroundFetchService could not be started:', error);
      }
      
      // 3. Also start foreground timer (when app is open)
      this.startForegroundTimer(interval);
      
      console.log('✅ Android background tracking started');
    } catch (error) {
      console.error('❌ Android background tracking error:', error);
      // Fallback: Only foreground timer
      this.startForegroundTimer(interval);
    }
  }

  /**
   * Background location tracking for iOS
   * Native iOS service + Background App Refresh
   */
  private async startIOSBackgroundTracking(interval: number): Promise<void> {
    try {
      console.log('🍎 Starting iOS background tracking...');
      
      // 1. Start native iOS service (already done)
      if (NativeModules.LocationServiceModule) {
        console.log('🍎 Native iOS service already started');
      }
      
      // 2. Start BackgroundFetchService (for iOS Background App Refresh)
      try {
        const backgroundFetchService = (await import('./BackgroundFetchService')).BackgroundFetchService;
        const bgService = backgroundFetchService.getInstance();
        await bgService.initialize();
        console.log('✅ iOS BackgroundFetchService started');
      } catch (error) {
        console.warn('⚠️ iOS BackgroundFetchService could not be started:', error);
      }
      
      // 3. Also start foreground timer (when app is open)
      this.startForegroundTimer(interval);
      
      console.log('✅ iOS background tracking started');
    } catch (error) {
      console.error('❌ iOS background tracking error:', error);
      // Fallback: Only foreground timer
      this.startForegroundTimer(interval);
    }
  }

  /**
   * Foreground timer başlat (uygulama açıkken)
   * Bu sadece uygulama açıkken çalışır
   */
  private startForegroundTimer(interval: number): void {
    console.log('⏰ Starting foreground timer:', interval, 'ms');
    
    this.locationTimer = setInterval(async () => {
      try {
        console.log('⏰ Foreground timer triggered - getting location...');
        await this.handlePeriodicLocationRequest();
      } catch (error) {
        console.error('❌ Foreground timer location error:', error);
      }
    }, interval);
    
    console.log('✅ Foreground timer started - Timer ID:', this.locationTimer);
  }

}
