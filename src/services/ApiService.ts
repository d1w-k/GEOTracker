// 📄 ApiService.ts — HTTP client service for API integration with error handling, retry mechanisms, and network monitoring.

import axios, { AxiosInstance, AxiosError } from 'axios';
import NetInfo from '@react-native-community/netinfo';
import { 
  EventValidationResponse, 
  LocationUploadData, 
  UploadResponse,
  EventServiceConfig,
  VirtualEventResponse,
  VirtualLocationRequest,
  VirtualLocationResponse
} from '../types/EventTypes';

export interface ApiError {
  code: string;
  message: string;
  status?: number;
  details?: any;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: ApiError;
}

/**
 * HTTP client service for API integration with comprehensive error handling and retry mechanisms.
 * Provides network monitoring, request/response logging, and automatic retry functionality.
 */
export class ApiService {
  private static instance: ApiService;
  private httpClient: AxiosInstance;
  private config: EventServiceConfig;
  private isOnline: boolean = true;
  private retryQueue: Array<() => Promise<void>> = [];

  private constructor() {
    this.config = {
      apiBaseUrl: 'https://api.geotracks.co.uk/api',
      timeout: 30000, // Increased timeout
      retryAttempts: 3,
      retryDelay: 2000, // Increased retry delay
    };

    console.log('🌐 API Base URL:', this.config.apiBaseUrl);

    // Create HTTP client
    this.httpClient = axios.create({
      baseURL: this.config.apiBaseUrl,
      timeout: this.config.timeout,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      // Better handle network errors
      validateStatus: (status) => status < 500, // Also handle 5xx errors
    });

    // Request interceptor
    this.httpClient.interceptors.request.use(
      (config) => {
        console.log('🌐 API Request:', {
          method: config.method?.toUpperCase(),
          url: config.url,
          baseURL: config.baseURL,
          fullURL: `${config.baseURL}${config.url}`,
          headers: config.headers,
          data: config.data,
          params: config.params,
        });
        
        // Show POST body in detail
        if (config.data) {
          console.log('📤 POST Body (JSON):', JSON.stringify(config.data, null, 2));
        }
        
        return config;
      },
      (error) => {
        console.error('❌ API Request Error:', error);
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.httpClient.interceptors.response.use(
      (response) => {
        console.log('✅ API Response:', {
          status: response.status,
          statusText: response.statusText,
          url: response.config.url,
          fullURL: `${response.config.baseURL}${response.config.url}`,
          headers: response.headers,
          data: response.data,
        });
        return response;
      },
      (error) => {
        console.error('❌ API Response Error:', {
          status: error.response?.status,
          statusText: error.response?.statusText,
          url: error.config?.url,
          fullURL: `${error.config?.baseURL}${error.config?.url}`,
          message: error.message,
          data: error.response?.data,
          headers: error.response?.headers,
        });
        return Promise.reject(error);
      }
    );

    // Listen to network status
    this.setupNetworkListener();
  }

  public static getInstance(): ApiService {
    if (!ApiService.instance) {
      ApiService.instance = new ApiService();
    }
    return ApiService.instance;
  }

  /**
   * Initialize service
   */
  public async initialize(): Promise<void> {
    try {
      console.log('🚀 ApiService initializing...');
      
      // Check network status
      const netInfo = await NetInfo.fetch();
      this.isOnline = netInfo.isConnected ?? false;
      
      console.log('📡 Network status:', this.isOnline ? 'Online' : 'Offline');
      
      // If online, process retry queue
      if (this.isOnline) {
        await this.processRetryQueue();
      }
      
      console.log('✅ ApiService initialized');
    } catch (error) {
      console.error('❌ ApiService initialization error:', error);
      throw error;
    }
  }


  /**
   * Register for Virtual Event
   */
  public async registerVirtualEvent(eventCode: string): Promise<ApiResponse<VirtualEventResponse>> {
    try {
      console.log('📝 Virtual Event registration starting...', eventCode);
      
      const response = await this.httpClient.post('/virtual/register', {
        eventCode: eventCode, // ← Send Base64 encoded string (according to OpenAPI)
      });

      // HTTP status code check
      if (response.status >= 400) {
        console.log('❌ Virtual Event registration failed - HTTP Error:', {
          status: response.status,
          data: response.data,
        });
        
        return {
          success: false,
          error: {
            code: 'HTTP_ERROR',
            message: response.data?.message || 'HTTP Error',
            status: response.status,
            details: response.data,
          }
        };
      }

      console.log('✅ Virtual Event registration successful:', response.data);

      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      console.error('❌ Virtual Event registration error:', error);
      return this.handleApiError(error) as ApiResponse<VirtualEventResponse>;
    }
  }

  /**
   * Send Virtual Event location update
   */
  public async sendVirtualLocation(locationData: VirtualLocationRequest): Promise<ApiResponse<VirtualLocationResponse>> {
    try {
      console.log('📍 Sending Virtual Event location update...', {
        eventCode: locationData.eventCode,
        latitude: locationData.latitude,
        longitude: locationData.longitude,
        accuracy: locationData.accuracy,
        timestamp: locationData.timestamp
      });
      
      const response = await this.httpClient.post('/virtual/location', locationData);

      // HTTP status code check
      if (response.status >= 400) {
        console.log('❌ Virtual Event location update failed - HTTP Error:', {
          status: response.status,
          data: response.data,
        });
        
        return {
          success: false,
          error: {
            code: 'HTTP_ERROR',
            message: response.data?.message || 'HTTP Error',
            status: response.status,
            details: response.data,
          }
        };
      }

      console.log('✅ Virtual Event location update successful:', {
        status: response.status,
        data: response.data
      });

      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      const axiosError = error as any;
      console.error('❌ Virtual Event location update error:', {
        error: error,
        message: axiosError.message,
        response: axiosError.response?.data,
        status: axiosError.response?.status
      });
      return this.handleApiError(error) as ApiResponse<VirtualLocationResponse>;
    }
  }


  /**
   * Upload batch location data - using Virtual Event API
   */
  public async uploadBatchLocationData(locations: LocationUploadData[], eventCode?: string): Promise<UploadResponse> {
    try {
      console.log('📤 Uploading batch location data:', locations.length, 'items');
      
      // Get event code
      const currentEventCode = eventCode || await this.getCurrentEventCode();
      if (!currentEventCode) {
        console.error('❌ Event code not found');
        return {
          success: false,
          message: 'Event code not found',
        };
      }
      
      // Send one by one using Virtual Event API
      const results = [];
      for (const location of locations) {
        try {
          // Convert timestamp to integer (API requires integer)
          const timestamp = Math.floor(location.timestamp);
          
          // Convert timestamp to UTC ISO 8601 format for recordedAt
          const recordedAt = new Date(location.timestamp).toISOString();
          
          // Validate and sanitize speed (must be >= 0, null if invalid)
          let speed: number | null = null;
          if (location.speed !== null && location.speed !== undefined) {
            const speedValue = Number(location.speed);
            if (!isNaN(speedValue) && speedValue >= 0) {
              speed = speedValue;
            }
          }
          
          // Validate and sanitize heading (must be 0-360, null if invalid)
          let heading: number | null = null;
          if (location.heading !== null && location.heading !== undefined) {
            const headingValue = Number(location.heading);
            if (!isNaN(headingValue) && headingValue >= 0 && headingValue <= 360) {
              heading = headingValue;
            }
          }
          
          // Validate and sanitize batteryLevel (must be 0-100, null if invalid)
          let batteryLevel: number | null = null;
          if (location.batteryLevel !== null && location.batteryLevel !== undefined) {
            const batteryValue = Number(location.batteryLevel);
            if (!isNaN(batteryValue) && batteryValue >= 0 && batteryValue <= 100) {
              batteryLevel = batteryValue;
            }
          }
          
          // Validate altitude (can be null)
          const altitude = (location.altitude !== null && location.altitude !== undefined && !isNaN(Number(location.altitude)))
            ? Number(location.altitude)
            : null;
          
          // Convert to Virtual Event format - use real event code
          const virtualLocationData = {
            eventCode: currentEventCode,
            latitude: Number(location.latitude),
            longitude: Number(location.longitude),
            accuracy: Number(location.accuracy),
            timestamp: timestamp, // Integer
            altitude: altitude,
            speed: speed,
            heading: heading,
            batteryLevel: batteryLevel,
            isCharging: location.isCharging !== undefined ? Boolean(location.isCharging) : null,
            recordedAt: recordedAt,
          };
          
          const response = await this.sendVirtualLocation(virtualLocationData);
          results.push(response.success);
        } catch (error) {
          console.error('❌ Single location upload error:', error);
          results.push(false);
        }
      }
      
      const successCount = results.filter(r => r).length;
      const success = successCount === locations.length;
      
      return {
        success: success,
        message: success ? 
          `All locations uploaded successfully (${successCount}/${locations.length})` :
          `Some locations failed to upload (${successCount}/${locations.length})`,
      };
    } catch (error) {
      console.error('❌ Batch location data upload error:', error);
      return this.handleUploadError(error);
    }
  }


  /**
   * Listen to network status
   */
  private setupNetworkListener(): void {
    NetInfo.addEventListener(state => {
      const wasOnline = this.isOnline;
      this.isOnline = state.isConnected ?? false;
      
      console.log('📡 Network status changed:', this.isOnline ? 'Online' : 'Offline');
      
      // Transition from offline to online
      if (!wasOnline && this.isOnline) {
        console.log('🔄 Online now, processing retry queue...');
        this.processRetryQueue();
      }
    });
  }

  /**
   * Process retry queue
   */
  private async processRetryQueue(): Promise<void> {
    if (this.retryQueue.length === 0) {
      return;
    }

    console.log('🔄 Processing retry queue:', this.retryQueue.length, 'items');
    
    const retryPromises = this.retryQueue.map(async (retryFn: () => Promise<void>) => {
      try {
        await retryFn();
      } catch (error) {
        console.error('❌ Retry queue item error:', error);
      }
    });

    await Promise.allSettled(retryPromises);
    this.retryQueue = [];
  }

  /**
   * Add to retry queue
   */
  private addToRetryQueue(retryFn: () => Promise<void>): void {
    this.retryQueue.push(retryFn);
    console.log('📝 Added to retry queue, total:', this.retryQueue.length);
  }

  /**
   * Handle API error
   */
  private handleApiError(error: any): EventValidationResponse {
    const axiosError = error as AxiosError;
    
    if (!this.isOnline) {
      return {
        success: false,
        error: {
          code: 'NETWORK_ERROR',
          message: 'No internet connection'
        }
      };
    }

    const status = axiosError.response?.status;
    const data = axiosError.response?.data;

    let errorCode = 'API_ERROR';
    let errorMessage = 'API error occurred';

    switch (status) {
      case 400:
        errorCode = 'INVALID_REQUEST';
        errorMessage = (data as any)?.message || 'Invalid request';
        break;
      case 401:
        errorCode = 'UNAUTHORIZED';
        errorMessage = 'Authorization error';
        break;
      case 404:
        errorCode = 'NOT_FOUND';
        errorMessage = 'Resource not found';
        break;
      case 429:
        errorCode = 'RATE_LIMITED';
        errorMessage = 'Too many requests';
        break;
      case 500:
        errorCode = 'SERVER_ERROR';
        errorMessage = 'Server error';
        break;
    }

    return {
      success: false,
      error: {
        code: errorCode,
        message: errorMessage
      }
    };
  }

  /**
   * Handle upload error
   */
  private handleUploadError(error: any): UploadResponse {
    const axiosError = error as AxiosError;
    
    if (!this.isOnline) {
      return {
        success: false,
        error: {
          code: 'NETWORK_ERROR',
          message: 'No internet connection'
        }
      };
    }

    const data = axiosError.response?.data;

    return {
      success: false,
      error: {
        code: 'UPLOAD_ERROR',
        message: (data as any)?.message || 'Upload error'
      }
    };
  }

  /**
   * Make request with retry mechanism
   */
  public async makeRequestWithRetry<T>(
    requestFn: () => Promise<T>,
    maxRetries: number = this.config.retryAttempts
  ): Promise<T> {
    let lastError: any;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await requestFn();
      } catch (error) {
        lastError = error;
        console.warn(`⚠️ Request failed (attempt ${attempt}/${maxRetries}):`, error);
        
        if (attempt < maxRetries) {
          const delay = this.config.retryDelay * Math.pow(2, attempt - 1); // Exponential backoff
          console.log(`⏳ Retrying in ${delay}ms...`);
          await new Promise<void>(resolve => setTimeout(resolve, delay));
        }
      }
    }
    
    throw lastError;
  }

  /**
   * Get network status
   */
  public isNetworkOnline(): boolean {
    return this.isOnline;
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
   * Update API base URL
   */
  public updateBaseUrl(newUrl: string): void {
    this.config.apiBaseUrl = newUrl;
    this.httpClient.defaults.baseURL = newUrl;
    console.log('🔄 API base URL updated:', newUrl);
  }

  /**
   * Update timeout
   */
  public updateTimeout(newTimeout: number): void {
    this.config.timeout = newTimeout;
    this.httpClient.defaults.timeout = newTimeout;
    console.log('🔄 API timeout updated:', newTimeout);
  }

  /**
   * Clear service
   */
  public destroy(): void {
    this.retryQueue = [];
    this.isOnline = true;
    console.log('🧹 ApiService cleared');
  }
}
