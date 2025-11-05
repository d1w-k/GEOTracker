// 📄 useLocationSettings.ts — Hook for managing location settings with presets and validation.

import { useState, useEffect, useCallback, useRef } from 'react';
import { 
  LocationSettingsService, 
  LocationSettings, 
  LocationPreset 
} from '../services/LocationSettingsService';

export interface UseLocationSettingsReturn {
  settings: LocationSettings | null;
  presets: LocationPreset[];
  loading: boolean;
  error: string | null;
  loadSettings: () => Promise<void>;
  saveSettings: (settings: LocationSettings) => Promise<void>;
  updateSetting: <K extends keyof LocationSettings>(
    key: K, 
    value: LocationSettings[K]
  ) => Promise<void>;
  applyPreset: (presetId: string) => Promise<void>;
  resetSettings: () => Promise<void>;
  validateSettings: (settings: LocationSettings) => {isValid: boolean, errors: string[]};
  getLocationIntervalOptions: () => Array<{label: string, value: number}>;
  getNotificationFrequencyOptions: () => Array<{label: string, value: number}>;
  getDistanceFilterOptions: () => Array<{label: string, value: number}>;
}

/**
 * Hook for managing location settings with presets and validation.
 * Provides comprehensive settings management including loading, saving, and applying presets.
 */
export const useLocationSettings = (): UseLocationSettingsReturn => {
  const [settings, setSettings] = useState<LocationSettings | null>(null);
  const [presets, setPresets] = useState<LocationPreset[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const settingsService = useRef(LocationSettingsService.getInstance());
  const isMounted = useRef(true);

  // Component unmount check
  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  /**
   * Loads location settings from the service.
   * Updates component state with current settings and handles errors.
   */
  const loadSettings = useCallback(async () => {
    if (!isMounted.current) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const loadedSettings = await settingsService.current.loadSettings();
      
      if (isMounted.current) {
        setSettings(loadedSettings);
      }
    } catch (err) {
      if (isMounted.current) {
        setError(err instanceof Error ? err.message : 'Settings could not be loaded');
      }
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, []);

  // Save settings
  const saveSettings = useCallback(async (newSettings: LocationSettings) => {
    if (!isMounted.current) return;
    
    setLoading(true);
    setError(null);
    
    try {
      // Validate settings
      const validation = settingsService.current.validateSettings(newSettings);
      if (!validation.isValid) {
        throw new Error(`Invalid settings: ${validation.errors.join(', ')}`);
      }
      
      await settingsService.current.saveSettings(newSettings);
      
      if (isMounted.current) {
        setSettings(newSettings);
      }
    } catch (err) {
      if (isMounted.current) {
        setError(err instanceof Error ? err.message : 'Settings could not be saved');
      }
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, []);

  // Update specific setting
  const updateSetting = useCallback(async <K extends keyof LocationSettings>(
    key: K,
    value: LocationSettings[K]
  ) => {
    if (!isMounted.current) return;
    
    setLoading(true);
    setError(null);
    
    try {
      await settingsService.current.updateSetting(key, value);
      
      // Get updated settings
      const updatedSettings = settingsService.current.getCurrentSettings();
      if (isMounted.current && updatedSettings) {
        setSettings(updatedSettings);
      }
    } catch (err) {
      if (isMounted.current) {
        setError(err instanceof Error ? err.message : 'Setting could not be updated');
      }
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, []);

  // Apply predefined setting
  const applyPreset = useCallback(async (presetId: string) => {
    if (!isMounted.current) return;
    
    setLoading(true);
    setError(null);
    
    try {
      await settingsService.current.applyPreset(presetId);
      
      // Get updated settings
      const updatedSettings = settingsService.current.getCurrentSettings();
      if (isMounted.current && updatedSettings) {
        setSettings(updatedSettings);
      }
    } catch (err) {
      if (isMounted.current) {
        setError(err instanceof Error ? err.message : 'Predefined setting could not be applied');
      }
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, []);

  // Reset settings
  const resetSettings = useCallback(async () => {
    if (!isMounted.current) return;
    
    setLoading(true);
    setError(null);
    
    try {
      await settingsService.current.resetSettings();
      
      // Get updated settings
      const updatedSettings = settingsService.current.getCurrentSettings();
      if (isMounted.current && updatedSettings) {
        setSettings(updatedSettings);
      }
    } catch (err) {
      if (isMounted.current) {
        setError(err instanceof Error ? err.message : 'Settings could not be reset');
      }
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, []);

  // Validate settings
  const validateSettings = useCallback((settingsToValidate: LocationSettings) => {
    return settingsService.current.validateSettings(settingsToValidate);
  }, []);

  // Get options
  const getLocationIntervalOptions = useCallback(() => {
    return settingsService.current.getLocationIntervalOptions();
  }, []);

  const getNotificationFrequencyOptions = useCallback(() => {
    return settingsService.current.getNotificationFrequencyOptions();
  }, []);

  const getDistanceFilterOptions = useCallback(() => {
    return settingsService.current.getDistanceFilterOptions();
  }, []);

  // Settings change listener
  const handleSettingsChange = useCallback((newSettings: LocationSettings) => {
    if (isMounted.current) {
      setSettings(newSettings);
    }
  }, []);

  // Initial data load - only runs when component mounts
  useEffect(() => {
    const initializeSettings = async () => {
      try {
        // Load predefined settings
        const loadedPresets = settingsService.current.getPresets();
        setPresets(loadedPresets);
        
        // Load settings
        await loadSettings();
        
        // Add settings change listener
        settingsService.current.addSettingsListener(handleSettingsChange);
      } catch (err) {
        console.error('Location settings service initialization error:', err);
        if (isMounted.current) {
          setError('Location settings service could not be initialized');
        }
      }
    };
    
    initializeSettings();
    
    // Cleanup - remove listener when component unmounts
    return () => {
      settingsService.current.removeSettingsListener(handleSettingsChange);
    };
  }, []); // Empty dependency array - only runs on mount/unmount

  return {
    settings,
    presets,
    loading,
    error,
    loadSettings,
    saveSettings,
    updateSetting,
    applyPreset,
    resetSettings,
    validateSettings,
    getLocationIntervalOptions,
    getNotificationFrequencyOptions,
    getDistanceFilterOptions,
  };
};
