import Foundation
import CoreLocation
import UIKit
import React

/**
 * REACT NATIVE BRIDGE MODULE - iOS
 * 
 * This module:
 * - Acts as a bridge between React Native and Native iOS
 * - Starts/stops background location service
 * - Updates settings
 * - Checks service status
 */
@objc(LocationServiceModule)
class LocationServiceModule: RCTEventEmitter {
    
    // MARK: - Static Properties
    static var reactContext: Any?
    private static let shared = LocationServiceModule()
    
    // MARK: - Instance Properties
    private var locationManager: CLLocationManager?
    private var backgroundTaskId: UIBackgroundTaskIdentifier = .invalid
    private var isServiceRunning = false
    private var locationTimer: Timer?
    private var lastLocation: CLLocation?
    private var locationCount = 0
    private var startTime: Date?
    private var hasRequestedInitialLocation = false
    
    // MARK: - React Native Bridge Setup
    override static func moduleName() -> String! {
        return "LocationServiceModule"
    }
    
    @objc
    override static func requiresMainQueueSetup() -> Bool {
        return true
    }
    
    override func supportedEvents() -> [String]! {
        return ["onLocationUpdate", "onNotificationUpdate"]
    }
    
    // MARK: - React Methods
    
    /**
     * Start service
     */
    @objc
    func startLocationService(_ resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else {
                reject("ERROR", "Module instance not available", nil)
                return
            }
            
            do {
                print("🍎 Starting iOS location service...")
                
                // Start LocationManager
                self.setupLocationManager()
                
                // Start background task
                self.startBackgroundTask()
                
                // Start location tracking
                self.startLocationTracking()
                
                self.isServiceRunning = true
                self.startTime = Date()
                self.locationCount = 0
                
                print("✅ iOS location service started successfully")
                resolve("Service started")
                
            } catch {
                print("❌ Error starting iOS location service: \(error)")
                reject("ERROR", error.localizedDescription, error)
            }
        }
    }
    
    /**
     * Stop service
     */
    @objc
    func stopLocationService(_ resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else {
                reject("ERROR", "Module instance not available", nil)
                return
            }
            
            do {
                print("🛑 Stopping iOS location service...")
                
                // Stop location tracking
                self.stopLocationTracking()
                
                // Stop background task
                self.endBackgroundTask()
                
                self.isServiceRunning = false
                self.startTime = nil
                self.locationCount = 0
                
                print("✅ iOS location service stopped successfully")
                resolve("Service stopped")
                
            } catch {
                print("❌ Error stopping iOS location service: \(error)")
                reject("ERROR", error.localizedDescription, error)
            }
        }
    }
    
    /**
     * Check service status
     */
    @objc
    func isLocationServiceRunning(_ resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else {
                reject("ERROR", "Module instance not available", nil)
                return
            }
            
            print("🔍 iOS service running status: \(self.isServiceRunning)")
            resolve(self.isServiceRunning)
        }
    }
    
    /**
     * Update location interval (legacy method - for compatibility)
     */
    @objc
    func updateLocationInterval(_ intervalMs: NSNumber) {
        print("⚙️ Updating iOS location interval to: \(intervalMs)ms")
        
        let settings = getLocationSettings()
        let newSettings = LocationSettingsData(
            interval: intervalMs.doubleValue,
            accuracy: settings.accuracy,
            maxAccuracyThreshold: settings.maxAccuracyThreshold,
            distanceFilter: settings.distanceFilter,
            enableHighAccuracy: settings.enableHighAccuracy,
            fastestInterval: settings.fastestInterval
        )
        
        saveLocationSettings(newSettings)
        print("✅ iOS location interval updated successfully")
    }
    
    /**
     * Update all location settings
     */
    @objc
    func updateLocationSettings(_ settings: NSDictionary) {
        print("⚙️ Updating iOS location settings: \(settings)")
        
        let newSettings = LocationSettingsData(
            interval: settings["locationInterval"] as? Double ?? 60000.0,
            accuracy: settings["locationAccuracy"] as? String ?? "high",
            maxAccuracyThreshold: settings["maxAccuracyThreshold"] as? Double ?? 100.0,
            distanceFilter: settings["distanceFilter"] as? Double ?? 10.0,
            enableHighAccuracy: settings["enableHighAccuracy"] as? Bool ?? true,
            fastestInterval: settings["fastestInterval"] as? Double ?? 5000.0
        )
        
        saveLocationSettings(newSettings)
        print("✅ iOS location settings updated successfully")
    }
    
    /**
     * Restart service (for setting changes)
     */
    @objc
    func restartLocationService(_ resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else {
                reject("ERROR", "Module instance not available", nil)
                return
            }
            
            do {
                print("🔄 Restarting iOS location service...")
                
                // Stop first
                if self.isServiceRunning {
                    self.stopLocationTracking()
                    self.endBackgroundTask()
                }
                
                // Wait briefly
                DispatchQueue.main.asyncAfter(deadline: .now() + 1.0) {
                    // Restart
                    self.startLocationService(resolve, reject: reject)
                }
                
            } catch {
                print("❌ Error restarting iOS location service: \(error)")
                reject("ERROR", error.localizedDescription, error)
            }
        }
    }
    
    /**
     * Get service statistics
     */
    @objc
    func getServiceStats(_ resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else {
                reject("ERROR", "Module instance not available", nil)
                return
            }
            
            let stats: [String: Any] = [
                "isRunning": self.isServiceRunning,
                "uptime": Date().timeIntervalSince1970 * 1000,
                "locationCount": self.locationCount
            ]
            
            print("📊 iOS service stats: \(stats)")
            resolve(stats)
        }
    }
    
    // MARK: - Private Methods
    
    /**
     * Setup LocationManager
     */
    private func setupLocationManager() {
        print("🔧 Setting up CLLocationManager...")
        locationManager = CLLocationManager()
        locationManager?.delegate = self
        locationManager?.desiredAccuracy = kCLLocationAccuracyBest
        locationManager?.distanceFilter = 10.0 // 10 metre
        
        // Background location required settings
        locationManager?.allowsBackgroundLocationUpdates = true
        locationManager?.pausesLocationUpdatesAutomatically = false
        
        print("✅ iOS LocationManager configured")
        print("🔍 LocationManager delegate set:", locationManager?.delegate != nil)
        print("🔍 Desired accuracy:", locationManager?.desiredAccuracy ?? "nil")
        print("🔍 Distance filter:", locationManager?.distanceFilter ?? "nil")
    }
    
    /**
     * Start location tracking
     */
    private func startLocationTracking() {
        print("🚀 Starting location tracking...")
        guard let locationManager = locationManager else {
            print("❌ LocationManager not initialized")
            return
        }
        
        // Permission check
        let status = CLLocationManager.authorizationStatus()
        print("🔍 Current authorization status: \(status.rawValue)")
        
        if status == .notDetermined {
        // Request location permission
        // Request location permission
            return
        }
        
        if status != .authorizedAlways && status != .authorizedWhenInUse {
            print("❌ Location permission not granted: \(status.rawValue)")
            return
        }
        
        print("✅ Location permission granted, starting location updates...")
        
        // Get initial location with requestLocation call
        locationManager.requestLocation()
        
        // Start only periodic location requests (based on settings interval)
        // Continuous listening removed - only periodic tracking used
        startPeriodicLocationRequests()
        
        print("✅ iOS location tracking started with periodic requests only (settings-based)")
    }
    
    /**
     * Stop location tracking
     */
    private func stopLocationTracking() {
        // Stop periodic location requests
        stopPeriodicLocationRequests()
        print("✅ iOS location tracking stopped (periodic only)")
    }
    
    /**
     * Start periodic location requests
     * Same logic as Android: Timer-based periodic location acquisition
     */
    private func startPeriodicLocationRequests() {
        let settings = getLocationSettings()
        let interval = settings.interval / 1000.0 // ms to seconds
        
        // Stop previous timer
        stopPeriodicLocationRequests()
        
        // Start new timer - start immediately like Android
        locationTimer = Timer.scheduledTimer(withTimeInterval: interval, repeats: true) { [weak self] _ in
            DispatchQueue.main.async {
                self?.requestCurrentLocation()
            }
        }
        
        print("✅ iOS periodic location requests started with interval: \(interval)s (Android compatible)")
    }
    
    /**
     * Stop periodic location requests
     */
    private func stopPeriodicLocationRequests() {
        locationTimer?.invalidate()
        locationTimer = nil
        print("✅ iOS periodic location requests stopped")
    }
    
    /**
     * Get current location and send
     * Exactly the same logic as Android
     */
    private func requestCurrentLocation() {
        print("📍 iOS: Periodic location request triggered")
        guard let locationManager = locationManager else { 
            print("❌ LocationManager not available for periodic request")
            return 
        }
        
        // Get last known location (like Android)
        if let lastKnownLocation = locationManager.location {
            print("📍 iOS: Last known location found: lat=\(lastKnownLocation.coordinate.latitude), lng=\(lastKnownLocation.coordinate.longitude), accuracy=\(lastKnownLocation.horizontalAccuracy)m")
            
            // Location quality check (from settings)
            let settings = getLocationSettings()
            if lastKnownLocation.horizontalAccuracy <= settings.maxAccuracyThreshold {
                handleLocationUpdate(lastKnownLocation)
                print("✅ iOS: Using last known location (accuracy: \(lastKnownLocation.horizontalAccuracy)m)")
            } else {
                print("⚠️ iOS: Last known location accuracy too low: \(lastKnownLocation.horizontalAccuracy)m (threshold: \(settings.maxAccuracyThreshold)m)")
            }
        } else {
            print("📍 iOS: No last known location available, requesting new location...")
            
            // Request new location only once (not continuous)
            if !hasRequestedInitialLocation {
                hasRequestedInitialLocation = true
                locationManager.requestLocation()
            } else {
                print("📍 iOS: Skipping location request - already requested initial location")
            }
        }
    }
    
    /**
     * Process location update
     * Exactly the same logic as Android
     */
    private func handleLocationUpdate(_ location: CLLocation) {
        print("📍 iOS: onLocationChanged called: lat=\(location.coordinate.latitude), lng=\(location.coordinate.longitude), accuracy=\(location.horizontalAccuracy)")
        
        // Location quality check (from settings)
        let settings = getLocationSettings()
        if location.horizontalAccuracy > settings.maxAccuracyThreshold {
            print("⚠️ iOS: Location accuracy too low: \(location.horizontalAccuracy)m (threshold: \(settings.maxAccuracyThreshold)m), skipping")
            return
        }
        
        // Compare with last location (skip if too close) - like Android
        if let currentLastLocation = lastLocation {
            let distance = location.distance(from: currentLastLocation)
            if distance < 5 { // 5 metreden az değişim
                print("📍 iOS: Location change too small: \(distance)m, skipping")
                return
            }
        }
        
        lastLocation = location
        locationCount += 1
        
        // Send to React Native
        sendLocationToReactNative(location)
        
        print("📍 iOS: Location updated: lat=\(location.coordinate.latitude), lng=\(location.coordinate.longitude), accuracy=\(location.horizontalAccuracy)m, count=\(locationCount)")
        
        // Update notification (like Android)
        updateNotification(location)
    }
    
    /**
     * Send location to React Native
     */
    private func sendLocationToReactNative(_ location: CLLocation) {
        let locationData: [String: Any] = [
            "latitude": location.coordinate.latitude,
            "longitude": location.coordinate.longitude,
            "accuracy": location.horizontalAccuracy,
            "altitude": location.altitude,
            "heading": location.course,
            "speed": location.speed,
            "timestamp": Date().timeIntervalSince1970 * 1000
        ]
        
        // Send event to React Native - use RCTEventEmitter
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { 
                print("❌ iOS: Self is nil, cannot send location event")
                return 
            }
            
            // Check if event listeners are registered
            if self.bridge != nil {
                self.sendEvent(withName: "onLocationUpdate", body: locationData)
                print("📡 iOS: Location event sent to React Native: \(locationData)")
            } else {
                print("❌ iOS: Bridge is nil, cannot send location event")
            }
        }
    }
    
    /**
     * Update notification (like Android)
     */
    private func updateNotification(_ location: CLLocation) {
        // OPTIMIZE: Update every 10 locations (consistent with Android)
        if locationCount % 10 != 0 && locationCount > 10 {
            return
        }
        
        let now = Date()
        let formatter = DateFormatter()
        formatter.timeStyle = .short
        let timeStr = formatter.string(from: now)
        
        let accuracyText = location.horizontalAccuracy < 10 ? "High" : location.horizontalAccuracy < 50 ? "Medium" : "Low"
        let title = "📍 Location Tracking Active"
        let message = "Last location: \(timeStr) | Accuracy: \(accuracyText) | Total: \(locationCount) locations"
        
        // iOS için bildirim gönder
        sendNotificationToReactNative(title: title, message: message)
        
        print("📱 iOS notification updated (every 10 locations): \(locationCount)")
    }
    
    /**
     * Send notification to React Native
     */
    private func sendNotificationToReactNative(title: String, message: String) {
        let notificationData: [String: Any] = [
            "title": title,
            "message": message,
            "type": "location_update"
        ]
        
        // Send event to React Native - use RCTEventEmitter
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { 
                print("❌ iOS: Self is nil, cannot send notification event")
                return 
            }
            
            // Check if event listeners are registered
            if self.bridge != nil {
                self.sendEvent(withName: "onNotificationUpdate", body: notificationData)
                print("📱 iOS: Notification event sent to React Native: \(title)")
            } else {
                print("❌ iOS: Bridge is nil, cannot send notification event")
            }
        }
    }
    
    /**
     * Start background task
     */
    private func startBackgroundTask() {
        endBackgroundTask() // Clear previous task
        
        backgroundTaskId = UIApplication.shared.beginBackgroundTask(withName: "LocationTracking") { [weak self] in
            self?.endBackgroundTask()
        }
        
        print("✅ iOS background task started: \(backgroundTaskId.rawValue)")
    }
    
    /**
     * Stop background task
     */
    private func endBackgroundTask() {
        if backgroundTaskId != .invalid {
            UIApplication.shared.endBackgroundTask(backgroundTaskId)
            backgroundTaskId = .invalid
            print("✅ iOS background task ended")
        }
    }
    
    /**
     * Get location settings
     */
    private func getLocationSettings() -> LocationSettingsData {
        let defaults = UserDefaults.standard
        return LocationSettingsData(
            interval: defaults.double(forKey: "location_interval") != 0 ? defaults.double(forKey: "location_interval") : 60000.0,
            accuracy: defaults.string(forKey: "location_accuracy") ?? "high",
            maxAccuracyThreshold: defaults.double(forKey: "max_accuracy_threshold") != 0 ? defaults.double(forKey: "max_accuracy_threshold") : 100.0,
            distanceFilter: defaults.double(forKey: "distance_filter") != 0 ? defaults.double(forKey: "distance_filter") : 10.0,
            enableHighAccuracy: defaults.object(forKey: "enable_high_accuracy") as? Bool ?? true,
            fastestInterval: defaults.double(forKey: "fastest_interval") != 0 ? defaults.double(forKey: "fastest_interval") : 5000.0
        )
    }
    
    /**
     * Save location settings
     */
    private func saveLocationSettings(_ settings: LocationSettingsData) {
        let defaults = UserDefaults.standard
        defaults.set(settings.interval, forKey: "location_interval")
        defaults.set(settings.accuracy, forKey: "location_accuracy")
        defaults.set(settings.maxAccuracyThreshold, forKey: "max_accuracy_threshold")
        defaults.set(settings.distanceFilter, forKey: "distance_filter")
        defaults.set(settings.enableHighAccuracy, forKey: "enable_high_accuracy")
        defaults.set(settings.fastestInterval, forKey: "fastest_interval")
        defaults.synchronize()
    }
    
    // MARK: - Background App Refresh Control
    
    /**
     * Check Background App Refresh status
     */
    @objc
    func checkBackgroundAppRefreshStatus(_ resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
        let status = UIApplication.shared.backgroundRefreshStatus
        
        var statusString: String
        var isAvailable: Bool
        var canRequest: Bool
        
        switch status {
        case .available:
            statusString = "available"
            isAvailable = true
            canRequest = false
            print("✅ iOS: Background App Refresh is available")
        case .denied:
            statusString = "denied"
            isAvailable = false
            canRequest = true
            print("❌ iOS: Background App Refresh is denied by user")
        case .restricted:
            statusString = "restricted"
            isAvailable = false
            canRequest = false
            print("⚠️ iOS: Background App Refresh is restricted")
        @unknown default:
            statusString = "unknown"
            isAvailable = false
            canRequest = false
            print("❓ iOS: Background App Refresh status unknown")
        }
        
        let result: [String: Any] = [
            "status": statusString,
            "isAvailable": isAvailable,
            "canRequest": canRequest,
            "message": getBackgroundRefreshMessage(status: status)
        ]
        
        resolve(result)
    }
    
    /**
     * Open Background App Refresh settings
     */
    @objc
    func openBackgroundAppRefreshSettings(_ resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
        if let settingsURL = URL(string: UIApplication.openSettingsURLString) {
            UIApplication.shared.open(settingsURL, options: [:]) { success in
                if success {
                    print("✅ iOS: Opened app settings for Background App Refresh")
                    resolve(["success": true, "message": "Settings opened successfully"])
                } else {
                    print("❌ iOS: Failed to open app settings")
                    reject("SETTINGS_ERROR", "Failed to open settings", nil)
                }
            }
        } else {
            print("❌ iOS: Cannot create settings URL")
            reject("URL_ERROR", "Cannot create settings URL", nil)
        }
    }
    
    /**
     * Get Background App Refresh status message
     */
    private func getBackgroundRefreshMessage(status: UIBackgroundRefreshStatus) -> String {
        switch status {
        case .available:
            return "Background refresh enabled. App can track location in background."
        case .denied:
            return "Background refresh disabled. Please enable it from Settings > General > Background App Refresh."
        case .restricted:
            return "Background refresh restricted. Background location tracking may be limited on this device."
        @unknown default:
            return "Background refresh status unknown."
        }
    }
}

// MARK: - CLLocationManagerDelegate
extension LocationServiceModule: CLLocationManagerDelegate {
    
    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
        print("📍 iOS: didUpdateLocations called with \(locations.count) locations (from requestLocation)")
        guard let location = locations.last else { 
            print("❌ No location in array")
            return 
        }
        print("📍 iOS: Processing location: lat=\(location.coordinate.latitude), lng=\(location.coordinate.longitude)")
        handleLocationUpdate(location)
    }
    
    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
        print("❌ iOS location manager error: \(error.localizedDescription)")
    }
    
    func locationManager(_ manager: CLLocationManager, didChangeAuthorization status: CLAuthorizationStatus) {
        print("🔐 iOS location authorization changed: \(status.rawValue)")
        
        switch status {
        case .authorizedAlways, .authorizedWhenInUse:
            if isServiceRunning {
                startLocationTracking()
            }
        case .denied, .restricted:
            print("❌ Location access denied or restricted")
        case .notDetermined:
            print("⏳ Location permission not determined")
        @unknown default:
            print("❓ Unknown location authorization status")
        }
    }
}

// MARK: - LocationSettingsData
struct LocationSettingsData {
    let interval: Double
    let accuracy: String
    let maxAccuracyThreshold: Double // Maximum acceptable accuracy (meters)
    let distanceFilter: Double
    let enableHighAccuracy: Bool
    let fastestInterval: Double
}