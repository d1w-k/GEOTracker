// 📄 LocationTypes.ts — Type definitions for location data structures and error handling.

export interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude?: number;
  heading?: number;
  speed?: number;
  timestamp: number;
  synced?: boolean;
  batteryLevel?: number;
  isCharging?: boolean;
}

export interface LocationError {
  code: number;
  message: string;
}

export interface LocationRecord {
  id: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude?: number;
  heading?: number;
  speed?: number;
  timestamp: number;
  synced: boolean;
  batteryLevel?: number;
  isCharging?: boolean;
  createdAt: Date;
  updatedAt: Date;
}
