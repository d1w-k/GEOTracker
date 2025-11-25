// 📄 PermissionService.ts — Comprehensive permission management service for location and notification permissions.

import { Platform } from 'react-native';
import { request, check, PERMISSIONS, RESULTS, openSettings } from 'react-native-permissions';
import notifee from '@notifee/react-native';

export interface PermissionStatus {
  granted: boolean;
  denied: boolean;
  blocked: boolean;
  unavailable: boolean;
}

export interface PermissionResult {
  locationAlways: PermissionStatus;
  locationWhenInUse: PermissionStatus;
  notification: PermissionStatus;
  backgroundAppRefresh?: any; // Background App Refresh status for iOS
  allGranted: boolean;
}

export interface PermissionError {
  code: string;
  message: string;
}

/**
 * Service for managing device permissions including location and notification permissions.
 * Provides cross-platform permission checking, requesting, and error handling.
 */
export class PermissionService {
  private static instance: PermissionService;

  private constructor() {}

  public static getInstance(): PermissionService {
    if (!PermissionService.instance) {
      PermissionService.instance = new PermissionService();
    }
    return PermissionService.instance;
  }

  /**
   * Check all permissions
   */
  public async checkAllPermissions(): Promise<PermissionResult> {
    try {
      const [locationWhenInUse, locationAlways, notification] = await Promise.all([
        this.checkLocationWhenInUsePermission(),
        this.checkLocationAlwaysPermission(),
        this.checkNotificationPermission(),
      ]);

      // Add Background App Refresh check for iOS
      let backgroundAppRefresh = null;
      if (Platform.OS === 'ios') {
        try {
          backgroundAppRefresh = await this.checkBackgroundAppRefreshStatus();
        } catch (error) {
          console.warn('⚠️ Background App Refresh check error:', error);
        }
      }

      const allGranted = locationWhenInUse.granted && locationAlways.granted && notification.granted && 
        (Platform.OS === 'android' || (backgroundAppRefresh?.isAvailable ?? true));

      return {
        locationWhenInUse,
        locationAlways,
        notification,
        backgroundAppRefresh, // Added field for iOS
        allGranted,
      };
    } catch (error) {
      console.error('Permission check error:', error);
      return {
        locationWhenInUse: { granted: false, denied: true, blocked: false, unavailable: false },
        locationAlways: { granted: false, denied: true, blocked: false, unavailable: false },
        notification: { granted: false, denied: true, blocked: false, unavailable: false },
        backgroundAppRefresh: null,
        allGranted: false,
      };
    }
  }

  /**
   * Check location permission (When In Use)
   */
  public async checkLocationWhenInUsePermission(): Promise<PermissionStatus> {
    try {
      const permission = Platform.OS === 'ios' 
        ? PERMISSIONS.IOS.LOCATION_WHEN_IN_USE 
        : PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;

      const result = await check(permission);
      return this.mapPermissionResult(result);
    } catch (error) {
      console.error('Location permission check error:', error);
      return { granted: false, denied: true, blocked: false, unavailable: false };
    }
  }

  /**
   * Konum izni (Always) kontrol et
   */
  public async checkLocationAlwaysPermission(): Promise<PermissionStatus> {
    try {
      const permission = Platform.OS === 'ios' 
        ? PERMISSIONS.IOS.LOCATION_ALWAYS 
        : PERMISSIONS.ANDROID.ACCESS_BACKGROUND_LOCATION;

      const result = await check(permission);
      return this.mapPermissionResult(result);
    } catch (error) {
      console.error('Background location permission check error:', error);
      return { granted: false, denied: true, blocked: false, unavailable: false };
    }
  }

  /**
   * Bildirim izni kontrol et
   */
  public async checkNotificationPermission(): Promise<PermissionStatus> {
    try {
      if (Platform.OS === 'ios') {
        const settings = await notifee.getNotificationSettings();
        const isGranted = settings.authorizationStatus === 1;
        return {
          granted: isGranted,
          denied: !isGranted,
          blocked: false,
          unavailable: false,
        };
      } else {
        // For Android - POST_NOTIFICATIONS check for Android 13+
            try {
              const androidVersion = Platform.Version;
              console.log('🤖 Android version:', androidVersion);

              if (typeof androidVersion === 'number' && androidVersion >= 33) {
                // POST_NOTIFICATIONS check for Android 13+
                const permission = 'android.permission.POST_NOTIFICATIONS' as any;
                if (permission) {
                  const result = await check(permission);
                  console.log('📱 POST_NOTIFICATIONS check result:', result);
                  return this.mapPermissionResult(result);
                }
              }
          
          // For Android 12 and below, assume granted by default
          console.log('📱 Android 12 and below, notification permission granted by default');
          return { granted: true, denied: false, blocked: false, unavailable: false };
        } catch {
          console.log('⚠️ Notification permission could not be checked, assuming granted by default');
          return { granted: true, denied: false, blocked: false, unavailable: false };
        }
      }
    } catch (error) {
      console.error('Notification permission check error:', error);
      return { granted: false, denied: true, blocked: false, unavailable: false };
    }
  }

  /**
   * Konum izni (When In Use) iste
   */
  public async requestLocationWhenInUsePermission(): Promise<PermissionStatus> {
    try {
      const permission = Platform.OS === 'ios' 
        ? PERMISSIONS.IOS.LOCATION_WHEN_IN_USE 
        : PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;

      // Activity check on Android
      if (Platform.OS === 'android') {
        const currentStatus = await check(permission);
        
        if (currentStatus === RESULTS.GRANTED) {
          console.log('✅ Android location permission already granted');
          return { granted: true, denied: false, blocked: false, unavailable: false };
        }
        
        if (currentStatus === RESULTS.DENIED) {
          console.log('📱 Android location permission denied, requesting...');
          const result = await request(permission);
          console.log('Location permission request result:', result);
          return this.mapPermissionResult(result);
        }
        
        // In UNAVAILABLE or BLOCKED status
        return this.mapPermissionResult(currentStatus);
      } else {
        // Normal flow for iOS
        const result = await request(permission);
        console.log('Location permission request result:', result);
        
        // If permission is granted, check immediately
        if (result === 'granted') {
          console.log('✅ Location permission granted, verifying...');
          // Check again after a short wait
          await new Promise<void>(resolve => setTimeout(resolve, 500));
          const verifyResult = await check(permission);
          console.log('🔍 Location permission verification:', verifyResult);
          return this.mapPermissionResult(verifyResult);
        }
        
        return this.mapPermissionResult(result);
      }
    } catch (error) {
      console.error('Location permission request error:', error);
      return { granted: false, denied: true, blocked: false, unavailable: false };
    }
  }

  /**
   * Konum izni (Always) iste
   */
  public async requestLocationAlwaysPermission(): Promise<PermissionStatus> {
    try {
      const permission = Platform.OS === 'ios' 
        ? PERMISSIONS.IOS.LOCATION_ALWAYS 
        : PERMISSIONS.ANDROID.ACCESS_BACKGROUND_LOCATION;

      // Activity check on Android
      if (Platform.OS === 'android') {
        const { check, request, RESULTS } = await import('react-native-permissions');
        const currentStatus = await check(permission);
        
        if (currentStatus === RESULTS.GRANTED) {
          console.log('✅ Android background location permission already granted');
          return { granted: true, denied: false, blocked: false, unavailable: false };
        }
        
        if (currentStatus === RESULTS.DENIED) {
          console.log('📱 Android background location permission denied, requesting...');
          const result = await request(permission);
          console.log('Background location permission request result:', result);
          return this.mapPermissionResult(result);
        }
        
        // In UNAVAILABLE or BLOCKED status
        return this.mapPermissionResult(currentStatus);
      } else {
        // Normal flow for iOS
        const result = await request(permission);
        console.log('Background location permission request result:', result);
        
        // If permission is granted, check immediately
        if (result === 'granted') {
          console.log('✅ Background location permission granted, verifying...');
          // Check again after a short wait
          await new Promise<void>(resolve => setTimeout(resolve, 500));
          const verifyResult = await check(permission);
          console.log('🔍 Background location permission verification:', verifyResult);
          return this.mapPermissionResult(verifyResult);
        }
        
        return this.mapPermissionResult(result);
      }
    } catch (error) {
      console.error('Background location permission request error:', error);
      return { granted: false, denied: true, blocked: false, unavailable: false };
    }
  }

  /**
   * Bildirim izni iste
   */
  public async requestNotificationPermission(): Promise<PermissionStatus> {
    try {
      if (Platform.OS === 'ios') {
        const settings = await notifee.requestPermission();
        const isGranted = settings.authorizationStatus === 1;
        console.log('iOS bildirim izni isteme sonucu:', isGranted);
        return {
          granted: isGranted,
          denied: !isGranted,
          blocked: false,
          unavailable: false,
        };
      } else {
        // Simple request for Android
        const permission = 'android.permission.POST_NOTIFICATIONS' as any;
        const result = await request(permission);
        console.log('Android notification permission request result:', result);
        return this.mapPermissionResult(result);
      }
    } catch (error) {
      console.error('Notification permission request error:', error);
      return { granted: false, denied: true, blocked: false, unavailable: false };
    }
  }

  /**
   * Open settings
   */
  public async openSettings(): Promise<void> {
    try {
      await openSettings();
    } catch (error) {
      console.error('Open settings error:', error);
    }
  }

  /**
   * iOS Background App Refresh durumunu kontrol et
   */
  public async checkBackgroundAppRefreshStatus(): Promise<any> {
    try {
      if (Platform.OS !== 'ios') {
        return { isAvailable: true, canRequest: false, status: 'not_ios' };
      }

      const { NativeModules } = require('react-native');
      if (!NativeModules.LocationServiceModule) {
        console.warn('⚠️ LocationServiceModule not available, using fallback');
        return { isAvailable: false, canRequest: false, status: 'module_not_found', message: 'LocationServiceModule not available' };
      }

      // Check if method exists
      if (typeof NativeModules.LocationServiceModule.checkBackgroundAppRefreshStatus !== 'function') {
        console.warn('⚠️ checkBackgroundAppRefreshStatus method not available, using fallback');
        return { isAvailable: false, canRequest: false, status: 'method_not_found', message: 'checkBackgroundAppRefreshStatus method not available' };
      }

      const result = await NativeModules.LocationServiceModule.checkBackgroundAppRefreshStatus();
      console.log('🍎 Background App Refresh status:', result);
      return result;
    } catch (error) {
      console.error('❌ Background App Refresh check error:', error);
      return { 
        isAvailable: false, 
        canRequest: false, 
        status: 'error', 
        message: error?.message || 'Unknown error' 
      };
    }
  }

  /**
   * Redirect to settings for iOS Background App Refresh
   */
  public async openBackgroundAppRefreshSettings(): Promise<void> {
    try {
      if (Platform.OS !== 'ios') {
        console.log('🤖 Android: Background App Refresh not applicable');
        return;
      }

      const { NativeModules } = require('react-native');
      if (!NativeModules.LocationServiceModule) {
        console.warn('⚠️ LocationServiceModule not available, using fallback');
        // Fallback: Redirect to general settings
        const { Linking } = require('react-native');
        await Linking.openURL('app-settings:');
        return;
      }

      // Check if method exists
      if (typeof NativeModules.LocationServiceModule.openBackgroundAppRefreshSettings !== 'function') {
        console.warn('⚠️ openBackgroundAppRefreshSettings method not available, using fallback');
        // Fallback: Redirect to general settings
        const { Linking } = require('react-native');
        await Linking.openURL('app-settings:');
        return;
      }

      const result = await NativeModules.LocationServiceModule.openBackgroundAppRefreshSettings();
      console.log('🍎 Background App Refresh settings opened:', result);
    } catch (error) {
      console.error('❌ Background App Refresh settings open error:', error);
      // Fallback: Redirect to general settings
      try {
        const { Linking } = require('react-native');
        await Linking.openURL('app-settings:');
      } catch (fallbackError) {
        console.error('❌ Fallback settings open error:', fallbackError);
      }
    }
  }

  /**
   * Request all permissions
   */
  public async requestAllPermissions(): Promise<PermissionResult> {
    try {
      console.log('🔄 Requesting all permissions...');
      const [locationWhenInUse, locationAlways, notification] = await Promise.all([
        this.requestLocationWhenInUsePermission(),
        this.requestLocationAlwaysPermission(),
        this.requestNotificationPermission(),
      ]);

      const allGranted = locationWhenInUse.granted && locationAlways.granted && notification.granted;

      console.log('✅ Permission request completed:', { allGranted });

      return {
        locationWhenInUse,
        locationAlways,
        notification,
        allGranted,
      };
    } catch (error) {
      console.error('❌ Permission request error:', error);
      return {
        locationWhenInUse: { granted: false, denied: true, blocked: false, unavailable: false },
        locationAlways: { granted: false, denied: true, blocked: false, unavailable: false },
        notification: { granted: false, denied: true, blocked: false, unavailable: false },
        allGranted: false,
      };
    }
  }

  /**
   * Create permission error
   */
  public createPermissionError(permissions: PermissionResult): PermissionError | null {
    if (permissions.allGranted) {
      return null;
    }

    const missingPermissions: string[] = [];

    if (!permissions.locationWhenInUse.granted) {
      missingPermissions.push('Location (When In Use)');
    }

    if (!permissions.locationAlways.granted) {
      missingPermissions.push('Location (Always)');
    }

    if (!permissions.notification.granted) {
      missingPermissions.push('Notification');
    }

    return {
      code: 'PERMISSIONS_NOT_GRANTED',
      message: `Missing permissions: ${missingPermissions.join(', ')}`,
    };
  }

  /**
   * Belirli bir izni iste
   */
  public async retrySpecificPermission(permissionType: 'locationWhenInUse' | 'locationAlways' | 'notification'): Promise<boolean> {
    try {
      let result: PermissionStatus;
      
      switch (permissionType) {
        case 'locationWhenInUse':
          result = await this.requestLocationWhenInUsePermission();
          break;
        case 'locationAlways':
          result = await this.requestLocationAlwaysPermission();
          break;
        case 'notification':
          result = await this.requestNotificationPermission();
          break;
        default:
          return false;
      }
      
      return result.granted;
    } catch (error) {
      console.error('Retry specific permission error:', error);
      return false;
    }
  }

  /**
   * Map permission result
   */
  private mapPermissionResult(result: string): PermissionStatus {
    return {
      granted: result === RESULTS.GRANTED,
      denied: result === RESULTS.DENIED,
      blocked: result === RESULTS.BLOCKED,
      unavailable: result === RESULTS.UNAVAILABLE,
    };
  }
}