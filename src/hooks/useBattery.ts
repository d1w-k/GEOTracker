// 📄 useBattery.ts — Hook for monitoring battery status, power modes, and battery optimization.

import { useState, useEffect, useCallback, useRef } from 'react';
import { Platform } from 'react-native';
import { BatteryService, BatteryInfo, PowerMode } from '../services/BatteryService';

export interface UseBatteryReturn {
  batteryInfo: BatteryInfo | null;
  currentPowerMode: PowerMode | null;
  powerModes: PowerMode[];
  loading: boolean;
  error: string | null;
  refreshBatteryInfo: () => Promise<void>;
  setPowerMode: (modeId: string) => Promise<void>;
  getPowerSavingTips: () => string[];
  isMonitoring: boolean;
  startMonitoring: (intervalMs?: number) => void;
  stopMonitoring: () => void;
}

/**
 * Hook for monitoring battery status, power modes, and providing battery optimization features.
 * Supports real-time monitoring and power mode management.
 */
export const useBattery = (): UseBatteryReturn => {
  const [batteryInfo, setBatteryInfo] = useState<BatteryInfo | null>(null);
  const [currentPowerMode, setCurrentPowerMode] = useState<PowerMode | null>(null);
  const [powerModes, setPowerModes] = useState<PowerMode[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isMonitoring, setIsMonitoring] = useState(false);
  
  const batteryService = useRef(BatteryService.getInstance());
  const isMounted = useRef(true);
  const monitoringInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  /**
   * Handles battery information updates from the service.
   * Updates component state when new battery data is received.
   */
  const handleBatteryUpdate = useCallback((battery: BatteryInfo) => {
    if (isMounted.current) {
      setBatteryInfo(battery);
    }
  }, []);

  /**
   * Changes the current power mode to the specified mode ID.
   * Updates UI state and handles errors appropriately.
   */
  const setPowerMode = useCallback(async (modeId: string) => {
    if (!isMounted.current) return;
    
    setLoading(true);
    setError(null);
    
    try {
      await batteryService.current.setPowerMode(modeId);
      
      if (isMounted.current) {
        const newMode = powerModes.find(mode => mode.id === modeId);
        if (newMode) {
          setCurrentPowerMode(newMode);
        }
      }
    } catch (err) {
      if (isMounted.current) {
        setError(err instanceof Error ? err.message : 'Power mode could not be changed');
      }
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, [powerModes]);

  /**
   * Handles automatic power mode updates based on battery level.
   * Automatically switches to power saving mode when battery is low.
   */
  const handlePowerModeUpdate = useCallback(async () => {
    if (!batteryInfo || !currentPowerMode) return;
    
    const newMode = powerModes.find(mode => 
      batteryInfo.batteryLevel <= mode.batteryThreshold && 
      mode.id !== currentPowerMode.id
    );
    
    if (newMode) {
      try {
        await setPowerMode(newMode.id);
      } catch (err) {
        console.error('Power mode update error:', err);
      }
    }
  }, [batteryInfo, currentPowerMode, powerModes, setPowerMode]);

  // Stop monitoring
  const stopMonitoring = useCallback(() => {
    if (!isMonitoring) return;
    
    setIsMonitoring(false);
    
    // Remove listeners
    batteryService.current.removeBatteryListener(handleBatteryUpdate);
    
    // Clear interval
    if (monitoringInterval.current) {
      clearInterval(monitoringInterval.current);
      monitoringInterval.current = null;
    }
    
    console.log('Pil izleme durduruldu');
  }, [isMonitoring, handleBatteryUpdate]);

  // Component unmount check
  useEffect(() => {
    return () => {
      isMounted.current = false;
      if (isMonitoring) {
        stopMonitoring();
      }
    };
  }, [isMonitoring, stopMonitoring]);

  // Refresh battery information
  const refreshBatteryInfo = useCallback(async () => {
    if (!isMounted.current) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const [battery, powerMode] = await Promise.all([
        batteryService.current.getBatteryInfo(),
        batteryService.current.getCurrentPowerMode(),
      ]);
      
      if (isMounted.current) {
        setBatteryInfo(battery);
        setCurrentPowerMode(powerMode);
      }
    } catch (err) {
      if (isMounted.current) {
        setError(err instanceof Error ? err.message : 'Battery info could not be obtained');
      }
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, []);

  // Power saving tips
  const getPowerSavingTips = useCallback((): string[] => {
    if (!batteryInfo) return [];
    
    const tips: string[] = [];
    
    if (batteryInfo.batteryLevel < 20) {
      tips.push('Battery level low! Charge the device.');
    }
    
    if (batteryInfo.batteryLevel < 50) {
      tips.push('Enable power saving mode.');
      tips.push('Reduce screen brightness.');
      tips.push('Close unnecessary apps.');
    }
    
    if (batteryInfo.isCharging) {
      tips.push('Device is charging. You can continue normal usage.');
    }
    
    return tips;
  }, [batteryInfo]);

  // Start monitoring
  const startMonitoring = useCallback((intervalMs: number = 30000) => {
    if (isMonitoring) return;
    
    // If there is already an interval, stop it first
    if (monitoringInterval.current !== null) {
      clearInterval(monitoringInterval.current);
      monitoringInterval.current = null;
    }
    
    setIsMonitoring(true);
    
    // Add listeners
    batteryService.current.addBatteryListener(handleBatteryUpdate);
    
    // Start interval - safe interval
    monitoringInterval.current = setInterval(async () => {
      if (isMounted.current) {
        await refreshBatteryInfo();
      }
    }, intervalMs);
    
    console.log(`Battery monitoring started (${intervalMs}ms interval)`);
  }, [isMonitoring, refreshBatteryInfo, handleBatteryUpdate]);

  // Initial data load on component mount
  useEffect(() => {
    const initializeBattery = async () => {
      try {
        // Load power modes
        const modes = batteryService.current.getPowerModes();
        setPowerModes(modes);
        
        // Load saved power mode
        const savedMode = await batteryService.current.loadSavedPowerMode();
        setCurrentPowerMode(savedMode);
        
        // Get battery information
        await refreshBatteryInfo();
      } catch (err) {
        console.error('Battery service initialization error:', err);
        if (isMounted.current) {
          setError('Battery service could not be initialized');
        }
      }
    };
    
    initializeBattery();
  }, [refreshBatteryInfo]);

  // Automatic mode change when battery level changes
  // Causes infinite loop on iOS, only active on Android
  useEffect(() => {
    if (Platform.OS === 'android' && batteryInfo && currentPowerMode) {
      const shouldChangeMode = powerModes.some(mode => 
        batteryInfo!.batteryLevel <= mode.batteryThreshold && 
        mode.id !== currentPowerMode!.id
      );
      
      if (shouldChangeMode) {
        handlePowerModeUpdate();
      }
    }
  }, [batteryInfo, currentPowerMode, powerModes, handlePowerModeUpdate]);

  return {
    batteryInfo,
    currentPowerMode,
    powerModes,
    loading,
    error,
    refreshBatteryInfo,
    setPowerMode,
    getPowerSavingTips,
    isMonitoring,
    startMonitoring,
    stopMonitoring,
  };
};