// 📄 services/SyncService.ts — Offline data management service with synchronization and retry mechanisms.

/**
 * Sync Service - Offline Data Management
 * 
 * Responsibilities:
 * - Offline data management
 * - Sync queue management
 * - Conflict resolution
 * - Batch upload
 * - Network status tracking
 * 
 * Added as new service without touching existing services.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiService } from './ApiService';
import { AuthService } from './AuthService';
import { DatabaseService } from './DatabaseService';
import { LocationUploadData } from '../types/EventTypes';
import { LocationRecord } from '../types/LocationTypes';

export interface SyncQueueItem {
  id: string;
  type: 'location' | 'event' | 'other';
  data: any;
  timestamp: number;
  retryCount: number;
  maxRetries: number;
}

export interface SyncStatus {
  isOnline: boolean;
  isSyncing: boolean;
  queueSize: number;
  lastSyncTime: number | null;
  failedItems: number;
}

export interface SyncConfig {
  batchSize: number;
  syncInterval: number;
  maxRetries: number;
  retryDelay: number;
}

export class SyncService {
  private static instance: SyncService;
  private apiService: ApiService;
  private authService: AuthService;
  private databaseService: DatabaseService;
  private config: SyncConfig;
  
  // State
  private isOnline: boolean = true;
  private isSyncing: boolean = false;
  private syncQueue: SyncQueueItem[] = [];
  private syncTimer: ReturnType<typeof setInterval> | null = null;
  private networkTimer: ReturnType<typeof setInterval> | null = null;
  private lastSyncTime: number | null = null;
  private failedItems: number = 0;

  // Storage keys
  private readonly STORAGE_KEYS = {
    SYNC_QUEUE: 'sync_queue',
    LAST_SYNC_TIME: 'last_sync_time',
    FAILED_ITEMS: 'failed_items',
  };

  // Event listeners
  private statusListeners: ((status: SyncStatus) => void)[] = [];

  private constructor() {
    this.apiService = ApiService.getInstance();
    this.authService = AuthService.getInstance();
    this.databaseService = DatabaseService.getInstance();
    
    this.config = {
      batchSize: 50,
      syncInterval: 30000, // 30 seconds
      maxRetries: 3,
      retryDelay: 5000, // 5 seconds
    };
  }

  public static getInstance(): SyncService {
    if (!SyncService.instance) {
      SyncService.instance = new SyncService();
    }
    return SyncService.instance;
  }

  /**
   * Start service
   */
  public async start(): Promise<void> {
    return this.initialize();
  }

  /**
   * Start service (old name)
   */
  public async initialize(): Promise<void> {
    try {
      console.log('🚀 Starting SyncService...');
      
      // Start AuthService
      await this.authService.initialize();
      
      // Load saved sync status
      await this.loadSyncState();
      
      // Check network status
      this.isOnline = this.apiService.isNetworkOnline();
      
      // Start sync timer
      this.startSyncTimer();
      
      // Listen to network status
      this.setupNetworkListener();
      
      console.log('✅ SyncService started');
    } catch (error) {
      console.error('❌ SyncService start error:', error);
      throw error;
    }
  }

  /**
   * Add location data to sync queue
   */
  public async queueLocationData(locationRecord: LocationRecord): Promise<void> {
    try {
      const queueItem: SyncQueueItem = {
        id: `loc_${locationRecord.id}`,
        type: 'location',
        data: this.convertLocationRecordToUploadData(locationRecord),
        timestamp: Date.now(),
        retryCount: 0,
        maxRetries: this.config.maxRetries,
      };

      this.syncQueue.push(queueItem);
      await this.saveSyncQueue();
      
      console.log('📝 Location data added to sync queue:', queueItem.id);
      
      // If online, sync immediately
      if (this.isOnline && !this.isSyncing) {
        this.performSync();
      }
      
      this.notifyStatusChange();
    } catch (error) {
      console.error('❌ Location data queue add error:', error);
    }
  }

  /**
   * Add batch location data to sync queue
   */
  public async queueBatchLocationData(locationRecords: LocationRecord[]): Promise<void> {
    try {
      const queueItems: SyncQueueItem[] = locationRecords.map(record => ({
        id: `loc_${record.id}`,
        type: 'location',
        data: this.convertLocationRecordToUploadData(record),
        timestamp: Date.now(),
        retryCount: 0,
        maxRetries: this.config.maxRetries,
      }));

      this.syncQueue.push(...queueItems);
      await this.saveSyncQueue();
      
      console.log('📝 Batch location data added to sync queue:', queueItems.length, 'items');
      
      // If online, sync immediately
      if (this.isOnline && !this.isSyncing) {
        this.performSync();
      }
      
      this.notifyStatusChange();
    } catch (error) {
      console.error('❌ Batch location data queue add error:', error);
    }
  }

  /**
   * Start sync process
   */
  public async performSync(): Promise<void> {
    if (this.isSyncing || !this.isOnline || this.syncQueue.length === 0) {
      console.log('🔄 Sync skipped:', {
        isSyncing: this.isSyncing,
        isOnline: this.isOnline,
        queueLength: this.syncQueue.length
      });
      return;
    }

    this.isSyncing = true;
    this.notifyStatusChange();

    try {
      console.log('🔄 Starting sync process...', {
        queueLength: this.syncQueue.length,
        batchSize: this.config.batchSize,
        isOnline: this.isOnline
      });
      
      // Process in batches
      const batches = this.createBatches(this.syncQueue, this.config.batchSize);
      console.log('📦 Created batch count:', batches.length);
      
      for (let i = 0; i < batches.length; i++) {
        const batch = batches[i];
        console.log(`🔄 Processing batch ${i + 1}/${batches.length}...`, batch.length, 'items');
        await this.processBatch(batch);
      }
      
      this.lastSyncTime = Date.now();
      await this.saveLastSyncTime();
      
      console.log('✅ Sync process completed');
    } catch (error) {
      console.error('❌ Sync process error:', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        queueLength: this.syncQueue.length,
        isOnline: this.isOnline
      });
    } finally {
      this.isSyncing = false;
      this.notifyStatusChange();
    }
  }

  /**
   * Process batch
   */
  private async processBatch(batch: SyncQueueItem[]): Promise<void> {
    try {
      // Group location data
      const locationItems = batch.filter(item => item.type === 'location');
      
      let batchProcessedSuccessfully = true;
      
      if (locationItems.length > 0) {
        const processed = await this.processLocationBatch(locationItems);
        if (!processed) {
          // Batch was not processed (kept in queue), don't remove from queue
          batchProcessedSuccessfully = false;
        }
      }
      
      // Only remove items from queue if batch was processed successfully
      if (batchProcessedSuccessfully) {
        const successfulIds = batch.map(item => item.id);
        this.syncQueue = this.syncQueue.filter(item => !successfulIds.includes(item.id));
        await this.saveSyncQueue();
        console.log('✅ Batch items removed from queue:', successfulIds.length);
      }
      
    } catch (error) {
      console.error('❌ Batch processing error:', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        batchSize: batch.length,
        batchIds: batch.map(item => item.id)
      });
      
      // If auth token error, keep batch in queue, don't increase retry count
      if (error instanceof Error && error.message.includes('Auth token bulunamadı')) {
        console.log('🔄 Auth token error - batch kept in queue, retry count not increased');
        return; // Keep batch in queue, don't increase retry count
      }
      
      // If network error, keep batch in queue, don't increase retry count
      if (error instanceof Error && (
        error.message.includes('Network Error') ||
        error.message.includes('timeout') ||
        error.message.includes('ECONNREFUSED') ||
        error.message.includes('ENOTFOUND')
      )) {
        console.log('🌐 Network error - batch kept in queue, retry count not increased');
        return; // Keep batch in queue, don't increase retry count
      }
      
      // For other errors, increase retry counts and remove items that reached max retries
      const itemsToRemove: string[] = [];
      
      batch.forEach(item => {
        item.retryCount++;
        if (item.retryCount >= item.maxRetries) {
          this.failedItems++;
          itemsToRemove.push(item.id);
          console.log('❌ Item reached max retry count, removing from queue:', item.id);
        }
      });
      
      // Remove items that reached max retries
      if (itemsToRemove.length > 0) {
        this.syncQueue = this.syncQueue.filter(item => !itemsToRemove.includes(item.id));
        console.log('🗑️ Removed failed items from queue:', itemsToRemove.length);
      }
      
      await this.saveSyncQueue();
      await this.saveFailedItems();
    }
  }

  /**
   * Process location batch
   * @returns true if batch was processed successfully, false if kept in queue
   */
  private async processLocationBatch(locationItems: SyncQueueItem[]): Promise<boolean> {
    try {
      console.log('🔄 Processing location batch:', locationItems.length, 'items');
      
      const locationData: LocationUploadData[] = locationItems.map(item => item.data);
      
      // Auth token not required for Virtual Event API
      console.log('🔄 Using Virtual Event API - auth token not required');
      console.log('📤 Data to upload:', {
        count: locationData.length,
        firstItem: locationData[0] ? {
          trackerId: locationData[0].trackerId,
          latitude: locationData[0].latitude,
          longitude: locationData[0].longitude,
          timestamp: locationData[0].timestamp
        } : null
      });
      
      // Get event code
      const eventCode = await this.getCurrentEventCode();
      if (!eventCode) {
        console.log('⚠️ Event code not found - user not joined to any event');
        console.log('📝 Locations will be kept in queue until event is joined');
        console.log('💡 User needs to join an event using event code before locations can be synced');
        
        // Return false to indicate batch was not processed (kept in queue)
        return false;
      }
      
      console.log('✅ Event code found:', eventCode.substring(0, 8) + '...');
      
      // Perform batch upload
      const response = await this.apiService.uploadBatchLocationData(locationData, eventCode);
      
      if (!response.success) {
        const errorMessage = response.error?.message || response.message || 'Upload failed';
        console.error('❌ API upload failed:', {
          success: response.success,
          error: response.error,
          message: response.message,
          errorMessage,
          locationCount: locationData.length
        });
        
        // If partial success (some locations uploaded), handle it
        if (response.message && response.message.includes('Some locations failed')) {
          console.log('⚠️ Partial success - some locations failed to upload');
          console.log('📝 Message:', response.message);
          // For now, keep entire batch in queue for retry
          // TODO: Could implement partial success handling (remove successful ones)
          return false;
        }
        
        // Check if it's a network error
        if (response.error?.code === 'NETWORK_ERROR' || errorMessage.includes('No internet connection')) {
          console.log('🌐 Network error detected - batch kept in queue');
          return false;
        }
        
        throw new Error(errorMessage);
      }
      
      // Mark as synced in database
      const locationIds = locationItems.map(item => item.data.trackerId);
      await this.markLocationsAsSynced(locationIds);
      
      console.log('✅ Location batch successfully uploaded:', locationData.length, 'items');
      
      // Return true to indicate successful processing
      return true;
      
    } catch (error) {
      console.error('❌ Location batch processing error:', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        locationCount: locationItems.length,
        firstLocationId: locationItems[0]?.id
      });
      
      // Auth token error check removed for Virtual Event API
      
      // If network error, keep batch in queue
      if (error instanceof Error && (
        error.message.includes('Network Error') ||
        error.message.includes('timeout') ||
        error.message.includes('ECONNREFUSED') ||
        error.message.includes('ENOTFOUND') ||
        error.message.includes('Network request failed')
      )) {
        console.log('🌐 Network error - batch kept in queue');
        return false; // Keep batch in queue, return false
      }
      
      // If upload failed error, keep batch in queue for retry
      if (error instanceof Error && error.message.includes('Upload failed')) {
        console.log('🔄 Upload failed - batch kept in queue for retry');
        return false; // Keep batch in queue, return false
      }
      
      throw error;
    }
  }

  /**
   * Mark locations as synced
   */
  private async markLocationsAsSynced(locationIds: string[]): Promise<void> {
    try {
      await this.databaseService.markLocationsAsSynced(locationIds);
      console.log('✅ Locations marked as synced in database:', locationIds.length, 'items');
    } catch (error) {
      console.error('❌ Mark locations as synced error:', error);
      throw error;
    }
  }

  /**
   * Convert LocationRecord to LocationUploadData
   */
  private convertLocationRecordToUploadData(record: LocationRecord): LocationUploadData {
    return {
      trackerId: record.id,
      eventId: 'current_event_id', // TODO: Get current event ID
      latitude: record.latitude,
      longitude: record.longitude,
      accuracy: record.accuracy,
      altitude: record.altitude || undefined,
      heading: record.heading || undefined,
      speed: record.speed || undefined,
      timestamp: record.timestamp,
      batteryLevel: record.batteryLevel,
      isCharging: record.isCharging,
    };
  }

  /**
   * Create batches
   */
  private createBatches<T>(items: T[], batchSize: number): T[][] {
    const batches: T[][] = [];
    for (let i = 0; i < items.length; i += batchSize) {
      batches.push(items.slice(i, i + batchSize));
    }
    return batches;
  }

  /**
   * Start sync timer
   */
  private startSyncTimer(): void {
    this.syncTimer = setInterval(() => {
      if (this.isOnline && !this.isSyncing && this.syncQueue.length > 0) {
        this.performSync();
      }
    }, this.config.syncInterval);
    
    console.log('⏰ Sync timer started:', this.config.syncInterval, 'ms');
  }

  /**
   * Listen to network status
   */
  private setupNetworkListener(): void {
    // Clear previous timer
    if (this.networkTimer) {
      clearInterval(this.networkTimer);
    }
    
    // Periodically check network status in ApiService
    this.networkTimer = setInterval(() => {
      const wasOnline = this.isOnline;
      this.isOnline = this.apiService.isNetworkOnline();
      
      // Transition from offline to online
      if (!wasOnline && this.isOnline) {
        console.log('🔄 Network online, starting synchronization...');
        if (this.syncQueue.length > 0 && !this.isSyncing) {
          this.performSync();
        }
      }
      
      // Transition from online to offline
      if (wasOnline && !this.isOnline) {
        console.log('📴 Network offline, stopping synchronization...');
      }
    }, 5000); // Check every 5 seconds
  }

  /**
   * Get sync status
   */
  public getSyncStatus(): SyncStatus {
    return {
      isOnline: this.isOnline,
      isSyncing: this.isSyncing,
      queueSize: this.syncQueue.length,
      lastSyncTime: this.lastSyncTime,
      failedItems: this.failedItems,
    };
  }

  /**
   * Clear sync queue
   */
  public async clearSyncQueue(): Promise<void> {
    try {
      this.syncQueue = [];
      this.failedItems = 0;
      await this.saveSyncQueue();
      await this.saveFailedItems();
      
      console.log('🧹 Sync queue cleared');
      this.notifyStatusChange();
    } catch (error) {
      console.error('❌ Sync queue clear error:', error);
    }
  }

  /**
   * Retry failed items
   */
  public async retryFailedItems(): Promise<void> {
    try {
      const failedItems = this.syncQueue.filter(item => item.retryCount >= item.maxRetries);
      
      if (failedItems.length === 0) {
        console.log('📝 No items to retry');
        return;
      }
      
      // Reset retry counts
      failedItems.forEach(item => {
        item.retryCount = 0;
      });
      
      console.log('🔄 Retrying failed items:', failedItems.length, 'items');
      
      if (this.isOnline && !this.isSyncing) {
        this.performSync();
      }
      
    } catch (error) {
      console.error('❌ Retry failed items error:', error);
    }
  }

  /**
   * Add status listener
   */
  public addStatusListener(listener: (status: SyncStatus) => void): () => void {
    this.statusListeners.push(listener);
    return () => this.removeStatusListener(listener);
  }

  /**
   * Remove status listener
   */
  public removeStatusListener(listener: (status: SyncStatus) => void): void {
    this.statusListeners = this.statusListeners.filter(l => l !== listener);
  }

  /**
   * Notify status change
   */
  private notifyStatusChange(): void {
    const status = this.getSyncStatus();
    this.statusListeners.forEach(listener => listener(status));
  }

  /**
   * Save sync queue
   */
  private async saveSyncQueue(): Promise<void> {
    try {
      await AsyncStorage.setItem(this.STORAGE_KEYS.SYNC_QUEUE, JSON.stringify(this.syncQueue));
    } catch (error) {
      console.error('❌ Sync queue save error:', error);
    }
  }

  /**
   * Load sync queue
   */
  private async loadSyncQueue(): Promise<void> {
    try {
      const saved = await AsyncStorage.getItem(this.STORAGE_KEYS.SYNC_QUEUE);
      if (saved) {
        this.syncQueue = JSON.parse(saved);
        console.log('📱 Sync queue loaded:', this.syncQueue.length, 'items');
      }
    } catch (error) {
      console.error('❌ Sync queue load error:', error);
    }
  }

  /**
   * Save last sync time
   */
  private async saveLastSyncTime(): Promise<void> {
    try {
      await AsyncStorage.setItem(this.STORAGE_KEYS.LAST_SYNC_TIME, this.lastSyncTime!.toString());
    } catch (error) {
      console.error('❌ Save last sync time error:', error);
    }
  }

  /**
   * Load last sync time
   */
  private async loadLastSyncTime(): Promise<void> {
    try {
      const saved = await AsyncStorage.getItem(this.STORAGE_KEYS.LAST_SYNC_TIME);
      if (saved) {
        this.lastSyncTime = parseInt(saved, 10);
      }
    } catch (error) {
      console.error('❌ Load last sync time error:', error);
    }
  }

  /**
   * Save failed items count
   */
  private async saveFailedItems(): Promise<void> {
    try {
      await AsyncStorage.setItem(this.STORAGE_KEYS.FAILED_ITEMS, this.failedItems.toString());
    } catch (error) {
      console.error('❌ Save failed items count error:', error);
    }
  }

  /**
   * Load failed items count
   */
  private async loadFailedItems(): Promise<void> {
    try {
      const saved = await AsyncStorage.getItem(this.STORAGE_KEYS.FAILED_ITEMS);
      if (saved) {
        this.failedItems = parseInt(saved, 10);
      }
    } catch (error) {
      console.error('❌ Load failed items count error:', error);
    }
  }

  /**
   * Load sync state
   */
  private async loadSyncState(): Promise<void> {
    await Promise.all([
      this.loadSyncQueue(),
      this.loadLastSyncTime(),
      this.loadFailedItems(),
    ]);
  }

  /**
   * Get current event code
   */
  private async getCurrentEventCode(): Promise<string | null> {
    try {
      // Get event code from EventService
      const { EventService } = await import('./EventService');
      const eventService = EventService.getInstance();
      return eventService.getCurrentEventCode();
    } catch (error) {
      console.error('❌ Get event code error:', error);
      return null;
    }
  }

  /**
   * Check if user is joined to an event
   */
  public async isJoinedToEvent(): Promise<boolean> {
    try {
      const { EventService } = await import('./EventService');
      const eventService = EventService.getInstance();
      return eventService.isJoinedToEvent();
    } catch (error) {
      console.error('❌ Check event join status error:', error);
      return false;
    }
  }

  /**
   * Get sync status with event information
   */
  public async getDetailedSyncStatus(): Promise<SyncStatus & { isJoinedToEvent: boolean; eventCode: string | null; canSync: boolean }> {
    const baseStatus = this.getSyncStatus();
    const isJoinedToEvent = await this.isJoinedToEvent();
    const eventCode = await this.getCurrentEventCode();
    const canSync = baseStatus.isOnline && isJoinedToEvent && baseStatus.queueSize > 0;
    
    return {
      ...baseStatus,
      isJoinedToEvent,
      eventCode,
      canSync,
    };
  }

  /**
   * Get user-friendly sync status message
   */
  public async getSyncStatusMessage(): Promise<string> {
    const status = await this.getDetailedSyncStatus();
    
    if (!status.isOnline) {
      return 'İnternet bağlantısı yok - konumlar senkronize edilemiyor';
    }
    
    if (!status.isJoinedToEvent) {
      return 'Etkinliğe katılım yapılmamış - konumlar kuyrukta bekliyor';
    }
    
    if (status.isSyncing) {
      return 'Konumlar senkronize ediliyor...';
    }
    
    if (status.queueSize === 0) {
      return 'Tüm konumlar senkronize edildi';
    }
    
    if (status.failedItems > 0) {
      return `${status.queueSize} konum kuyrukta, ${status.failedItems} başarısız`;
    }
    
    return `${status.queueSize} konum senkronize bekliyor`;
  }

  /**
   * Clean up service
   */
  public destroy(): void {
    if (this.syncTimer) {
      clearInterval(this.syncTimer);
      this.syncTimer = null;
    }
    
    if (this.networkTimer) {
      clearInterval(this.networkTimer);
      this.networkTimer = null;
    }
    
    this.statusListeners = [];
    this.syncQueue = [];
    this.isSyncing = false;
    this.lastSyncTime = null;
    this.failedItems = 0;
    
    console.log('🧹 SyncService cleaned up');
  }
}
