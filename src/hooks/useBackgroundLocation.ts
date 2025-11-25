// 📄 useBackgroundLocation.ts — Hook for managing background location tracking with clean and simple interface.

import { useState, useEffect, useCallback, useRef } from 'react';
import { Platform, Alert } from 'react-native';
import { BackgroundLocationService } from '../services/BackgroundLocationService';
import { PermissionService } from '../services/PermissionService';
import { LocationData, LocationError } from '../types/LocationTypes';
import { t } from '../i18n/standalone';

export interface UseBackgroundLocationReturn {
  isRunning: boolean;
  isSupported: boolean;
  startBackgroundTracking: () => Promise<void>;
  stopBackgroundTracking: () => Promise<void>;
  location: LocationData | null;
  error: LocationError | null;
  loading: boolean;
  getCurrentLocation: () => Promise<void>;
  hasPermission: boolean;
  checkPermissions: () => Promise<void>;
  locationCount: number;
}

/**
 * Background Location Hook - Clean and Simple
 * 
 * Responsibilities:
 * - Manage UI state
 * - Communicate with background service
 * - Check permissions
 * - Get one-time location
 */
export const useBackgroundLocation = (): UseBackgroundLocationReturn => {
  // Component state management
  const [isRunning, setIsRunning] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const [location, setLocation] = useState<LocationData | null>(null);
  const [error, setError] = useState<LocationError | null>(null);
  const [loading, setLoading] = useState(false);
  const [hasPermission, setHasPermission] = useState(false);
  const [locationCount, setLocationCount] = useState(0);

  // Service references
  const backgroundService = useRef(BackgroundLocationService.getInstance());
  const permissionService = useRef(PermissionService.getInstance());
  const isMounted = useRef(true);

  // Component cleanup on unmount
  useEffect(() => {
    const currentService = backgroundService.current;
    
    return () => {
      isMounted.current = false;
      // Clear state
      setLocation(null);
      setError(null);
      setLoading(false);
      
      // Clean up service (prevent memory leak)
      try {
        currentService.removeAllListeners();
      } catch (err) {
        console.error('❌ Hook cleanup error:', err);
      }
    };
  }, []);

  // Platform support check
  useEffect(() => {
    const supported = Platform.OS === 'android' || Platform.OS === 'ios';
    if (isMounted.current) {
      setIsSupported(supported);
    }
  }, []);

  // Permission check
  const checkPermissions = useCallback(async () => {
    try {
      console.log('🔐 Starting permission check...');
      const permission = await permissionService.current.checkLocationWhenInUsePermission();
      console.log('🔍 Location permission details:', permission);
      const hasLocationPermission = permission.granted;
      
      if (isMounted.current) {
        setHasPermission(hasLocationPermission);
        console.log('🔐 Permission status:', hasLocationPermission ? 'Granted' : 'Not granted');
      }
    } catch (err) {
      console.error('❌ Permission check error:', err);
      if (isMounted.current) {
        setHasPermission(false);
      }
    }
  }, []);

  // Start permission check
  useEffect(() => {
    checkPermissions();
  }, [checkPermissions]);

  // Check initial status only at app startup
  useEffect(() => {
    const checkInitialStatus = async () => {
      try {
        console.log('🔍 Checking status on app startup...');
        
        // Only check status, do not touch notifications
        const isBackgroundRunning = backgroundService.current.isTrackingActive;
        const currentLocationCount = backgroundService.current.locationCountData;
        
        if (isMounted.current) {
          setIsRunning(isBackgroundRunning);
          setLocationCount(currentLocationCount);
          
          // Get last location if running
          if (isBackgroundRunning) {
            try {
              const lastLocation = await backgroundService.current.getLastLocation();
              if (lastLocation && isMounted.current) {
                setLocation(lastLocation);
                console.log('✅ Last location obtained:', lastLocation);
              }
            } catch (err) {
              console.error('❌ Last location error:', err);
            }
          }
        }
        
        console.log('✅ Status check on app startup completed');
      } catch (err) {
        console.error('❌ Status check error:', err);
      }
    };

    checkInitialStatus();
  }, []);

  // Listen to background service status - Optimized with Event Listener
  useEffect(() => {
    const checkStatus = async () => {
      try {
        const backgroundRunning = backgroundService.current.isTrackingActive;
        const currentCount = backgroundService.current.locationCountData;
        
        console.log('🔍 Hook status check:', { backgroundRunning, currentCount, isMounted: isMounted.current });
        
        if (isMounted.current) {
          setIsRunning(backgroundRunning);
          setLocationCount(currentCount);
          
          if (!backgroundRunning) {
            setLocation(null);
          }
          
          console.log('✅ Hook status updated:', { isRunning: backgroundRunning, locationCount: currentCount });
        }
      } catch (err) {
        console.error('❌ Status check error:', err);
      }
    };

    // Add event listeners
    const statusListener = () => {
      if (isMounted.current) {
        checkStatus().catch(err => console.error('❌ Status check error:', err));
      }
    };

    const locationListener = (newLocation: LocationData) => {
      if (isMounted.current) {
        setLocation(newLocation);
        setLocationCount(backgroundService.current.locationCountData);
      }
    };

    // Capture service reference
    const currentService = backgroundService.current;
    
    // Register listeners
    currentService.addStatusListener(statusListener);
    currentService.addLocationListener(locationListener);

    checkStatus(); // Perform initial status check
    
    // Further reduce polling frequency: 10 seconds → 30 seconds (fallback only)
    const interval = setInterval(checkStatus, 30000);

    return () => {
      clearInterval(interval);
      currentService.removeAllListeners();
    };
  }, []);

  // Get one-time location
  const getCurrentLocation = useCallback(async () => {
    if (!hasPermission) {
      Alert.alert(t('alerts.permissionRequired'), t('alerts.locationPermissionRequired'));
      return;
    }

    setLoading(true);
    setError(null);

    try {
      console.log('🔍 Getting one-time location...');
      
      const currentLocation = await backgroundService.current.getCurrentLocation();
      
      if (isMounted.current) {
        setLocation(currentLocation);
        console.log('✅ One-time location obtained:', currentLocation);
      }
    } catch (err) {
      console.error('❌ One-time location error:', err);
      if (isMounted.current) {
        setError(err as LocationError);
      }
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, [hasPermission]);

  // Start tracking
  const startBackgroundTracking = useCallback(async () => {
    console.log('🚀 startBackgroundTracking called');
    console.log('📊 Mevcut durum:', { isSupported, hasPermission, isRunning });
    
    if (!isSupported) {
      console.log('❌ Device not supported');
      Alert.alert('Not Supported', 'Background location tracking is not supported on this device.');
      return;
    }

    if (!hasPermission) {
      console.log('❌ No permission, redirecting to settings...');
      Alert.alert(
        'Permission Required',
        'Location permission is required for background location tracking. Please enable permissions in settings.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Go to Settings', onPress: () => permissionService.current.openSettings() }
        ]
      );
      return;
    }

    if (isRunning) {
      console.log('⚠️ Tracking already running');
      Alert.alert(t('alerts.alreadyRunning'), t('alerts.trackingAlreadyActive'));
      return;
    }

    console.log('🔄 Starting tracking...');
    setLoading(true);
    setError(null);

    try {
      console.log('📞 Calling backgroundService.startLocationTracking()...');
      await backgroundService.current.startLocationTracking();
      console.log('✅ backgroundService.startLocationTracking() completed');
      
      if (isMounted.current) {
        setIsRunning(true);
        console.log('✅ Location tracking successfully started');
      }
    } catch (err) {
      console.error('❌ Tracking start error:', err);
      if (isMounted.current) {
        setError(err as LocationError);
      }
      
      // Make error message more detailed
      const errorMessage = err instanceof Error ? err.message : 'Location tracking could not be started.';
      
      if (errorMessage.includes('permanently denied')) {
        Alert.alert(
          'Permission Permanently Denied',
          errorMessage,
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Go to Settings', onPress: () => permissionService.current.openSettings() }
          ]
        );
      } else {
        Alert.alert(
          'Error',
          errorMessage,
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Go to Settings', onPress: () => permissionService.current.openSettings() }
          ]
        );
      }
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, [isSupported, hasPermission, isRunning]);

  // Takibi durdur
  const stopBackgroundTracking = useCallback(async () => {
    if (!isRunning) {
      console.log('⚠️ Tracking already stopped');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      console.log('📞 Calling backgroundService.stopLocationTracking()...');
      await backgroundService.current.stopLocationTracking();
      console.log('✅ backgroundService.stopLocationTracking() completed');
      
      if (isMounted.current) {
        setIsRunning(false);
        setLocationCount(0);
        setLocation(null);
        console.log('✅ Location tracking successfully stopped - UI updated');
      }
    } catch (err) {
      console.error('❌ Tracking stop error:', err);
      if (isMounted.current) {
        setError(err as LocationError);
      }
      Alert.alert(t('common.error'), t('alerts.trackingStopFailed'));
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, [isRunning]);

  return {
    isRunning,
    isSupported,
    startBackgroundTracking,
    stopBackgroundTracking,
    location,
    error,
    loading,
    getCurrentLocation,
    hasPermission,
    checkPermissions,
    locationCount,
  };
};