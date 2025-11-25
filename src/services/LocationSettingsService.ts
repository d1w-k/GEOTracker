// 📄 services/LocationSettingsService.ts — Location settings management service with persistence and validation.

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface LocationSettings {
  // Location acquisition settings
  locationInterval: number; // Location acquisition interval (ms)
  locationAccuracy: 'high' | 'medium' | 'low'; // Location accuracy
  maxAccuracyThreshold: number; // Maximum acceptable accuracy (meters)
  distanceFilter: number; // Minimum distance change (meters)
  
  // Notification settings
  notificationFrequency: number; // Notification frequency (seconds)
  enableLocationNotifications: boolean; // Location notifications
  enableBackgroundNotifications: boolean; // Background notifications
  enableErrorNotifications: boolean; // Error notifications
  
  // Background settings
  backgroundTaskEnabled: boolean; // Background tasks
  backgroundLocationEnabled: boolean; // Background location tracking
  backgroundInterval: number; // Background location interval (ms)
  
  // Power saving settings
  powerSaveMode: boolean; // Power saving mode
  lowBatteryThreshold: number; // Low battery threshold (%)
  criticalBatteryThreshold: number; // Critical battery threshold (%)
  
  // Advanced settings
  enableHighAccuracy: boolean; // High accuracy
  enableLocationDialog: boolean; // Show location dialog
  forceRequestLocation: boolean; // Force location request
  fastestInterval: number; // Fastest interval (ms)
}

export interface LocationPreset {
  id: string;
  name: string;
  description: string;
  settings: LocationSettings;
  icon: string;
  color: string;
}

class LocationSettingsService {
  private static instance: LocationSettingsService;
  private settings: LocationSettings | null = null;
  private presets: LocationPreset[] = [];
  private settingsListeners: ((settings: LocationSettings) => void)[] = [];

  private constructor() {
    this.initializePresets();
  }

  public static getInstance(): LocationSettingsService {
    if (!LocationSettingsService.instance) {
      LocationSettingsService.instance = new LocationSettingsService();
    }
    return LocationSettingsService.instance;
  }

  /**
   * Create default settings
   */
  public getDefaultSettings(): LocationSettings {
    return {
      locationInterval: 60000, // 1 minute (get location more frequently)
      locationAccuracy: 'high', // High accuracy
      maxAccuracyThreshold: 100, // Accept maximum 100m accuracy
      distanceFilter: 0, // Get location for every movement
      notificationFrequency: 60, // 1 dakika
      enableLocationNotifications: true,
      enableBackgroundNotifications: true,
      enableErrorNotifications: true,
      backgroundTaskEnabled: true,
      backgroundLocationEnabled: true,
      backgroundInterval: 60000, // 1 minute
      powerSaveMode: false,
      lowBatteryThreshold: 20, // %20
      criticalBatteryThreshold: 10, // %10
      enableHighAccuracy: true,
      enableLocationDialog: true,
      forceRequestLocation: true,
      fastestInterval: 30000, // 30 seconds
    };
  }

  /**
   * Initialize predefined settings
   */
  private initializePresets(): void {
    this.presets = [
      {
        id: 'high_accuracy',
        name: 'high_accuracy',
        description: 'high_accuracy',
        icon: '🎯',
        color: '#4CAF50',
        settings: {
          ...this.getDefaultSettings(),
          locationInterval: 30000, // 30 seconds
          locationAccuracy: 'high',
          distanceFilter: 2, // 2 metre
          notificationFrequency: 30, // 30 saniye
          backgroundInterval: 30000, // 30 seconds
          fastestInterval: 15000, // 15 seconds
        },
      },
      {
        id: 'balanced',
        name: 'balanced',
        description: 'balanced',
        icon: '⚖️',
        color: '#2196F3',
        settings: {
          ...this.getDefaultSettings(),
          // Use default settings (no change)
        },
      },
      {
        id: 'power_save',
        name: 'power_save',
        description: 'power_save',
        icon: '🔋',
        color: '#FF9800',
        settings: {
          ...this.getDefaultSettings(),
          locationInterval: 300000, // 5 minutes
          locationAccuracy: 'low',
          distanceFilter: 25, // 25 metre
          notificationFrequency: 300, // 5 dakika
          backgroundInterval: 300000, // 5 minutes
          fastestInterval: 180000, // 3 minutes
          powerSaveMode: true,
        },
      },
      {
        id: 'minimal',
        name: 'minimal',
        description: 'minimal',
        icon: '🔋',
        color: '#F44336',
        settings: {
          ...this.getDefaultSettings(),
          locationInterval: 600000, // 10 minutes
          locationAccuracy: 'low',
          distanceFilter: 50, // 50 metre
          notificationFrequency: 600, // 10 dakika
          backgroundInterval: 600000, // 10 minutes
          fastestInterval: 300000, // 5 minutes
          backgroundTaskEnabled: false,
          backgroundLocationEnabled: false,
          powerSaveMode: true,
        },
      },
    ];
  }

  /**
   * Load settings
   */
  public async loadSettings(): Promise<LocationSettings> {
    try {
      const savedSettings = await AsyncStorage.getItem('location_settings');
      if (savedSettings) {
        this.settings = JSON.parse(savedSettings);
        if (this.settings) {
          this.notifySettingsListeners(this.settings);
          return this.settings;
        }
      }
    } catch (error) {
      console.error('Settings load error:', error);
    }
    
    // Use default settings
    this.settings = this.getDefaultSettings();
    this.notifySettingsListeners(this.settings);
    return this.settings;
  }

  /**
   * Save settings
   */
  public async saveSettings(settings: LocationSettings): Promise<void> {
    try {
      await AsyncStorage.setItem('location_settings', JSON.stringify(settings));
      this.settings = settings;
      this.notifySettingsListeners(settings);
      console.log('Location settings saved');
    } catch (error) {
      console.error('Settings save error:', error);
      throw error;
    }
  }

  /**
   * Update specific setting
   */
  public async updateSetting<K extends keyof LocationSettings>(
    key: K,
    value: LocationSettings[K]
  ): Promise<void> {
    if (!this.settings) {
      await this.loadSettings();
    }
    
    const updatedSettings = {
      ...this.settings!,
      [key]: value,
    };
    
    await this.saveSettings(updatedSettings);
  }

  /**
   * Apply predefined settings
   */
  public async applyPreset(presetId: string): Promise<void> {
    const preset = this.presets.find(p => p.id === presetId);
    if (preset) {
      await this.saveSettings(preset.settings);
      console.log(`Predefined setting applied: ${preset.name}`);
    }
  }

  /**
   * Get current settings
   */
  public getCurrentSettings(): LocationSettings | null {
    try {
      // If settings not loaded, return default settings
      if (!this.settings) {
        console.log('LocationSettingsService: Settings not loaded, returning default settings...');
        this.settings = this.getDefaultSettings();
      }
      return this.settings;
    } catch (error) {
      console.error('❌ getCurrentSettings error:', error);
      // Return default settings in case of error
      return this.getDefaultSettings();
    }
  }

  /**
   * Get predefined settings
   */
  public getPresets(): LocationPreset[] {
    return this.presets;
  }

  /**
   * Add settings listener
   */
  public addSettingsListener(listener: (settings: LocationSettings) => void): void {
    this.settingsListeners.push(listener);
  }

  /**
   * Remove settings listener
   */
  public removeSettingsListener(listener: (settings: LocationSettings) => void): void {
    this.settingsListeners = this.settingsListeners.filter(l => l !== listener);
  }

  /**
   * Notify settings listeners
   */
  private notifySettingsListeners(settings: LocationSettings): void {
    this.settingsListeners.forEach(listener => {
      try {
        listener(settings);
      } catch (error) {
        console.error('Settings listener error:', error);
      }
    });
  }

  /**
   * Reset settings
   */
  public async resetSettings(): Promise<void> {
    const defaultSettings = this.getDefaultSettings();
    await this.saveSettings(defaultSettings);
    console.log('Settings reset to default values');
  }

  /**
   * Get valid values for location interval
   */
  public getLocationIntervalOptions(): Array<{label: string, value: number}> {
    return [
      { label: '5 saniye', value: 5000 },
      { label: '10 saniye', value: 10000 },
      { label: '15 saniye', value: 15000 },
      { label: '30 saniye', value: 30000 },
      { label: '1 dakika', value: 60000 },
      { label: '3 dakika', value: 180000 },
      { label: '7 dakika', value: 420000 },
      { label: '15 dakika', value: 900000 },
      { label: '30 dakika', value: 1800000 },
    ];
  }

  /**
   * Get valid values for notification frequency
   */
  public getNotificationFrequencyOptions(): Array<{label: string, value: number}> {
    return [
      { label: '5 saniye', value: 5 },
      { label: '10 saniye', value: 10 },
      { label: '15 saniye', value: 15 },
      { label: '30 saniye', value: 30 },
      { label: '1 dakika', value: 60 },
      { label: '3 dakika', value: 180 },
      { label: '7 dakika', value: 420 },
      { label: '15 dakika', value: 900 },
      { label: '30 dakika', value: 1800 },
    ];
  }

  /**
   * Get valid values for distance filter
   */
  public getDistanceFilterOptions(): Array<{label: string, value: number}> {
    return [
      { label: '1 metre', value: 1 },
      { label: '5 metre', value: 5 },
      { label: '10 metre', value: 10 },
      { label: '25 metre', value: 25 },
      { label: '50 metre', value: 50 },
      { label: '100 metre', value: 100 },
      { label: '250 metre', value: 250 },
      { label: '500 metre', value: 500 },
    ];
  }

  /**
   * Validate settings
   */
  public validateSettings(settings: LocationSettings): {isValid: boolean, errors: string[]} {
    const errors: string[] = [];
    
    if (settings.locationInterval < 1000) {
      errors.push('Location interval must be at least 1 second');
    }
    
    if (settings.locationInterval > 600000) {
      errors.push('Location interval must be at most 10 minutes');
    }
    
    if (settings.distanceFilter < 1) {
      errors.push('Distance filter must be at least 1 meter');
    }
    
    if (settings.notificationFrequency < 1) {
      errors.push('Notification frequency must be at least 1 second');
    }
    
    if (settings.backgroundInterval < settings.locationInterval) {
      errors.push('Background interval cannot be smaller than location interval');
    }
    
    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}

export { LocationSettingsService };
