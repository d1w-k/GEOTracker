// 📄 services/LocationManager.ts — Central location manager with simplified background service management.

/**
 * CENTRAL LOCATION MANAGER - Simplified version
 * 
 * This class:
 * - Only manages BackgroundLocationService
 * - Uses single background service
 * - Uses singleton pattern
 */
import { LocationData } from '../types/LocationTypes';
import { BackgroundLocationService } from './BackgroundLocationService';

export interface LocationManagerStatus {
  isRunning: boolean;           // Is location tracking running?
  isBackgroundRunning: boolean; // Is background tracking running?
  lastLocation: LocationData | null;  // Last obtained location
  locationCount: number;        // Total number of locations obtained
}

export default class LocationManager {
  private static instance: LocationManager;
  private backgroundLocationService: BackgroundLocationService;
  private statusListeners: ((status: LocationManagerStatus) => void)[] = [];
  private locationListeners: ((location: LocationData) => void)[] = [];

  private constructor() {
    this.backgroundLocationService = BackgroundLocationService.getInstance();
  }

  public static getInstance(): LocationManager {
    if (!LocationManager.instance) {
      LocationManager.instance = new LocationManager();
    }
    return LocationManager.instance;
  }

  /**
   * Start location tracking - Background only
   */
  public async startLocationTracking(): Promise<void> {
    try {
      console.log('🚀 LocationManager: Starting location tracking...');
      await this.backgroundLocationService.startLocationTracking();
      console.log('✅ LocationManager: Location tracking started');
      this.notifyListeners();
    } catch (error) {
      console.error('❌ LocationManager: Location tracking start error:', error);
      throw error;
    }
  }

  /**
   * Konum takibini durdur
   */
  public async stopLocationTracking(): Promise<void> {
    try {
      console.log('🛑 LocationManager: Konum takibi durduruluyor...');
      await this.backgroundLocationService.stopLocationTracking();
      console.log('✅ LocationManager: Konum takibi durduruldu');
      this.notifyListeners();
    } catch (error) {
      console.error('❌ LocationManager: Location tracking stop error:', error);
      throw error;
    }
  }

  /**
   * Mevcut durumu al
   */
  public getStatus(): LocationManagerStatus {
    return {
      isRunning: this.backgroundLocationService.isTrackingActive,
      isBackgroundRunning: this.backgroundLocationService.isTrackingActive,
      lastLocation: null, // BackgroundGeolocationService'te lastLocation property'si yok
      locationCount: this.backgroundLocationService.locationCountData,
    };
  }

  /**
   * Get recent locations (from database)
   */
  public async getRecentLocations(limit: number = 5): Promise<any[]> {
    try {
      const { DatabaseService } = await import('./DatabaseService');
      const databaseService = DatabaseService.getInstance();
      
      // Initialize database
      await databaseService.initialize();
      
      return await databaseService.getRecentLocations(limit);
    } catch (error) {
      console.error('Error getting recent locations:', error);
      return [];
    }
  }

  /**
   * Get location statistics (from database)
   */
  public async getLocationStats(): Promise<any> {
    try {
      const { DatabaseService } = await import('./DatabaseService');
      const databaseService = DatabaseService.getInstance();
      
      // Initialize database
      await databaseService.initialize();
      
      const count = await databaseService.getLocationCount();
      const recentLocations = await databaseService.getRecentLocations(1);
      
      return {
        totalRecords: count,
        firstRecord: null,
        lastRecord: recentLocations[0] || null,
        totalDistance: 0,
        averageAccuracy: 0,
      };
    } catch (error) {
      console.error('Error getting statistics:', error);
      return null;
    }
  }

  /**
   * Clean old records
   */
  public async cleanupOldRecords(): Promise<void> {
    try {
      const { DatabaseService } = await import('./DatabaseService');
      const databaseService = DatabaseService.getInstance();
      
      // Initialize database
      await databaseService.initialize();
      
      return await databaseService.cleanOldLocations();
    } catch (error) {
      console.error('Error cleaning old records:', error);
      throw error;
    }
  }

  /**
   * Durum dinleyicisi ekle
   */
  public addStatusListener(listener: (status: LocationManagerStatus) => void): void {
    this.statusListeners.push(listener);
  }

  /**
   * Remove status listener
   */
  public removeStatusListener(listener: (status: LocationManagerStatus) => void): void {
    const index = this.statusListeners.indexOf(listener);
    if (index > -1) {
      this.statusListeners.splice(index, 1);
    }
  }

  /**
   * Konum dinleyicisi ekle
   */
  public addLocationListener(listener: (location: LocationData) => void): void {
    this.locationListeners.push(listener);
  }

  /**
   * Remove location listener
   */
  public removeLocationListener(listener: (location: LocationData) => void): void {
    const index = this.locationListeners.indexOf(listener);
    if (index > -1) {
      this.locationListeners.splice(index, 1);
    }
  }

  /**
   * Notify all listeners
   */
  private notifyListeners(): void {
    const status = this.getStatus();
    
    // Durum dinleyicilerini bilgilendir
    this.statusListeners.forEach(listener => {
      try {
        listener(status);
      } catch (error) {
        console.error('Status listener error:', error);
      }
    });

    // Notify location listeners (if new location exists)
    if (status.lastLocation) {
      this.locationListeners.forEach(listener => {
        try {
          listener(status.lastLocation!);
        } catch (error) {
          console.error('Location listener error:', error);
        }
      });
    }
  }
}