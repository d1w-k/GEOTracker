// 📄 services/BatteryService.ts — Battery monitoring service with power mode detection and optimization features.

import DeviceInfo from 'react-native-device-info';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface BatteryInfo {
  batteryLevel: number; // Battery percentage 0-100
  isCharging: boolean; // Is charging?
  isLowBattery: boolean; // Is low battery? (<20%)
  isCriticalBattery: boolean; // Is critical battery? (<10%)
  powerSaveMode: boolean; // Is power save mode active?
}

export interface PowerMode {
  id: string;
  name: string;
  description: string;
  batteryThreshold: number; // Minimum battery percentage for this mode
  locationInterval: number; // Location acquisition interval (ms)
  locationAccuracy: 'high' | 'medium' | 'low'; // Location accuracy
  notificationFrequency: number; // Notification frequency (seconds)
  backgroundTaskEnabled: boolean; // Are background tasks active?
  icon: string;
  color: string;
}

export class BatteryService {
  private static instance: BatteryService;
  private batteryInfo: BatteryInfo | null = null;
  private powerModes: PowerMode[] = [];
  private currentPowerMode: PowerMode | null = null;
  private batteryListeners: ((batteryInfo: BatteryInfo) => void)[] = [];
  private monitoringIntervalId: ReturnType<typeof setInterval> | null = null;

  private constructor() {
    this.initializePowerModes();
  }

  public static getInstance(): BatteryService {
    if (!BatteryService.instance) {
      BatteryService.instance = new BatteryService();
    }
    return BatteryService.instance;
  }

  /**
   * Initialize power modes
   */
  private initializePowerModes(): void {
    this.powerModes = [
      {
        id: 'normal',
        name: 'normal',
        description: 'normal',
        batteryThreshold: 0,
        locationInterval: 60000, // 1 minute
        locationAccuracy: 'high',
        notificationFrequency: 60,
        backgroundTaskEnabled: true,
        icon: '🔋',
        color: '#4CAF50',
      },
      {
        id: 'power_save',
        name: 'power_save',
        description: 'power_save',
        batteryThreshold: 30,
        locationInterval: 180000, // 3 minutes
        locationAccuracy: 'medium',
        notificationFrequency: 180,
        backgroundTaskEnabled: true,
        icon: '🔋',
        color: '#FF9800',
      },
      {
        id: 'ultra_save',
        name: 'ultra_save',
        description: 'ultra_save',
        batteryThreshold: 15,
        locationInterval: 420000, // 7 minutes
        locationAccuracy: 'low',
        notificationFrequency: 420,
        backgroundTaskEnabled: false,
        icon: '🔋',
        color: '#F44336',
      },
      {
        id: 'critical',
        name: 'critical',
        description: 'critical',
        batteryThreshold: 5,
        locationInterval: 900000, // 15 minutes
        locationAccuracy: 'low',
        notificationFrequency: 900,
        backgroundTaskEnabled: false,
        icon: '⚠️',
        color: '#D32F2F',
      },
    ];
  }

  /**
   * Get battery information
   */
  public async getBatteryInfo(): Promise<BatteryInfo> {
    try {
      const batteryLevel = await DeviceInfo.getBatteryLevel();
      const isCharging = await DeviceInfo.isBatteryCharging();
      // Power save mode detection not available in DeviceInfo, using false as default
      
      const batteryInfo: BatteryInfo = {
        batteryLevel: Math.round(batteryLevel * 100),
        isCharging,
        isLowBattery: batteryLevel < 0.2,
        isCriticalBattery: batteryLevel < 0.1,
        powerSaveMode: false, // Platform-specific implementation gerekli
      };

      this.batteryInfo = batteryInfo;
      this.notifyBatteryListeners(batteryInfo);
      
      return batteryInfo;
    } catch (error) {
      console.error('Battery info error:', error);
      // Default values
      return {
        batteryLevel: 100,
        isCharging: false,
        isLowBattery: false,
        isCriticalBattery: false,
        powerSaveMode: false,
      };
    }
  }

  /**
   * Mevcut pil modunu belirle
   */
  public async getCurrentPowerMode(): Promise<PowerMode> {
    const batteryInfo = await this.getBatteryInfo();
    
    // Select appropriate mode based on battery level
    for (let i = this.powerModes.length - 1; i >= 0; i--) {
      const mode = this.powerModes[i];
      if (batteryInfo.batteryLevel <= mode.batteryThreshold) {
        this.currentPowerMode = mode;
        return mode;
      }
    }
    
    // Default to normal mode
    this.currentPowerMode = this.powerModes[0];
    return this.currentPowerMode;
  }

  /**
   * Set manual battery mode
   */
  public async setPowerMode(modeId: string): Promise<void> {
    const mode = this.powerModes.find(m => m.id === modeId);
    if (mode) {
      this.currentPowerMode = mode;
      await AsyncStorage.setItem('selected_power_mode', modeId);
      console.log(`Power mode changed: ${mode.name}`);
    }
  }

  /**
   * Load saved power mode
   */
  public async loadSavedPowerMode(): Promise<PowerMode> {
    try {
      const savedMode = await AsyncStorage.getItem('selected_power_mode');
      if (savedMode) {
        const mode = this.powerModes.find(m => m.id === savedMode);
        if (mode) {
          this.currentPowerMode = mode;
          return mode;
        }
      }
    } catch (error) {
      console.error('Load saved power mode error:', error);
    }
    
    return await this.getCurrentPowerMode();
  }

  /**
   * Get all power modes
   */
  public getPowerModes(): PowerMode[] {
    return this.powerModes;
  }

  /**
   * Add battery status listener
   */
  public addBatteryListener(listener: (batteryInfo: BatteryInfo) => void): void {
    this.batteryListeners.push(listener);
  }

  /**
   * Remove battery status listener
   */
  public removeBatteryListener(listener: (batteryInfo: BatteryInfo) => void): void {
    this.batteryListeners = this.batteryListeners.filter(l => l !== listener);
  }

  /**
   * Notify battery status listeners
   */
  private notifyBatteryListeners(batteryInfo: BatteryInfo): void {
    this.batteryListeners.forEach(listener => {
      try {
        listener(batteryInfo);
      } catch (error) {
        console.error('Battery status listener error:', error);
      }
    });
  }

  /**
   * Start battery status monitoring
   */
  public startBatteryMonitoring(intervalMs: number = 30000): void {
    // If already running, stop first
    if (this.monitoringIntervalId !== null) {
      console.log('Stopping current battery monitoring...');
      this.stopBatteryMonitoring();
    }
    
    // Initial check
    this.getBatteryInfo();
    
    // Periodic check - safe interval
    this.monitoringIntervalId = setInterval(() => {
      this.getBatteryInfo();
    }, intervalMs);
    
    console.log(`Battery monitoring started (${intervalMs}ms interval)`);
  }

  /**
   * Stop battery status monitoring
   */
  public stopBatteryMonitoring(): void {
    if (this.monitoringIntervalId !== null) {
      clearInterval(this.monitoringIntervalId);
      this.monitoringIntervalId = null;
      console.log('Pil izleme durduruldu');
    }
  }

  /**
   * Get power saving tips
   */
  public getPowerSavingTips(batteryInfo: BatteryInfo): string[] {
    const tips: string[] = [];
    
    if (batteryInfo.isLowBattery) {
      tips.push('🔋 Battery level low! Switch to ultra power saving mode');
    }
    
    if (batteryInfo.isCriticalBattery) {
      tips.push('⚠️ Critical battery level! Use only basic functions');
    }
    
    if (!batteryInfo.isCharging && batteryInfo.batteryLevel < 50) {
      tips.push('🔌 Consider charging the device');
    }
    
    if (batteryInfo.powerSaveMode) {
      tips.push('⚡ Power save mode active');
    }
    
    return tips;
  }

  /**
   * Get location settings based on power mode
   */
  public getLocationSettingsForPowerMode(mode: PowerMode) {
    return {
      interval: mode.locationInterval,
      accuracy: mode.locationAccuracy,
      notificationFrequency: mode.notificationFrequency,
      backgroundTaskEnabled: mode.backgroundTaskEnabled,
    };
  }
}
