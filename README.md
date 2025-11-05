# 🚀 Geo Tracks - Cross-Platform GPS Tracker

[![React Native](https://img.shields.io/badge/React%20Native-0.82+-blue.svg)](https://reactnative.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8+-blue.svg)](https://www.typescriptlang.org/)
[![Platform](https://img.shields.io/badge/Platform-iOS%20%7C%20Android-lightgrey.svg)](https://reactnative.dev/)

Geo Tracks is a comprehensive cross-platform GPS tracker application built with React Native. It enables users to connect their phones to the Geo Tracks platform using unique event codes for real-time location tracking and event participation.

## 📋 Table of Contents

1. [Project Overview](#project-overview)
2. [Key Features](#key-features)
3. [Technology Stack](#technology-stack)
4. [Architecture](#architecture)
5. [Installation & Setup](#installation--setup)
6. [Usage Guide](#usage-guide)
7. [API Integration](#api-integration)
8. [Event System](#event-system)
9. [UI/UX System](#uiux-system)
10. [Security Features](#security-features)
11. [Performance](#performance)
12. [Development](#development)
13. [Troubleshooting](#troubleshooting)

---

## 🎯 Project Overview

### What is Geo Tracks?

Geo Tracks is a sophisticated GPS tracking application designed for event management and real-time location sharing. The app allows participants to join events using unique event codes and automatically tracks their location, sending data to a centralized server for live monitoring.

### Core Concept

1. **Event Participation**: Users join events using Base64-encoded event codes
2. **Background Tracking**: Continuous GPS tracking even when the app is closed
3. **Real-time Sync**: Location data is sent to Virtual Event API in real-time
4. **Offline Support**: Data is stored locally and synced when connectivity returns
5. **Cross-platform**: Works seamlessly on both iOS and Android

### Target Use Cases

- **Sports Events**: Marathon, cycling, hiking events
- **Corporate Events**: Team building, outdoor activities
- **Educational**: Field trips, outdoor learning
- **Emergency**: Search and rescue operations
- **Personal**: Fitness tracking, route recording

---

## ✨ Key Features

### 🎯 Event Management System
- **Event Code Validation**: Secure Base64-encoded event code system
- **Virtual Event API**: Real-time location data transmission
- **Event Information**: Tracker ID, Event ID, participant details
- **Join/Leave Events**: Seamless event participation management

### 📍 Advanced Location Tracking
- **Background Tracking**: Continuous GPS tracking when app is closed
- **Real-time Updates**: Instant location data transmission to server
- **Multi-platform Support**: iOS and Android compatibility
- **Accuracy Control**: High/Medium/Low precision levels
- **Distance Filtering**: Configurable minimum distance thresholds

### 🔐 Enterprise-Grade Security
- **JWT Token Management**: Secure authentication and authorization
- **HTTPS Only**: All API communications encrypted
- **Data Validation**: Location data integrity checks
- **Secure Storage**: Encrypted local data storage
- **Error Handling**: Comprehensive error management

### 🎨 Modern User Experience
- **Geo Tracks Design**: Professional pastel orange (#FF8855) color scheme
- **Dark/Light Mode**: Complete theme support with system integration
- **Responsive Design**: Optimized for all screen sizes
- **Modern Components**: Card, Button, StatusIndicator, LoadingSpinner
- **Multilingual**: Turkish/English language support

### 💾 Intelligent Data Management
- **Realm Database**: High-performance offline data storage
- **Sync Queue**: Intelligent offline data synchronization
- **Batch Upload**: Efficient bulk location data transmission
- **Network Monitoring**: Real-time connectivity status tracking
- **Data Compression**: Optimized data transfer

---

## 🛠️ Technology Stack

### Core Framework
- **React Native**: 0.82+ (Latest stable version)
- **TypeScript**: 5.8+ (Type-safe development)
- **Node.js**: 20+ (Modern JavaScript runtime)

### Database & Storage
- **Realm**: 20.2.0 (High-performance local database)
- **AsyncStorage**: 2.2.0 (Key-value storage)
- **Secure Storage**: Encrypted token storage

### Location & Background Services
- **react-native-geolocation-service**: 5.3.1 (GPS functionality)
- **react-native-background-actions**: 4.0.1 (Background processing)
- **react-native-permissions**: 5.4.2 (Permission management)

### Network & API
- **Axios**: 1.12.2 (HTTP client)
- **@react-native-community/netinfo**: 11.4.1 (Network monitoring)
- **Virtual Event API**: Custom REST API integration

### UI & Theming
- **Custom UI System**: Modern component library
- **Professional Color System**: Pastel tones with energy-efficient design
- **Responsive Design**: Adaptive layouts for all devices
- **Animation System**: Smooth micro-interactions

### Notifications & Device
- **@notifee/react-native**: 9.1.8 (Local notifications)
- **react-native-device-info**: 14.1.1 (Device information)
- **react-native-safe-area-context**: 5.5.2 (Safe area handling)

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

### Service Architecture

#### 1. EventService (Event Management)
- **Purpose**: Event code validation and event lifecycle management
- **Responsibilities**:
  - Event code validation and parsing
  - Virtual Event API integration
  - Event information storage and retrieval
  - Event status tracking and notifications

#### 2. ApiService (API Communication)
- **Purpose**: HTTP client and API integration management
- **Responsibilities**:
  - Virtual Event API endpoint management
  - Network status monitoring and retry logic
  - Request/response logging and error handling
  - Batch data upload optimization

#### 3. AuthService (Authentication)
- **Purpose**: JWT token management and secure authentication
- **Responsibilities**:
  - Token storage and validation
  - Automatic token refresh
  - Secure storage management
  - Authentication flow coordination

#### 4. SyncService (Data Synchronization)
- **Purpose**: Offline data management and synchronization
- **Responsibilities**:
  - Offline data queue management
  - Conflict resolution and data integrity
  - Batch upload coordination
  - Network-aware synchronization

#### 5. DatabaseService (Data Persistence)
- **Purpose**: Local data storage and management
- **Responsibilities**:
  - Realm database initialization and management
  - Location data CRUD operations
  - Data cleanup and filtering
  - Statistics calculation and reporting

#### 6. LocationSettingsService (Configuration)
- **Purpose**: Application settings and configuration management
- **Responsibilities**:
  - Settings persistence and retrieval
  - Preset management (High Accuracy, Balanced, Power Save)
  - Listener system for real-time updates
  - Default value management

---

## 📱 Installation & Setup

### Prerequisites

- **Node.js**: 20+ (Latest LTS recommended)
- **React Native CLI**: Latest version
- **Android Studio**: For Android development
- **Xcode**: For iOS development (macOS only)
- **Android SDK**: API 21+ (Android 5.0+)
- **iOS SDK**: 12.0+

### Installation Steps

```bash
# Clone the repository
git clone <repository-url>
cd GEOTracker

# Install dependencies
npm install

# iOS setup (macOS only)
cd ios && pod install && cd ..

# Start Metro bundler
npm start

# Run on Android
npm run android

# Run on iOS
npm run ios
```

### Platform-Specific Setup

#### Android Configuration
```xml
<!-- android/app/src/main/AndroidManifest.xml -->
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION" />
<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
<uses-permission android:name="android.permission.WAKE_LOCK" />
<uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
```

#### iOS Configuration
```xml
<!-- ios/GeoTracks/Info.plist -->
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

---

## 🚀 Usage Guide

### 1. Event Participation Flow

#### Step 1: Join an Event
1. Open the Geo Tracks app
2. Tap "Join Event" button
3. Enter the Base64-encoded event code
4. Review event information (name, participant details, etc.)
5. Confirm participation

#### Step 2: Start Location Tracking
1. After joining an event, tap "Start Tracking"
2. Grant necessary location permissions
3. The app will begin background location tracking
4. Location data is automatically sent to the server

#### Step 3: Monitor Progress
1. View real-time tracking status
2. Check location accuracy and battery usage
3. Access event information and live map links
4. Monitor sync status and data transmission

### 2. Settings Configuration

#### Location Settings
- **Tracking Interval**: 1-15 minutes (configurable)
- **Accuracy Level**: High/Medium/Low precision
- **Distance Filter**: Minimum distance threshold
- **Background Tracking**: Enable/disable background mode

#### Battery Optimization
- **Power Save Mode**: Reduced tracking frequency
- **Battery Monitoring**: Real-time battery level tracking
- **Optimization Profiles**: Pre-configured power settings

#### Notification Settings
- **Tracking Notifications**: Status updates and alerts
- **Error Notifications**: Permission and connectivity issues
- **Sync Notifications**: Data synchronization status

### 3. Debug and Monitoring

#### Debug Components
- **Database Debug**: View stored location data and statistics
- **Settings Debug**: Monitor configuration changes
- **Background Status**: Track background service status
- **Network Status**: Monitor connectivity and sync queue

---

## 🔧 API Integration

### Virtual Event API Endpoints

#### Base Configuration
- **Base URL**: `https://api.geotracks.co.uk/api`
- **Authentication**: Event code-based authentication
- **Content-Type**: `application/json`
- **Timeout**: 30 seconds

#### Event Registration
```http
POST /virtual/register
Content-Type: application/json

{
  "eventCode": "MTIzOjQ1Ng=="
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "eventId": "event_123",
    "token": "jwt_token_here",
    "eventName": "Marathon 2024",
    "participantName": "John Doe",
    "bibNumber": "1234",
    "eventDetails": {
      "startDate": "2024-01-01T09:00:00Z",
      "endDate": "2024-01-01T17:00:00Z",
      "status": "live"
    }
  }
}
```

#### Location Update
```http
POST /virtual/location
Content-Type: application/json

{
  "eventCode": "MTIzOjQ1Ng==",
  "latitude": 51.5072,
  "longitude": -0.1276,
  "accuracy": 5,
  "timestamp": 1704110400000,
  "altitude": 10,
  "speed": 5.5,
  "heading": 180,
  "batteryLevel": 85
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "received": true,
    "timestamp": 1704110400000
  }
}
```

### Event Code Format

#### Specification
- **Format**: Base64-encoded string
- **Example**: `MTIzOjQ1Ng==` (decodes to "123:456")
- **Length**: 20-100 characters
- **Validation**: Regex pattern `/^[A-Za-z0-9+/=]{20,100}$/`

#### Structure
The event code typically contains:
- Event identifier
- Participant identifier
- Optional metadata (encoded)

---

## 🎯 Event System

### Event Lifecycle

#### 1. Event Discovery
- Users receive event codes from event organizers
- Codes are distributed via email, SMS, or QR codes
- Each code is unique to a specific event and participant

#### 2. Event Registration
- User enters event code in the app
- System validates code format and authenticity
- API call registers participant with the event
- Event information is stored locally

#### 3. Active Participation
- Location tracking begins automatically
- Real-time data transmission to server
- Event status monitoring and updates
- Live map integration for organizers

#### 4. Event Completion
- Tracking continues until event ends
- Final data synchronization
- Event summary and statistics
- Optional data export

### Event Information Structure

```typescript
interface EventInfo {
  eventId: string;           // Unique event identifier
  trackerId: string;         // Participant tracker ID
  eventName: string;         // Human-readable event name
  participantName: string;   // Participant's name
  bibNumber: string;         // Race/event number
  eventStartTime: string;    // Event start timestamp
  eventEndTime: string;      // Event end timestamp
  isActive: boolean;         // Current event status
  joinedAt: string;          // Participation timestamp
  lastSyncAt: string;        // Last data sync timestamp
  eventCode: string;         // Original event code
}
```

### Event Status Management

#### Status Types
- **Not Joined**: No active event participation
- **Joined**: Successfully registered for event
- **Active**: Event is currently running
- **Completed**: Event has ended
- **Error**: Registration or tracking issues

#### Status Transitions
```
Not Joined → Joined → Active → Completed
     ↓         ↓        ↓
   Error ← Error ← Error
```

---

## 🎨 UI/UX System

### Design Philosophy

#### Geo Tracks Brand Identity
- **Primary Color**: #FF8855 (Pastel Orange)
- **Secondary Colors**: Professional pastel palette
- **Typography**: Clean, readable font system
- **Spacing**: Consistent 8px grid system
- **Accessibility**: WCAG 2.1 AA compliance

#### Color Palette
```typescript
// Primary Colors
primary: '#FF8855'        // Pastel orange
primaryDark: '#E07244'    // Dark mode variant
primaryLight: '#FF9966'   // Light mode variant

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

### Component System

#### Core Components
- **Card**: Modern card design with elevation and shadows
- **Button**: Multiple variants (primary, secondary, outline, ghost)
- **Text**: Typography system with multiple sizes and weights
- **Icon**: 100+ icon library with consistent styling
- **StatusIndicator**: Visual status representation
- **LoadingSpinner**: Smooth loading animations
- **ErrorModal**: User-friendly error handling

#### Component Variants
```typescript
// Button Variants
<Button variant="primary" size="large" />
<Button variant="secondary" size="medium" />
<Button variant="outline" size="small" />
<Button variant="ghost" size="small" />

// Card Variants
<Card variant="elevated" color="primary" />
<Card variant="outlined" color="secondary" />
<Card variant="filled" color="info" />

// Text Variants
<Title size="xl" color="primary" />
<Subtitle size="lg" color="secondary" />
<Body size="base" color="tertiary" />
<Caption size="sm" color="disabled" />
```

### Responsive Design

#### Breakpoint System
- **Small (sm)**: < 480px
- **Medium (md)**: 480px - 768px
- **Large (lg)**: 768px - 1024px
- **Extra Large (xl)**: > 1024px

#### Adaptive Features
- **Touch Targets**: Minimum 44px for accessibility
- **Font Scaling**: Dynamic font size adjustment
- **Layout Adaptation**: Flexible grid system
- **Component Sizing**: Responsive component dimensions

### Theme System

#### Light Theme
- **Background**: White and light gray surfaces
- **Text**: Dark text on light backgrounds
- **Accents**: Pastel orange primary color
- **Shadows**: Subtle elevation shadows

#### Dark Theme
- **Background**: Dark gray and black surfaces
- **Text**: Light text on dark backgrounds
- **Accents**: Brighter orange for contrast
- **Shadows**: Darker, more pronounced shadows

#### System Theme
- **Automatic**: Follows device theme setting
- **Dynamic**: Real-time theme switching
- **Persistence**: Remembers user preference

---

## 🛡️ Security Features

### Authentication & Authorization

#### JWT Token Management
```typescript
interface AuthTokens {
  accessToken: string;      // API access token
  refreshToken: string;     // Token refresh capability
  expiresAt: number;       // Token expiration timestamp
}
```

#### Token Security
- **Secure Storage**: Encrypted local storage
- **Automatic Refresh**: Proactive token renewal
- **Validation**: Real-time token verification
- **Expiration Handling**: Graceful token expiration

### Data Protection

#### Location Data Validation
```typescript
private isValidLocation(latitude: number, longitude: number, accuracy: number): boolean {
  // Coordinate range validation
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return false;
  }
  
  // Accuracy threshold validation
  if (accuracy > 100000) { // 100km maximum error
    return false;
  }
  
  return true;
}
```

#### Network Security
- **HTTPS Only**: All API communications encrypted
- **Certificate Pinning**: Enhanced SSL security
- **Request Validation**: Server-side data validation
- **Rate Limiting**: API abuse prevention

### Privacy Protection

#### Data Minimization
- **Essential Data Only**: Collect only necessary information
- **Local Processing**: Minimize server-side data processing
- **Automatic Cleanup**: Regular data purging
- **User Control**: Data deletion and export options

#### Permission Management
- **Granular Permissions**: Specific permission requests
- **User Education**: Clear permission explanations
- **Revocation Support**: Easy permission withdrawal
- **Fallback Handling**: Graceful permission denial

---

## ⚡ Performance

### Optimization Strategies

#### Database Performance
- **Realm Database**: High-performance local storage
- **Indexing**: Optimized query performance
- **Batch Operations**: Efficient bulk data processing
- **Memory Management**: Automatic memory optimization

#### Network Optimization
- **Batch Upload**: Reduced API call frequency
- **Compression**: Data size minimization
- **Retry Logic**: Intelligent retry mechanisms
- **Offline Support**: Seamless offline operation

#### Battery Optimization
- **Adaptive Frequency**: Dynamic tracking intervals
- **Power Profiles**: Pre-configured power settings
- **Background Optimization**: Efficient background processing
- **Battery Monitoring**: Real-time battery level tracking

### Performance Metrics

#### Expected Performance
- **Location Accuracy**: 5-50 meters (configurable)
- **Tracking Interval**: 10 seconds - 10 minutes
- **Success Rate**: 95%+ (normal conditions)
- **Battery Consumption**: 5-20% per hour (settings dependent)
- **Data Transfer**: ~1KB per location update
- **Sync Latency**: <5 seconds (online)

#### Optimization Recommendations
- **High Accuracy Mode**: Short intervals for real-time events
- **Balanced Mode**: Medium intervals for general tracking
- **Power Save Mode**: Long intervals for extended tracking
- **Custom Mode**: User-defined settings

---

## 🔧 Development

### Development Environment

#### Required Tools
- **Node.js**: 20+ (LTS recommended)
- **React Native CLI**: Latest version
- **Android Studio**: For Android development
- **Xcode**: For iOS development (macOS only)
- **Git**: Version control
- **VS Code**: Recommended IDE with React Native extensions

#### Development Scripts
```bash
# Start development server
npm start

# Run on Android
npm run android

# Run on iOS
npm run ios

# Run tests
npm test

# Lint code
npm run lint

# Build for production
npm run ios:build
```

### Debug Tools

#### Built-in Debug Components
- **DatabaseDebug**: Real-time database monitoring
- **SettingsDebug**: Configuration management
- **BackgroundStatusDebug**: Background service monitoring
- **NetworkDebug**: Connectivity and sync status

#### Console Logging
```typescript
// Service initialization
console.log('🚀 Service initializing...');
console.log('✅ Service initialized');

// Location tracking
console.log('📍 Getting location...');
console.log('✅ Location received:', { lat, lng, accuracy });

// API communication
console.log('🌐 API request:', { method, url, data });
console.log('✅ API response:', { status, data });
```

### Testing Strategy

#### Unit Testing
- **Service Testing**: Individual service functionality
- **Component Testing**: UI component behavior
- **Hook Testing**: Custom hook functionality
- **Utility Testing**: Helper function validation

#### Integration Testing
- **API Integration**: End-to-end API communication
- **Database Integration**: Data persistence testing
- **Permission Integration**: Permission flow testing
- **Background Integration**: Background service testing

#### Manual Testing
- **Device Testing**: Real device validation
- **Permission Testing**: Permission flow validation
- **Network Testing**: Offline/online scenarios
- **Battery Testing**: Power consumption validation

---

## 🔍 Troubleshooting

### Common Issues

#### Location Not Working
**Symptoms**: No location data, GPS errors
**Solutions**:
1. Check location permissions in device settings
2. Ensure GPS is enabled and working
3. Test in open areas with good GPS signal
4. Restart the app and try again
5. Check device location services

#### Background Tracking Issues
**Symptoms**: Tracking stops when app is closed
**Solutions**:
1. Verify background app refresh is enabled
2. Check battery optimization settings
3. Ensure persistent notification is visible
4. Restart device and test again
5. Check platform-specific background permissions

#### API Connection Problems
**Symptoms**: Data not syncing, network errors
**Solutions**:
1. Check internet connectivity
2. Verify API endpoint accessibility
3. Check event code validity
4. Review network security settings
5. Test with different network connections

#### Performance Issues
**Symptoms**: App slow, high battery usage
**Solutions**:
1. Adjust tracking interval settings
2. Enable power save mode
3. Clear old location data
4. Restart app and device
5. Check for background app restrictions

### Debug Procedures

#### Step 1: Check Logs
```bash
# Android logs
npx react-native log-android

# iOS logs
npx react-native log-ios
```

#### Step 2: Use Debug Components
1. Navigate to Settings → Debug
2. Open Database Debug to check stored data
3. Use Settings Debug to verify configuration
4. Check Background Status Debug for service status

#### Step 3: Verify Permissions
1. Check device permission settings
2. Verify app-specific permissions
3. Test permission request flow
4. Ensure background permissions are granted

#### Step 4: Test Network Connectivity
1. Verify internet connection
2. Test API endpoint accessibility
3. Check firewall and proxy settings
4. Validate event code format

### Support Resources

#### Documentation
- **System Documentation**: `SYSTEM_DOCUMENTATION.md`
- **Project Status**: `PROJECT_STATUS.md`
- **API Documentation**: Virtual Event API docs
- **Component Library**: UI component documentation

#### Community Support
- **GitHub Issues**: Bug reports and feature requests
- **Discord Community**: Real-time support and discussion
- **Documentation Wiki**: Community-maintained guides
- **Video Tutorials**: Step-by-step guides

---

## 📄 License

This project is licensed under the MIT License. See the `LICENSE` file for details.

## 🤝 Contributing

We welcome contributions! Please see our contributing guidelines:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📞 Support

- **Documentation**: `SYSTEM_DOCUMENTATION.md`
- **Project Status**: `PROJECT_STATUS.md`
- **Issues**: GitHub Issues
- **Debug**: Built-in debug components

---

**Last Updated**: 2024-01-XX  
**Version**: 1.0.0  
**Author**: Geo Tracks Development Team#   G E O T r a c k e r  
 