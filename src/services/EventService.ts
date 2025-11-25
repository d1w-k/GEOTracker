// 📄 EventService.ts — Service for managing event participation, validation, and tracking functionality.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiService } from './ApiService';
import { AuthService } from './AuthService';
import { 
  EventInfo, 
  EventStatus, 
  EventValidationResponse,
  EVENT_STORAGE_KEYS,
  EventValidationState,
  EventJoinState
} from '../types/EventTypes';

/**
 * Service for managing event participation, validation, and tracking functionality.
 * Handles event code validation, local storage, and event status management.
 */
export class EventService {
  private static instance: EventService;
  private currentEvent: EventInfo | null = null;
  private validationState: EventValidationState = 'idle';
  private joinState: EventJoinState = 'not_joined';

  // Services
  private apiService: ApiService;
  private authService: AuthService;

  // Event listeners
  private eventListeners: ((event: EventInfo | null) => void)[] = [];
  private statusListeners: ((status: EventStatus) => void)[] = [];

  private constructor() {
    this.apiService = ApiService.getInstance();
    this.authService = AuthService.getInstance();
  }

  public static getInstance(): EventService {
    if (!EventService.instance) {
      EventService.instance = new EventService();
    }
    return EventService.instance;
  }

  /**
   * Initialize service - load saved event information
   */
  public async initialize(): Promise<void> {
    try {
      console.log('🚀 EventService initializing...');
      
      // Load saved event information
      await this.loadSavedEvent();
      
      console.log('✅ EventService initialized');
    } catch (error) {
      console.error('❌ EventService initialization error:', error);
      throw error;
    }
  }


  /**
   * Leave event
   * @param clearLocationData - If true, clears all location data from database
   */
  public async leaveEvent(clearLocationData: boolean = false): Promise<boolean> {
    try {
      console.log('👋 Leaving event...', { clearLocationData });
      
      // Logout with AuthService (clears auth tokens from AsyncStorage)
      await this.authService.logout();
      
      // Clear event info from AsyncStorage
      await this.clearEventInfo();
      
      // Clear location data from database if requested
      if (clearLocationData) {
        try {
          const { DatabaseService } = await import('./DatabaseService');
          const databaseService = DatabaseService.getInstance();
          await databaseService.clearAllLocations();
          console.log('🧹 Location data cleared from database');
        } catch (dbError) {
          console.error('❌ Database clear error:', dbError);
          // Continue even if database clear fails
        }
      }
      
      // Clear current event
      this.currentEvent = null;
      this.joinState = 'not_joined';
      this.validationState = 'idle';

      // Notify event listeners
      this.notifyEventChange(null);
      this.notifyStatusChange();

      console.log('✅ Left event');
      return true;
    } catch (error) {
      console.error('❌ Event leave error:', error);
      return false;
    }
  }

  /**
   * Get current event status
   */
  public getEventStatus(): EventStatus {
    const isJoined = this.currentEvent !== null;
    const isActive = isJoined && this.currentEvent?.isActive === true;
    const canTrack = isActive && this.joinState === 'joined';

    return {
      isJoined,
      isActive,
      canTrack,
      eventInfo: this.currentEvent || undefined,
    };
  }

  /**
   * Get event information
   */
  public getCurrentEvent(): EventInfo | null {
    return this.currentEvent;
  }

  /**
   * Get current event code
   */
  public getCurrentEventCode(): string | null {
    return this.currentEvent?.eventCode || null;
  }

  /**
   * Check if joined to event
   */
  public isJoinedToEvent(): boolean {
    return this.currentEvent !== null;
  }

  /**
   * Check if event is active
   */
  public isEventActive(): boolean {
    return this.currentEvent?.isActive === true;
  }

  /**
   * Check event code format
   */
  private isValidCodeFormat(code: string): boolean {
    // Event code format: 6-8 characters, alphanumeric
    const codeRegex = /^[A-Z0-9]{6,8}$/;
    return codeRegex.test(code.toUpperCase());
  }


  /**
   * Save event information to local storage
   */
  private async saveEventInfo(eventInfo: EventInfo): Promise<void> {
    try {
      await AsyncStorage.setItem(EVENT_STORAGE_KEYS.EVENT_INFO, JSON.stringify(eventInfo));
      console.log('💾 Event information saved');
    } catch (error) {
      console.error('❌ Event information save error:', error);
      throw error;
    }
  }

  /**
   * Load saved event information
   */
  private async loadSavedEvent(): Promise<void> {
    try {
      const savedEvent = await AsyncStorage.getItem(EVENT_STORAGE_KEYS.EVENT_INFO);
      if (savedEvent) {
        this.currentEvent = JSON.parse(savedEvent);
        this.joinState = 'joined';
        console.log('📱 Saved event loaded:', this.currentEvent?.eventName);
      }
    } catch (error) {
      console.error('❌ Saved event load error:', error);
    }
  }

  /**
   * Clear event information
   */
  private async clearEventInfo(): Promise<void> {
    try {
      await AsyncStorage.removeItem(EVENT_STORAGE_KEYS.EVENT_INFO);
      console.log('🧹 Event information cleared');
    } catch (error) {
      console.error('❌ Event information clear error:', error);
    }
  }

  /**
   * Add event listener
   */
  public addEventListener(listener: (event: EventInfo | null) => void): () => void {
    this.eventListeners.push(listener);
    return () => this.removeEventListener(listener);
  }

  /**
   * Remove event listener
   */
  public removeEventListener(listener: (event: EventInfo | null) => void): void {
    this.eventListeners = this.eventListeners.filter(l => l !== listener);
  }

  /**
   * Add status listener
   */
  public addStatusListener(listener: (status: EventStatus) => void): () => void {
    this.statusListeners.push(listener);
    return () => this.removeStatusListener(listener);
  }

  /**
   * Remove status listener
   */
  public removeStatusListener(listener: (status: EventStatus) => void): void {
    this.statusListeners = this.statusListeners.filter(l => l !== listener);
  }

  /**
   * Notify event change
   */
  private notifyEventChange(event: EventInfo | null): void {
    this.eventListeners.forEach(listener => listener(event));
  }

  /**
   * Notify status change
   */
  private notifyStatusChange(): void {
    const status = this.getEventStatus();
    this.statusListeners.forEach(listener => listener(status));
  }

  /**
   * Get validation state
   */
  public getValidationState(): EventValidationState {
    return this.validationState;
  }

  /**
   * Get join state
   */
  public getJoinState(): EventJoinState {
    return this.joinState;
  }

  /**
   * Virtual Event - Event registration with customer API
   */
  public async joinVirtualEvent(eventCode: string): Promise<EventValidationResponse> {
    try {
      console.log('📝 Virtual Event registration starting...', eventCode);
      
      this.validationState = 'validating';
      this.joinState = 'joining';
      this.notifyStatusChange();

      console.log('🚀 EventService - API call starting:', {
        eventCode: eventCode,
        eventCodeLength: eventCode.length,
        eventCodeType: typeof eventCode,
      });
      
      const response = await this.apiService.registerVirtualEvent(eventCode);
      
      console.log('📥 EventService - API response received:', {
        success: response.success,
        hasData: !!response.data,
        error: response.error,
      });

      if (response.success && response.data) {
        const virtualData = response.data as any;
        
        // Convert Virtual Event data to EventInfo format
        const eventInfo: EventInfo = {
          eventId: virtualData.eventId?.toString() || 'virtual_' + Date.now(),
          trackerId: virtualData.token || 'virtual_tracker', // Use token as trackerId
          eventName: virtualData.eventName || 'Virtual Event',
          participantName: virtualData.participantName || 'Virtual Participant',
          bibNumber: virtualData.bibNumber?.toString() || 'VIRTUAL',
          eventStartTime: virtualData.eventDetails?.startDate || new Date().toISOString(),
          eventEndTime: virtualData.eventDetails?.endDate || new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
          isActive: virtualData.eventDetails?.status === 'live',
          joinedAt: new Date().toISOString(),
          lastSyncAt: new Date().toISOString(),
          eventCode: eventCode, // ← Store original plain text event code
        };

        // Save event
        await this.saveEventInfo(eventInfo);
        this.currentEvent = eventInfo;
        this.validationState = 'valid';
        this.joinState = 'joined';
        this.notifyEventChange(eventInfo);
        this.notifyStatusChange();

        // Save token for Virtual Event (if token comes from API)
        if (virtualData.token) {
          try {
            const tokens = {
              accessToken: virtualData.token,
              refreshToken: virtualData.refreshToken || virtualData.token,
              expiresAt: virtualData.expiresAt || (Date.now() + 24 * 60 * 60 * 1000), // 24 hours
            };
            
            await this.authService.saveTokens(tokens);
            console.log('🔑 Virtual Event token saved');
          } catch (error) {
            console.warn('⚠️ Virtual Event token save error:', error);
          }
        }

        console.log('✅ Virtual Event registration successful:', eventInfo);

        return {
          success: true,
          data: {
            eventId: eventInfo.eventId,
            trackerId: eventInfo.trackerId,
            eventName: eventInfo.eventName,
            participantName: eventInfo.participantName,
            bibNumber: eventInfo.bibNumber,
            eventStartTime: eventInfo.eventStartTime,
            eventEndTime: eventInfo.eventEndTime,
            isActive: eventInfo.isActive,
          }
        };
      } else {
        // Clear state in case of error
        this.validationState = 'error';
        this.joinState = 'error';
        this.currentEvent = null; // ← Clear event
        this.notifyEventChange(null); // ← Notify event change
        this.notifyStatusChange();

        return {
          success: false,
          error: {
            code: 'VIRTUAL_EVENT_ERROR',
            message: response.error?.message || 'Virtual Event registration failed'
          }
        };
      }
    } catch (error) {
      console.error('❌ Virtual Event registration error:', error);
      
      // Clear state in case of error
      this.validationState = 'error';
      this.joinState = 'error';
      this.currentEvent = null; // ← Clear event
      this.notifyEventChange(null); // ← Notify event change
      this.notifyStatusChange();

      return {
        success: false,
        error: {
          code: 'VIRTUAL_EVENT_ERROR',
          message: `Virtual Event error: ${error}`
        }
      };
    }
  }

  /**
   * Clear service
   */
  public destroy(): void {
    this.eventListeners = [];
    this.statusListeners = [];
    this.currentEvent = null;
    this.validationState = 'idle';
    this.joinState = 'not_joined';
    console.log('🧹 EventService cleared');
  }

  /**
   * Send Virtual Event location update
   */
  public async sendVirtualLocationUpdate(
    eventCode: string,
    latitude: number,
    longitude: number,
    accuracy: number
  ): Promise<boolean> {
    try {
      console.log('📍 Sending Virtual Event location update...', {
        eventCode,
        latitude,
        longitude,
        accuracy
      });

      const locationData = {
        eventCode: eventCode,
        latitude: latitude,
        longitude: longitude,
        accuracy: accuracy,
        timestamp: Date.now(),
      };

      console.log('📤 Data to send:', locationData);

      const response = await this.apiService.sendVirtualLocation(locationData);

      if (response.success) {
        console.log('✅ Virtual Event location update successful:', response.data);
        return true;
      } else {
        console.error('❌ Virtual Event location update failed:', response.error);
        return false;
      }
    } catch (error) {
      console.error('❌ Virtual Event location update error:', error);
      return false;
    }
  }

  /**
   * Send test Virtual Event location update
   */
  public async testVirtualLocationUpdate(): Promise<boolean> {
    try {
      console.log('🧪 Sending test Virtual Event location update...');
      
      // Test data - London coordinates
      const testEventCode = 'YzJjNGZlYzQtNzVkNy00Mjk3LTg2NzUtODQ3M2VlMWJmMjJhOmY1MmNjYzlmLTg3YmYtNDMxYy1iODM4LTkxYjM1N2JkMzU2Yw==';
      const testLatitude = 51.5072;
      const testLongitude = -0.1276;
      const testAccuracy = 5;
      
      return await this.sendVirtualLocationUpdate(
        testEventCode,
        testLatitude,
        testLongitude,
        testAccuracy
      );
    } catch (error) {
      console.error('❌ Test Virtual Event location update error:', error);
      return false;
    }
  }
}
