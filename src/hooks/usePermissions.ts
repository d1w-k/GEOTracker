// 📄 usePermissions.ts — Hook for managing device permissions with retry functionality and error handling.

import { useState, useEffect, useCallback, useRef } from 'react';
import { PermissionService, PermissionResult, PermissionError } from '../services/PermissionService';

export interface UsePermissionsReturn {
  permissions: PermissionResult | null;
  error: PermissionError | null;
  loading: boolean;
  checking: boolean;
  requestPermissions: () => Promise<void>;
  checkPermissions: () => Promise<void>;
  retryPermissions: () => Promise<void>;
  retrySpecificPermission: (permissionType: 'locationWhenInUse' | 'locationAlways' | 'notification') => Promise<boolean>;
  openSettings: () => Promise<void>;
}

/**
 * Hook for managing device permissions including location and notification permissions.
 * Provides permission checking, requesting, and retry functionality with error handling.
 */
export const usePermissions = (): UsePermissionsReturn => {
  const [permissions, setPermissions] = useState<PermissionResult | null>(null);
  const [error, setError] = useState<PermissionError | null>(null);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);

  const permissionService = useRef(PermissionService.getInstance());
  const isMounted = useRef(true);

  // Component unmount check
  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  /**
   * Checks current permission status for all required permissions.
   * Updates component state with permission results and handles errors.
   */
  const checkPermissions = useCallback(async () => {
    if (checking) return;

    setChecking(true);
    setError(null);

    try {
      console.log('🔍 Checking permissions...');
      const result = await permissionService.current.checkAllPermissions();
      
      if (isMounted.current) {
        setPermissions(result);
        
        // Create error if exists
        const permissionError = permissionService.current.createPermissionError(result);
        if (permissionError) {
          setError(permissionError);
        }
        
        console.log('✅ Permission check completed:', {
          allGranted: result.allGranted,
          locationWhenInUse: result.locationWhenInUse.granted,
          locationAlways: result.locationAlways.granted,
          notification: result.notification.granted
        });
      }
    } catch (err) {
      console.error('❌ Permission check error:', err);
      if (isMounted.current) {
        setError({
          code: 'PERMISSION_CHECK_ERROR',
          message: 'An error occurred while checking permissions',
        });
      }
    } finally {
      if (isMounted.current) {
        setChecking(false);
      }
    }
  }, [checking]);

  // Request permissions
  const requestPermissions = useCallback(async () => {
    if (loading) return;

    setLoading(true);
    setError(null);

    try {
      console.log('🔐 Requesting permissions...');
      const result = await permissionService.current.requestAllPermissions();
      
      if (isMounted.current) {
        setPermissions(result);
        
        // Create error if exists
        const permissionError = permissionService.current.createPermissionError(result);
        if (permissionError) {
          setError(permissionError);
        }
        
        console.log('✅ Permission request completed:', {
          allGranted: result.allGranted,
          locationWhenInUse: result.locationWhenInUse.granted,
          locationAlways: result.locationAlways.granted,
          notification: result.notification.granted
        });
      }
    } catch (err) {
      console.error('❌ Permission request error:', err);
      if (isMounted.current) {
        setError({
          code: 'PERMISSION_REQUEST_ERROR',
          message: 'An error occurred while requesting permissions',
        });
      }
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, [loading]);

  // Retry permissions
  const retryPermissions = useCallback(async () => {
    console.log('🔄 Retrying permissions...');
    
    // First check
    if (!checking) {
      await checkPermissions();
    }
    
    // If permissions are still not granted, request them
    if (permissions && !permissions.allGranted) {
      await requestPermissions();
    }
  }, [checking, requestPermissions, permissions, checkPermissions]);

  // Request a specific permission again
  const retrySpecificPermission = useCallback(async (permissionType: 'locationWhenInUse' | 'locationAlways' | 'notification'): Promise<boolean> => {
    if (loading) return false;

    setLoading(true);
    
    try {
      console.log(`🔐 Requesting ${permissionType} permission again...`);
      const success = await permissionService.current.retrySpecificPermission(permissionType);
      
      if (success && isMounted.current) {
        console.log(`✅ ${permissionType} permission successfully granted`);
        // Permission granted, check all permissions again
        await checkPermissions();
      } else {
        console.log(`❌ ${permissionType} permission not granted`);
      }
      
      return success;
    } catch (err) {
      console.error(`❌ ${permissionType} permission retry error:`, err);
      return false;
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, [loading, checkPermissions]);

  // Go to settings
  const openSettings = useCallback(async () => {
    try {
      console.log('⚙️ Opening settings...');
      await permissionService.current.openSettings();
    } catch (err) {
      console.error('❌ Settings open error:', err);
    }
  }, []);

  return {
    permissions,
    error,
    loading,
    checking,
    requestPermissions,
    checkPermissions,
    retryPermissions,
    retrySpecificPermission,
    openSettings,
  };
};