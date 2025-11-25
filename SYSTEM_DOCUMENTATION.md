# 🚀 Geo Tracks - Cross-Platform GPS Tracker Documentation

## 📋 Table of Contents

1. [System Overview](#system-overview)
2. [Architecture](#architecture)
3. [Workflow Scenarios](#workflow-scenarios)
4. [API Reference](#api-reference)
5. [Event System](#event-system)
6. [UI/UX System](#uiux-system)
7. [Security Measures](#security-measures)
8. [Error Handling](#error-handling)
9. [Performance Optimizations](#performance-optimizations)
10. [Debug and Test Tools](#debug-and-test-tools)
11. [Installation and Usage](#installation-and-usage)
12. [Troubleshooting](#troubleshooting)

---

## 🎯 System Overview

### Project Description
Geo Tracks is a comprehensive cross-platform GPS tracker application built with React Native. It enables users to connect their phones to the Geo Tracks platform using unique event codes for real-time location tracking and event participation. The application performs continuous background location tracking, stores data in Realm database, and transmits data to the server in real-time.

### Core Features
- ✅ **Event Code System**: Join events using unique Base64-encoded event codes
- ✅ **Background Location Tracking**: Continuous tracking even when app is closed
- ✅ **Virtual Event API**: Real-time location data transmission
- ✅ **Dynamic Settings**: Configurable location intervals, accuracy, and distance filters
- ✅ **Database Integration**: Secure data storage with Realm
- ✅ **Battery Optimization**: Power-saving modes and settings
- ✅ **Multi-platform**: iOS and Android support
- ✅ **Modern UI/UX**: Geo Tracks colors and theme system
- ✅ **Multilingual Support**: Turkish/English language support
- ✅ **Debug Tools**: Developer-friendly debug components

### Technology Stack
- **Framework**: React Native 0.82+
- **Language**: TypeScript 5.8+
- **Database**: Realm (realm-js)
- **Location**: react-native-geolocation-service
- **Background**: react-native-background-actions
- **Notifications**: @notifee/react-native
- **Storage**: @react-native-async-storage/async-storage
- **HTTP Client**: axios
- **Network**: @react-native-community/netinfo
- **UI Components**: Custom modern UI system
- **Theme**: Professional color system with pastel tones

---

## 🏗️ Architecture

### Layered Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    UI LAYER (Components)                    │
├─────────────────────────────────────────────────────────────┤
│  ImprovedHomeScreen │ JoinEventScreen │ SimplifiedSettings  │
├─────────────────────────────────────────────────────────────┤
│                   HOOKS LAYER                              │
├─────────────────────────────────────────────────────────────┤
│  useBackgroundLocation │ useBattery │ useTheme │ useI18n   │
├─────────────────────────────────────────────────────────────┤
│                  SERVICE LAYER                             │
├─────────────────────────────────────────────────────────────┤
│ EventService │ ApiService │ AuthService │ SyncService      │
├─────────────────────────────────────────────────────────────┤
│                   DATA LAYER                               │
├─────────────────────────────────────────────────────────────┤
│ DatabaseService │ LocationSettingsService │ AsyncStorage   │
└─────────────────────────────────────────────────────────────┘
```

### Core Services

#### 1. 🎯 EventService (Event Management)
- **Purpose**: Event code validation and event lifecycle management
- **Responsibilities**:
  - Event code validation and parsing
  - Virtual Event API integration
  - Event information storage and retrieval
  - Event status tracking and notifications

#### 2. 🌐 ApiService (API Communication)
- **Purpose**: HTTP client and API integration management
- **Responsibilities**:
  - Virtual Event API endpoint management
  - Network status monitoring and retry logic
  - Request/response logging and error handling
  - Batch data upload optimization

#### 3. 🔐 AuthService (Authentication)
- **Purpose**: JWT token management and secure authentication
- **Responsibilities**:
  - Token storage and validation
  - Automatic token refresh
  - Secure storage management
  - Authentication flow coordination

#### 4. 🔄 SyncService (Data Synchronization)
- **Purpose**: Offline data management and synchronization
- **Responsibilities**:
  - Offline data queue management
  - Conflict resolution and data integrity
  - Batch upload coordination
  - Network-aware synchronization

#### 5. 🗄️ DatabaseService (Data Persistence)
- **Purpose**: Local data storage and management
- **Responsibilities**:
  - Realm database initialization and management
  - Location data CRUD operations
  - Data cleanup and filtering
  - Statistics calculation and reporting

#### 6. ⚙️ LocationSettingsService (Configuration)
- **Purpose**: Application settings and configuration management
- **Responsibilities**:
  - Settings persistence and retrieval
  - Preset management (High Accuracy, Balanced, Power Save)
  - Listener system for real-time updates
  - Default value management

---

## 🎭 Workflow Scenarios

### 1. 🟢 Normal Flow Scenarios

#### Scenario 1.1: Event Code Participation
```
1. User taps "Join Event" button
   ↓
2. JoinEventScreen opens
   ↓
3. User enters Base64-encoded event code
   ↓
4. EventService.joinVirtualEvent(eventCode)
   ↓
5. ApiService.registerVirtualEvent(eventCode)
   ↓
6. POST request to Virtual Event API
   ↓
7. Event information retrieved and stored
   ↓
8. Token saved via AuthService
   ↓
9. Return to main screen with event information displayed
```

#### Scenario 1.2: Start Location Tracking
```
1. After joining event, user taps "Start Tracking"
   ↓
2. ImprovedHomeScreen.handleToggleTracking()
   ↓
3. Double-start prevention check (isBackgroundRunning)
   ↓
4. useBackgroundLocation.startBackgroundTracking()
   ↓
5. BackgroundLocationService.startBackgroundLocationTracking()
   ↓
6. Database initialization (DatabaseService.initializeDatabase())
   ↓
7. Settings loaded (LocationSettingsService.getCurrentSettings())
   ↓
8. BackgroundJob.start() initiates background task
   ↓
9. Persistent notification sent (NotificationService)
   ↓
10. Location interval started (setInterval)
    ↓
11. Each interval:
    - Location retrieved (LocationService.getCurrentPosition())
    - Data saved to database (DatabaseService.saveLocation())
    - Sent to Virtual Event API (EventService.sendVirtualLocationUpdate())
    - State updated
    - Notification updated
```

#### Scenario 1.3: Location Data Synchronization
```
1. Location data retrieved and saved to database
   ↓
2. SyncService.addToSyncQueue(locationData)
   ↓
3. Network status checked
   ↓
4. If online:
   - EventService.sendVirtualLocationUpdate()
   - ApiService.sendVirtualLocation()
   - POST request to Virtual Event API
   ↓
5. If successful: removed from sync queue
   ↓
6. If failed: added to retry queue
```

#### Scenario 1.4: Leave Event
```
1. User taps "Leave Event" button
   ↓
2. EventService.leaveEvent()
   ↓
3. AuthService.logout() clears tokens
   ↓
4. Event information deleted from AsyncStorage
   ↓
5. Location tracking stopped
   ↓
6. Return to main screen
```

### 2. 🟡 Error Scenarios

#### Scenario 2.1: Permission Error
```typescript
if (!hasPermission) {
  console.error('Location permission denied, stopping background tracking');
  await this.stopBackgroundLocationTracking();
  return;
}
```
**Solution**: Guide user to grant permissions

#### Scenario 2.2: Double Start Error
```typescript
if (this.isRunning) {
  console.warn('Background tracking already running! Double start prevented.');
  throw new Error('Background location tracking already active. Double start prevented.');
}
```
**Solution**: 4-layer prevention system

#### Scenario 2.3: Database Error
```typescript
catch (tx, error) => {
  console.error('Location save error:', error);
  reject(error);
}
```
**Solution**: Transaction rollback and error logging

#### Scenario 2.4: Location Retrieval Error
```typescript
catch (error) {
  if (retryCount < maxRetries) {
    setTimeout(() => {
      this.getCurrentPosition(retryCount + 1).then(resolve).catch(reject);
    }, 3000);
    return;
  }
  // Maximum retry attempts reached
}
```
**Solution**: Retry mechanism (3 attempts)

### 3. 🔴 Edge Case Scenarios

#### Scenario 3.1: App Termination
```
1. Background tracking continues while app is closed
   ↓
2. BackgroundJob continues (react-native-background-actions)
   ↓
3. Persistent notification remains visible (user cannot dismiss)
   ↓
4. Location retrieval continues
   ↓
5. Database saving continues
   ↓
6. When app reopens, state is synchronized
```

#### Scenario 3.2: Settings Change
```
1. Settings change while background tracking is active
   ↓
2. LocationSettingsService listener triggered
   ↓
3. BackgroundLocationService.restartBackgroundLocationTracking()
   ↓
4. Current tracking stopped
   ↓
5. Restarted with new settings
   ↓
6. Location interval updated
```

#### Scenario 3.3: Loop Security Control
```typescript
let loopCount = 0;
const MAX_LOOP_COUNT = 3600; // 1 hour maximum
const LOOP_TIMEOUT_MS = 5 * 60 * 1000; // 5 minute timeout

if (loopCount > MAX_LOOP_COUNT) {
  console.error('Maximum loop count exceeded, stopping loop');
  break;
}

if (loopDuration > LOOP_TIMEOUT_MS) {
  console.error('Loop timeout exceeded, stopping loop');
  break;
}
```

#### Scenario 3.4: Memory Leak Prevention
```typescript
private monitoringIntervalId: ReturnType<typeof setInterval> | null = null;

public startBatteryMonitoring(intervalMs: number = 30000): void {
  if (this.monitoringIntervalId !== null) {
    this.stopBatteryMonitoring();
  }
  // ... start interval
}

public stopBatteryMonitoring(): void {
  if (this.monitoringIntervalId !== null) {
    clearInterval(this.monitoringIntervalId);
    this.monitoringIntervalId = null;
  }
}
```

---

## 🔧 API Reference

### EventService

#### `joinVirtualEvent(eventCode: string): Promise<EventValidationResponse>`
Joins an event using the provided event code.

**Parameters**:
- `eventCode`: Base64-encoded event code

**Return Value**:
```typescript
interface EventValidationResponse {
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
```

#### `leaveEvent(): Promise<boolean>`
Leaves the current event.

**Features**:
- Logout via AuthService
- Clear event information
- Remove from local storage

#### `sendVirtualLocationUpdate(eventCode: string, latitude: number, longitude: number, accuracy: number): Promise<boolean>`
Sends location update to Virtual Event API.

### ApiService

#### `registerVirtualEvent(eventCode: string): Promise<ApiResponse<VirtualEventResponse>>`
Registers with Virtual Event API.

**Endpoint**: `POST /virtual/register`

#### `sendVirtualLocation(locationData: VirtualLocationRequest): Promise<ApiResponse<VirtualLocationResponse>>`
Sends location data to Virtual Event API.

**Endpoint**: `POST /virtual/location`

**Parameters**:
```typescript
interface VirtualLocationRequest {
  eventCode: string;
  latitude: number;
  longitude: number;
  accuracy: number;
  timestamp: number;
  altitude?: number;
  speed?: number;
  heading?: number;
  batteryLevel?: number;
}
```

#### `uploadBatchLocationData(locations: LocationUploadData[], eventCode?: string): Promise<UploadResponse>`
Uploads batch location data.

### AuthService

#### `initialize(): Promise<void>`
Initializes service and loads saved tokens.

#### `getValidAccessToken(): Promise<string | null>`
Returns valid access token.

#### `validateToken(): Promise<boolean>`
Validates token validity.

#### `logout(): Promise<void>`
Logs out and clears tokens.

### SyncService

#### `addToSyncQueue(locationData: LocationData): void`
Adds location data to sync queue.

#### `processSyncQueue(): Promise<void>`
Processes sync queue.

#### `isOnline(): boolean`
Checks network status.

### DatabaseService

#### `saveLocation(location: LocationData): Promise<string>`
Saves location record to Realm.

**Return Value**: Record ID (string)

#### `getRecentLocations(limit: number = 50): Promise<LocationRecord[]>`
Retrieves last N records.

#### `getLocationStats(): Promise<LocationStats>`
Retrieves location statistics.

### LocationSettingsService

#### `getCurrentSettings(): LocationSettings | null`
Retrieves current settings.

**Return Value**:
```typescript
interface LocationSettings {
  locationInterval: number;        // Location retrieval interval (ms)
  locationAccuracy: 'high' | 'medium' | 'low';  // Accuracy level
  distanceFilter: number;          // Distance filter (m)
  notificationFrequency: number;   // Notification frequency (s)
  backgroundTaskEnabled: boolean;  // Background tasks
  powerSaveMode: boolean;         // Power save mode
  enableLocationNotifications: boolean;  // Location notifications
  enableBatteryOptimization: boolean;    // Battery optimization
  icon: string;                   // App icon
  color: string;                  // Theme color
}
```

#### `updateSetting<K extends keyof LocationSettings>(key: K, value: LocationSettings[K]): Promise<void>`
Updates a single setting.

#### `applyPreset(presetId: string): Promise<void>`
Applies preset settings.

---

## 🎯 Event System

### Event Code Format
- **Format**: Base64-encoded string
- **Example**: `MTIzOjQ1Ng==`
- **Length**: 20-100 characters
- **Validation**: EventService.isValidCodeFormat()

### Event Lifecycle
1. **Join Event**: Participate using event code
2. **Active Event**: Event is currently active
3. **Location Tracking**: Location tracking initiated
4. **Data Sync**: Location data sent to API
5. **Leave Event**: Exit event participation

### Event Information
```typescript
interface EventInfo {
  eventId: string;           // Event identifier
  trackerId: string;         // Tracker identifier
  eventName: string;         // Event name
  participantName: string;   // Participant name
  bibNumber: string;         // Bib number
  eventStartTime: string;    // Start time
  eventEndTime: string;      // End time
  isActive: boolean;         // Active status
  joinedAt: string;          // Join time
  lastSyncAt: string;        // Last sync time
  eventCode: string;         // Event code
}
```

### Virtual Event API Endpoints
- **Register**: `POST /virtual/register`
- **Location Update**: `POST /virtual/location`
- **Base URL**: `https://api.geotracks.co.uk/api`

---

## 🎨 UI/UX System

### Theme System
- **Primary Color**: `#FF8855` (Pastel Orange)
- **Dark Mode**: Full support
- **Light Mode**: Full support
- **System Theme**: Automatic switching

### Color Palette
```typescript
// Primary Colors
primary: '#FF8855'        // Pastel orange
primaryDark: '#E07244'    // Dark mode
primaryLight: '#FF9966'   // Light mode

// Status Colors
success: '#7ACB94'        // Soft green
error: '#F28B82'          // Pastel red
warning: '#FFD166'        // Pastel yellow
info: '#81BDF2'           // Pastel blue

// Neutral Colors
black: '#1E1E1E'          // Soft black
white: '#FFFFFF'          // Pure white
gray: {
  50: '#FAFAFA',          // Light surface
  100: '#F2F2F2',         // Disabled background
  200: '#E6E6E6',         // Borders
  500: '#666666',         // Secondary text
  900: '#212121',         // Dark surface
  950: '#181818',         // Dark background
}
```

### UI Components
- **Card**: Modern card design
- **Button**: Multiple variant support
- **Text**: Typography system
- **Icon**: 100+ icon support
- **StatusIndicator**: Status indicators
- **LoadingSpinner**: Loading animations
- **ErrorModal**: Error modals

### Responsive Design
- **Breakpoints**: sm, md, lg, xl
- **Adaptive Sizing**: Screen size-based
- **Touch Targets**: Minimum 44px
- **Accessibility**: Screen reader support

### Language Support
- **Turkish**: Full support
- **English**: Full support
- **i18n System**: React i18next
- **Dynamic Loading**: Lazy loading

---

## 🛡️ Security Measures

### 1. Event Code Security

#### Event Code Validation
```typescript
// EventService.ts
private isValidCodeFormat(code: string): boolean {
  // Event code format: Base64-encoded string
  const codeRegex = /^[A-Za-z0-9+/=]{20,100}$/;
  return codeRegex.test(code);
}
```

#### API Security
```typescript
// ApiService.ts
const response = await this.httpClient.post('/virtual/register', {
  eventCode: eventCode, // Base64-encoded string
});
```

### 2. Token Security

#### Secure Token Storage
```typescript
// AuthService.ts
private readonly STORAGE_KEYS = {
  ACCESS_TOKEN: 'auth_access_token',
  REFRESH_TOKEN: 'auth_refresh_token',
  TOKEN_EXPIRES_AT: 'auth_token_expires_at',
  USER_DATA: 'auth_user_data',
};
```

#### Token Validation
```typescript
public async validateToken(): Promise<boolean> {
  if (!this.currentTokens) {
    return false;
  }

  const now = Date.now();
  const expiresAt = this.currentTokens.expiresAt;
  
  if (now >= expiresAt) {
    console.log('⚠️ Token expired');
    return false;
  }

  return true;
}
```

### 3. Network Security

#### HTTPS Only
```typescript
// ApiService.ts
this.httpClient = axios.create({
  baseURL: 'https://api.geotracks.co.uk/api', // HTTPS only
  timeout: this.config.timeout,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});
```

#### Network Status Monitoring
```typescript
private setupNetworkListener(): void {
  NetInfo.addEventListener(state => {
    this.isOnline = state.isConnected ?? false;
    
    if (!wasOnline && this.isOnline) {
      this.processRetryQueue();
    }
  });
}
```

### 4. Data Validation

#### Location Data Validation
```typescript
private isValidLocation(latitude: number, longitude: number, accuracy: number): boolean {
  // Valid coordinate range check
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return false;
  }
  
  // Accuracy threshold check
  if (accuracy > 100000) { // 100km maximum error
    return false;
  }
  
  return true;
}
```

### 5. Error Handling

#### API Error Handling
```typescript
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
```

---

## ⚠️ Error Handling

### 1. Error Types

#### Location Permission Error
```typescript
if (!hasPermission) {
  console.error('Location permission denied, stopping background tracking');
  await this.stopBackgroundLocationTracking();
  return;
}
```

#### Database Error
```typescript
catch (tx, error) => {
  console.error('Location save error:', error);
  reject(error);
}
```

#### Location Retrieval Error
```typescript
catch (error) {
  console.error('Location retrieval error:', error);
  // Update state even in error condition
  updateLocationData({
    latitude: 0,
    longitude: 0,
    accuracy: 0,
    timestamp: Date.now()
  });
}
```

#### Network Error
```typescript
// Retry mechanism
const maxRetries = 3;
if (retryCount < maxRetries) {
  setTimeout(() => {
    this.getCurrentPosition(retryCount + 1).then(resolve).catch(reject);
  }, 3000);
  return;
}
```

### 2. Error Logging

```typescript
// Detailed error logging
console.error('❌ Tracking start error:', error);
console.error('❌ Location retrieval error:', error);
console.error('❌ Database error:', error);
console.error('❌ Notification error:', error);
```

### 3. User Notifications

```typescript
// UI-level error notification
Alert.alert(
  'Error',
  'Location tracking could not be started. Please check permissions.',
  [{ text: 'OK' }]
);

// Service-level error throwing
throw new Error('Background location tracking already active. Double start prevented.');
```

---

## ⚡ Performance Optimizations

### 1. Database Optimizations

#### Index Usage
```sql
CREATE INDEX IF NOT EXISTS idx_session_id ON location_records(session_id);
CREATE INDEX IF NOT EXISTS idx_timestamp ON location_records(timestamp);
```

#### Transaction Usage
```typescript
this.db.transaction((tx) => {
  tx.executeSql(insertQuery, [...], successCallback, errorCallback);
});
```

#### Automatic Cleanup
```typescript
public async cleanupOldRecords(daysToKeep: number = 30): Promise<void> {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
  
  const deleteQuery = `
    DELETE FROM location_records 
    WHERE created_at < ?
  `;
  
  // ... cleanup process
}
```

### 2. State Management Optimizations

#### useCallback Usage
```typescript
const startBackgroundTracking = useCallback(async () => {
  // ... function content
}, [isSupported, isRunning]);
```

#### useEffect Dependency Array
```typescript
useEffect(() => {
  // ... effect content
}, [location, isBackgroundRunning]); // Only necessary dependencies
```

### 3. Memory Management

#### Component Unmount Cleanup
```typescript
useEffect(() => {
  return () => {
    isMounted.current = false;
    if (intervalId !== null) {
      clearInterval(intervalId);
    }
  };
}, []);
```

#### Interval Management
```typescript
// Clear before starting
if (this.locationIntervalId !== null) {
  clearInterval(this.locationIntervalId);
  this.locationIntervalId = null;
}
```

### 4. Location Retrieval Optimizations

#### Retry Mechanism
```typescript
const maxRetries = 3;
if (retryCount < maxRetries) {
  setTimeout(() => {
    this.getCurrentPosition(retryCount + 1).then(resolve).catch(reject);
  }, 3000);
  return;
}
```

#### Location Validation
```typescript
private isValidLocation(latitude: number, longitude: number, accuracy: number): boolean {
  // Valid coordinate range check
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return false;
  }
  
  // Accuracy check
  if (accuracy > 100000) { // 100km maximum error
    return false;
  }
  
  return true;
}
```

---

## 🔧 Debug and Test Tools

### 1. DatabaseDebug Component

#### Features
- ✅ **Real-time Monitoring**: Display last 10 records
- ✅ **Statistics**: Total record count, last refresh
- ✅ **Test Functions**: Add test location
- ✅ **Cleanup**: Database cleanup
- ✅ **Auto Refresh**: Updates every 5 seconds

#### Usage
```typescript
// Access in Settings page
<DatabaseDebug />
```

#### API
```typescript
// Add test location
const addTestLocation = async () => {
  const testLocation = {
    latitude: 41.0082 + (Math.random() - 0.5) * 0.01,
    longitude: 28.9784 + (Math.random() - 0.5) * 0.01,
    accuracy: 10 + Math.random() * 20,
    altitude: 100 + Math.random() * 50,
    speed: Math.random() * 10,
    timestamp: Date.now()
  };
  
  const recordId = await databaseService.saveLocation(testLocation);
  console.log('Test location added:', recordId);
};
```

### 2. SettingsDebug Component

#### Features
- ✅ **Current Settings**: Display all settings
- ✅ **Setting Changes**: Real-time setting updates
- ✅ **Preset Application**: Quick preset selection
- ✅ **State Monitoring**: Real-time state tracking

### 3. BackgroundStatusDebug Component

#### Features
- ✅ **Background Status**: BackgroundJob status
- ✅ **Location Count**: Total locations retrieved
- ✅ **Runtime**: How long it's been running
- ✅ **Last Location**: Most recent location information

### 4. Console Logging System

#### Startup Logs
```typescript
console.log('🚀 Starting background location tracking...');
console.log('📊 Initializing database...');
console.log('⚙️ Loading settings...');
console.log('🔔 Sending persistent notification...');
console.log('🔄 Starting BackgroundJob...');
console.log('🎉 Background location tracking started successfully!');
```

#### Location Retrieval Logs
```typescript
console.log('📍 Getting location...');
console.log('✅ Location received:', { latitude, longitude, accuracy });
console.log('💾 Saving to database...');
console.log('✅ Saved to database, ID:', recordId);
console.log('🔄 State updated');
console.log('🎯 Background location process completed');
```

#### Stop Logs
```typescript
console.log('🛑 Stopping background location tracking...');
console.log('⏹️ Stopping location interval...');
console.log('🔄 Stopping BackgroundJob...');
console.log('🔔 Clearing persistent notification...');
console.log('🎉 Background location tracking stopped successfully!');
```

---

## 📱 Installation and Usage

### 1. Installation

#### Prerequisites
- Node.js 16+
- React Native CLI
- Android Studio / Xcode
- Android SDK / iOS SDK

#### Steps
```bash
# Clone project
git clone <repository-url>
cd GEOTracker

# Install dependencies
npm install

# iOS (macOS only)
cd ios && pod install && cd ..

# Android
npx react-native run-android

# iOS
npx react-native run-ios
```

### 2. Permissions

#### Android (android/app/src/main/AndroidManifest.xml)
```xml
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
<uses-permission android:name="android.permission.WAKE_LOCK" />
<uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
```

#### iOS (ios/GeoTracks/Info.plist)
```xml
<key>NSLocationWhenInUseUsageDescription</key>
<string>This app needs location permission to track your position during events.</string>
<key>NSLocationAlwaysAndWhenInUseUsageDescription</key>
<string>This app needs location permission to track your position in the background during events.</string>
<key>UIBackgroundModes</key>
<array>
  <string>location</string>
  <string>background-processing</string>
</array>
```

### 3. Usage

#### Basic Usage
1. Open the app
2. Grant location permissions
3. Tap "Start Location Tracking" button
4. Background location tracking begins
5. Configure settings from Settings page

#### Advanced Usage
1. **Debug Mode**: Settings → Debug → Database Debug
2. **Setting Presets**: Settings → Presets
3. **Battery Optimization**: Settings → Battery Settings
4. **Notification Settings**: Settings → Notifications

---

## 🔍 Troubleshooting

### 1. Common Issues

#### Location Not Working
**Symptoms**: No location data, error messages
**Solutions**:
1. Check location permissions
2. Ensure GPS is enabled
3. Test in open areas
4. Restart the app

#### Background Tracking Not Working
**Symptoms**: Tracking stops when app is closed
**Solutions**:
1. Check background app permissions
2. Disable battery optimization
3. Ensure persistent notification is visible
4. Restart device

#### Database Error
**Symptoms**: Locations not being saved
**Solutions**:
1. Check database with debug component
2. Clear app data
3. Recreate database
4. Check device storage space

#### Performance Issues
**Symptoms**: App running slowly
**Solutions**:
1. Increase location interval
2. Enable power save mode
3. Clear old records
4. Restart device

### 2. Debug Steps

#### 1. Check Console Logs
```bash
# Android
npx react-native log-android

# iOS
npx react-native log-ios
```

#### 2. Use Debug Component
- Settings → Debug → Database Debug
- Add test location
- Check database status

#### 3. Setting Check
- Settings → Debug → Setting Debug
- Check current settings
- Test presets

#### 4. Background Status
- Settings → Debug → Background Status Debug
- Check BackgroundJob status
- Check location count

### 3. Log Analysis

#### Successful Startup
```
🚀 Starting background location tracking...
📊 Initializing database...
✅ Database initialized
⚙️ Loading settings...
✅ Settings loaded: {interval: 60000, accuracy: "high", ...}
📈 Statistics reset
🔔 Sending persistent notification...
✅ Persistent notification sent
🔄 Starting BackgroundJob...
✅ BackgroundJob started
🎉 Background location tracking started successfully!
```

#### Successful Location Retrieval
```
📍 Getting location...
✅ Location received: {latitude: "41.008200", longitude: "28.978400", accuracy: "10m"}
💾 Saving to database...
✅ Saved to database, ID: 123
🔄 State updated
🎯 Background location process completed
```

#### Error State
```
❌ Location retrieval error: Error: Location timeout
❌ Tracking start error: Error: Permission denied
❌ Database error: Error: Database locked
```

---

## 📊 Performance Metrics

### 1. Expected Performance

#### Location Retrieval
- **Accuracy**: 5-50 meters (settings dependent)
- **Interval**: 10 seconds - 10 minutes (settings dependent)
- **Success Rate**: 95%+ (normal conditions)

#### Database
- **Save Speed**: <100ms per record
- **Query Speed**: <50ms (100 records)
- **Storage**: ~1KB per record

#### Battery Consumption
- **High Accuracy**: 15-20%/hour
- **Medium Accuracy**: 10-15%/hour
- **Low Accuracy**: 5-10%/hour

### 2. Optimization Recommendations

#### Battery Saving
- Increase location interval (2-5 minutes)
- Use low accuracy mode
- Enable power save mode
- Disable unnecessary notifications

#### Performance
- Regularly clean old records
- Check database indexes
- Prevent memory leaks
- Optimize background tasks

---

## 🔮 Future Enhancements

### 1. Planned Features

#### New Features
- [ ] **Offline Maps**: Display locations on map
- [ ] **Route Tracking**: Draw GPS routes
- [ ] **Geofencing**: Notifications for specific areas
- [ ] **Export/Import**: Data export/import
- [ ] **Cloud Sync**: Cloud synchronization
- [ ] **Analytics**: Detailed statistics

#### Performance Improvements
- [ ] **Background Sync**: Background synchronization
- [ ] **Data Compression**: Data compression
- [ ] **Smart Sampling**: Intelligent sampling
- [ ] **Battery Optimization**: Advanced battery optimization

#### UI/UX Improvements
- [ ] **Dark Mode**: Dark theme
- [ ] **Custom Themes**: Custom themes
- [ ] **Animations**: Smooth animations
- [ ] **Accessibility**: Accessibility features

### 2. Technical Improvements

#### Code Quality
- [ ] **Unit Tests**: Unit tests
- [ ] **Integration Tests**: Integration tests
- [ ] **E2E Tests**: End-to-end tests
- [ ] **Code Coverage**: Code coverage

#### Performance
- [ ] **Memory Profiling**: Memory profiling
- [ ] **CPU Profiling**: CPU profiling
- [ ] **Network Optimization**: Network optimization
- [ ] **Database Optimization**: Database optimization

---

## 📞 Support and Contact

### 1. Technical Support

#### Documentation
- This documentation is kept up to date
- Updated when new features are added
- Use GitHub Issues for problems

#### Debug Tools
- DatabaseDebug component
- SettingsDebug component
- BackgroundStatusDebug component
- Console logging system

### 2. Contributing

#### Code Contribution
1. Fork the repository
2. Create feature branch
3. Make your changes
4. Test
5. Submit pull request

#### Documentation Contribution
1. Edit this file
2. Add new information
3. Fix errors
4. Submit pull request

---

## 📄 License

This project is licensed under the MIT License. See the `LICENSE` file for details.

---

## 🙏 Acknowledgments

Thanks to the open source libraries used in developing this project:

- React Native
- TypeScript
- Realm
- react-native-geolocation-service
- react-native-background-actions
- @notifee/react-native
- @react-native-async-storage/async-storage

---

**Last Updated**: 2024-01-XX  
**Version**: 1.0.0  
**Author**: Geo Tracks Development Team