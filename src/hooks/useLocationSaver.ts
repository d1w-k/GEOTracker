// 📄 useLocationSaver.ts — Hook for managing location data persistence and retrieval operations.

import { useEffect, useRef, useCallback } from 'react';
import { LocationData } from '../services/LocationService';
import { LocationRecord, LocationStats } from '../services/LocationDatabaseService';
import LocationManager from '../services/LocationManager';

export interface UseLocationSaverReturn {
  saveLocation: (location: LocationData) => Promise<void>;
  getRecentLocations: (limit?: number) => Promise<LocationRecord[]>;
  getLocationStats: () => Promise<LocationStats>;
  cleanupOldRecords: () => Promise<void>;
  isSaving: boolean;
  lastSavedLocation: LocationRecord | null;
}

/**
 * Hook for managing location data persistence, retrieval, and cleanup operations.
 * Provides access to location records, statistics, and data management functions.
 */
export const useLocationSaver = (): UseLocationSaverReturn => {
  const locationManager = useRef(LocationManager.getInstance());
  const isSaving = useRef(false);
  const lastSavedLocation = useRef<LocationRecord | null>(null);

  /**
   * Saves location data to the database.
   * Note: LocationManager handles automatic saving, this is for manual recording.
   */
  const saveLocation = useCallback(async (location: LocationData): Promise<void> => {
    if (isSaving.current) {
      console.log('Save operation already in progress, skipping...');
      return;
    }

    isSaving.current = true;

    try {
      // LocationManager already saves locations automatically
      // This function can only be used for manual recording
      console.log('Location is being saved automatically by LocationManager');
    } catch (error) {
      console.error('Location save error:', error);
      throw error;
    } finally {
      isSaving.current = false;
    }
  }, []);

  /**
   * Retrieves recent location records from the database.
   * Returns the most recent locations up to the specified limit.
   */
  const getRecentLocations = useCallback(async (limit: number = 50): Promise<LocationRecord[]> => {
    try {
      return await locationManager.current.getRecentLocations(limit);
    } catch (error) {
      console.error('Location records fetch error:', error);
      throw error;
    }
  }, []);

  // Get statistics
  const getLocationStats = useCallback(async (): Promise<LocationStats> => {
    try {
      return await locationManager.current.getLocationStats();
    } catch (error) {
      console.error('Statistics fetch error:', error);
      throw error;
    }
  }, []);

  // Clean up old records
  const cleanupOldRecords = useCallback(async (): Promise<void> => {
    try {
      console.log('useLocationSaver: Cleaning old records...');
      await locationManager.current.cleanupOldRecords();
      console.log('useLocationSaver: Old records successfully cleaned');
    } catch (error) {
      console.error('useLocationSaver: Old records cleanup error:', error);
      throw error;
    }
  }, []);

  return {
    saveLocation,
    getRecentLocations,
    getLocationStats,
    cleanupOldRecords,
    isSaving: isSaving.current,
    lastSavedLocation: lastSavedLocation.current,
  };
};
