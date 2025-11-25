// 📄 LocationService.ts — Core location service for GPS tracking with permission management and settings integration.

import Geolocation from 'react-native-geolocation-service';
import { Platform, PermissionsAndroid } from 'react-native';
import { LocationData, LocationError } from '../types/LocationTypes';
import { LocationSettingsService } from './LocationSettingsService';
import { t } from '../i18n';

export class LocationService {
  private static instance: LocationService;
  private watchId: number | null = null;
  private settingsService: LocationSettingsService;

  private constructor() {
    this.settingsService = LocationSettingsService.getInstance();
  }

  public static getInstance(): LocationService {
    if (!LocationService.instance) {
      LocationService.instance = new LocationService();
    }
    return LocationService.instance;
  }

  /**
   * Checks if location permission is granted for the current platform.
   */
  public async checkLocationPermission(): Promise<boolean> {
    try {
      if (Platform.OS === 'ios') {
        const result = await Geolocation.requestAuthorization('whenInUse');
        return result === 'granted';
      } else {
        const granted = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
        );
        return granted;
      }
    } catch (error) {
      console.error('Location permission check error:', error);
      return false;
    }
  }

  /**
   * Requests location permission from the user for the current platform.
   */
  public async requestLocationPermission(): Promise<boolean> {
    try {
      if (Platform.OS === 'ios') {
        const result = await Geolocation.requestAuthorization('whenInUse');
        return result === 'granted';
      } else {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: t('debug.locationPermissionTitle'),
            message: t('debug.locationPermissionMessage'),
            buttonNeutral: t('debug.askLater'),
            buttonNegative: t('common.cancel'),
            buttonPositive: t('debug.grantPermission'),
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      }
    } catch (error) {
      console.error('Location permission request error:', error);
      return false;
    }
  }

  /**
   * Get one-time location
   */
  public async getCurrentPosition(): Promise<LocationData> {
    const settings = await this.settingsService.getCurrentSettings();
    
    return new Promise((resolve, reject) => {
      
      const options = {
        enableHighAccuracy: true,
        timeout: 30000,
        maximumAge: 5000,
        distanceFilter: settings?.distanceFilter || 10,
        showLocationDialog: true,
        forceRequestLocation: true,
      };

      Geolocation.getCurrentPosition(
        (position) => {
          const locationData: LocationData = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
        altitude: position.coords.altitude || undefined,
        heading: position.coords.heading || undefined,
        speed: position.coords.speed || undefined,
            timestamp: position.timestamp,
          };
          resolve(locationData);
        },
        (error) => {
          const locationError: LocationError = {
            code: error.code,
            message: error.message,
          };
          reject(locationError);
        },
        options
      );
    });
  }

  /**
   * Start location watching
   */
  public async startWatchingPosition(
    onLocation: (location: LocationData) => void,
    onError: (error: LocationError) => void
  ): Promise<void> {
    if (this.watchId !== null) {
      console.log('Location listening already active');
      return;
    }

    const settings = await this.settingsService.getCurrentSettings();
    
    const options = {
      enableHighAccuracy: true,
      timeout: 30000,
      maximumAge: 5000,
      distanceFilter: settings?.distanceFilter || 10,
      showLocationDialog: true,
      forceRequestLocation: true,
    };

    this.watchId = Geolocation.watchPosition(
      (position) => {
        const locationData: LocationData = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        altitude: position.coords.altitude || undefined,
        heading: position.coords.heading || undefined,
        speed: position.coords.speed || undefined,
          timestamp: position.timestamp,
        };
        onLocation(locationData);
      },
      (error) => {
        const locationError: LocationError = {
          code: error.code,
          message: error.message,
        };
        onError(locationError);
      },
      options
    );

    console.log('Location watching started, watchId:', this.watchId);
  }

  /**
   * Stop location listening
   */
  public stopWatchingPosition(): void {
    if (this.watchId !== null) {
      Geolocation.clearWatch(this.watchId);
      console.log('Location watching stopped, watchId:', this.watchId);
      this.watchId = null;
    }
  }

  /**
   * Is location listening active?
   */
  public isWatching(): boolean {
    return this.watchId !== null;
  }
}