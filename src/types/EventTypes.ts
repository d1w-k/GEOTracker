// 📄 EventTypes.ts — Type definitions for event system including validation, tracking, and API interfaces.

// Event Code Validation Response
export interface EventValidationResponse {
  success: boolean;
  data?: {
    eventId: string;
    trackerId: string;
    eventName: string;
    participantName: string;
    bibNumber: string;
    eventStartTime: string;
    eventEndTime: string;
    isActive: boolean;
  };
  error?: {
    code: string;
    message: string;
  };
}

// Event Information (Local Storage)
export interface EventInfo {
  eventId: string;
  trackerId: string;
  eventName: string;
  participantName: string;
  bibNumber: string;
  eventStartTime: string;
  eventEndTime: string;
  isActive: boolean;
  joinedAt: string;
  lastSyncAt?: string;
  eventCode: string; // ← Added to store event code
}

// Event Code Input
export interface EventCodeInput {
  code: string;
  isValid: boolean;
  error?: string;
}

// Event Durumu
export interface EventStatus {
  isJoined: boolean;
  isActive: boolean;
  canTrack: boolean;
  eventInfo?: EventInfo;
}

// API Endpoints
export interface ApiEndpoints {
  validateEventCode: string;
  uploadLocation: string;
  getEventStatus: string;
  syncData: string;
  virtualRegister: string;
  virtualLocation: string;
}

// Location Data Upload (for API)
export interface LocationUploadData {
  trackerId: string;
  eventId: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude?: number;
  heading?: number;
  speed?: number;
  timestamp: number;
  batteryLevel?: number;
  isCharging?: boolean;
}

// Upload Response
export interface UploadResponse {
  success: boolean;
  message?: string;
  error?: {
    code: string;
    message: string;
  };
}

// Event Error Types
export type EventErrorCode = 
  | 'INVALID_CODE'
  | 'EXPIRED_CODE'
  | 'EVENT_NOT_FOUND'
  | 'ALREADY_JOINED'
  | 'EVENT_INACTIVE'
  | 'NETWORK_ERROR'
  | 'API_ERROR'
  | 'UNKNOWN_ERROR';

export interface EventError {
  code: EventErrorCode;
  message: string;
  details?: any;
}

// Event Service Configuration
export interface EventServiceConfig {
  apiBaseUrl: string;
  timeout: number;
  retryAttempts: number;
  retryDelay: number;
}

// Event Storage Keys
export const EVENT_STORAGE_KEYS = {
  EVENT_INFO: 'event_info',
  EVENT_CODE: 'event_code',
  LAST_SYNC: 'last_sync',
  SYNC_QUEUE: 'sync_queue',
} as const;

// Event Validation States
export type EventValidationState = 
  | 'idle'
  | 'validating'
  | 'valid'
  | 'invalid'
  | 'error';

// Event Join States
export type EventJoinState = 
  | 'not_joined'
  | 'joining'
  | 'joined'
  | 'error';

// Event Tracking States
export type EventTrackingState = 
  | 'inactive'
  | 'active'
  | 'paused'
  | 'error';

// Virtual Event Types (for Customer API)
export interface VirtualEventRequest {
  eventCode: string;
}

export interface VirtualEventResponse {
  success: boolean;
  token: string;
  eventId: number;
  eventName: string;
  participantName: string;
  bibNumber: number | string;
  trackingUrl: string;
  eventDetails: {
    startDate: string; // YYYY-MM-DD
    endDate: string; // YYYY-MM-DD
    status: 'live' | 'finished' | 'future';
  };
}

// Virtual Event Location Update
export interface VirtualLocationRequest {
  eventCode: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
  altitude?: number | null;
  speed?: number | null;
  heading?: number | null;
  batteryLevel?: number | null;
  isCharging?: boolean | null;
  recordedAt?: string; // UTC ISO 8601 format: "2025-10-29T10:35:21+00:00"
}

export interface VirtualLocationResponse {
  success: boolean;
  uploadedCount: number;
  rejected: string[];
  message: string;
}
