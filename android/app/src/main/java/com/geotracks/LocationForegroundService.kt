package com.geotracks

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Build
import android.os.Bundle
import android.os.IBinder
import android.os.Looper
import android.util.Log
import androidx.core.app.NotificationCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.geotracks.MainActivity
import java.util.*

/**
 * BACKGROUND LOCATION TRACKING SERVICE
 * 
 * This service:
 * - Runs as foreground service (required for Android 8+)
 * - Performs periodic location retrieval (gets interval from settings)
 * - Listens to location changes
 * - Sends location data to React Native
 * - Shows notifications
 */
class LocationForegroundService : Service(), LocationListener {
    
    companion object {
        private const val TAG = "LocationForegroundService"
        private const val CHANNEL_ID = "location_tracking_channel"
        private const val NOTIFICATION_ID = 1001
        private const val CHANNEL_NAME = "Location Tracking"
        private const val CHANNEL_DESCRIPTION = "Background location tracking notifications"
        var isRunning = false
        
        // Service status
        fun isServiceRunning(): Boolean = isRunning
        
        // Android API level checks
        private val isAndroid8OrHigher = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
        private val isAndroid13OrHigher = Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU
    }

    // Service components
    private lateinit var locationManager: LocationManager
    private var reactContext: ReactApplicationContext? = null
    private var isTracking = false
    private var locationTimer: Timer? = null
    private var lastLocation: Location? = null
    
    // Location counters
    private var locationCount = 0
    private var startTime = 0L

    override fun onCreate() {
        super.onCreate()
        Log.d(TAG, "Service created")
        
        // Initialize LocationManager
        locationManager = getSystemService(Context.LOCATION_SERVICE) as LocationManager
        
        // Create notification channel
        createNotificationChannel()
        
        // Get React context
        reactContext = LocationServiceModule.reactContext
        Log.d(TAG, "React context received: ${reactContext != null}")
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        Log.d(TAG, "Service started")
        isRunning = true
        
        // Get React context from static reference
        reactContext = LocationServiceModule.reactContext
        Log.d(TAG, "React context received: ${reactContext != null}")

        // Android 8+ REQUIRED: Foreground service notification
        // System may kill service within seconds if no notification
        if (isAndroid8OrHigher) {
            Log.d(TAG, "Android 8+ detected: Starting foreground service with notification")
            startForeground(NOTIFICATION_ID, createNotification("Starting location tracking..."))
        } else {
            Log.d(TAG, "Android 7 and below: Starting as regular service")
        }
        
        // Start location tracking
        startLocationTracking()

        // Battery optimization check
        checkBatteryOptimization()

        return START_STICKY // Restart service
    }

    override fun onDestroy() {
        super.onDestroy()
        Log.d(TAG, "Service destroyed")
        isRunning = false
        stopLocationTracking()
        
        // Automatically close notification when service stops
        // Google Play policy: Notification should close when service stops
        try {
            if (isAndroid8OrHigher) {
                stopForeground(true) // Android 8+: Remove notification
                Log.d(TAG, "Android 8+: Notification cleared on service destroy")
            }
            
            // Additional security: Manually cancel notification
            val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
            manager.cancel(NOTIFICATION_ID)
            Log.d(TAG, "Notification manually cancelled")
        } catch (e: Exception) {
            Log.e(TAG, "Error clearing notification: ${e.message}")
        }
        
        // Google Play policy: Automatic restart removed
        // START_STICKY is sufficient, OS will restart service when needed
        Log.d(TAG, "Service destroyed - OS will restart if needed (START_STICKY)")
    }

    override fun onBind(intent: Intent?): IBinder? = null

    /**
     * Create notification channel (for Android 8+)
     * Android 8+ REQUIRED: Notification channel required for foreground service
     */
    private fun createNotificationChannel() {
        if (isAndroid8OrHigher) {
            val channel = NotificationChannel(
                CHANNEL_ID,
                CHANNEL_NAME,
                NotificationManager.IMPORTANCE_LOW
            ).apply {
                description = CHANNEL_DESCRIPTION
                setShowBadge(false)
                enableLights(false)
                enableVibration(false)
                setSound(null, null)
                
                // Android 13+: User can delete notification but service continues running
                if (isAndroid13OrHigher) {
                    lockscreenVisibility = Notification.VISIBILITY_PUBLIC
                }
            }
            
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(channel)
            Log.d(TAG, "Android 8+ notification channel created: $CHANNEL_ID")
        } else {
            Log.d(TAG, "Android 7 and below: No notification channel needed")
        }
    }

    /**
     * Create notification
     * Android 8+ REQUIRED: Persistent visible notification with setOngoing(true)
     * Google Play policy: User should see notification during location tracking
     */
    private fun createNotification(contentText: String): Notification {
        val notificationIntent = Intent(this, MainActivity::class.java)
        val pendingIntent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            PendingIntent.getActivity(
                this, 0, notificationIntent, 
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
        } else {
            PendingIntent.getActivity(
                this, 0, notificationIntent, 
                PendingIntent.FLAG_UPDATE_CURRENT
            )
        }

        val notification = NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("📍 Location Tracking Active")
            .setContentText(contentText)
            .setSmallIcon(android.R.drawable.ic_menu_mylocation)
            .setContentIntent(pendingIntent)
            .setOngoing(true) // REQUIRED: Notification must stay on screen while service is running
            .setAutoCancel(false) // REQUIRED: Does not auto-close, only closes when service stops
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setShowWhen(true) // Show timestamp
            .setUsesChronometer(true) // Show chronometer (shows how long it's been running)
            .setOnlyAlertOnce(true) // Only sound on first time (doesn't disturb user)
            .setSubText("Background location tracking") // More descriptive for Android 16
            .setStyle(NotificationCompat.BigTextStyle()
                .bigText("The app is running in the background to provide location-based services. Your location data is only used within the app and is not shared with third parties. This notification will automatically close when the service stops.")) // Google Play policy compliant description
            .setLocalOnly(true) // Android 16: Only visible on local device
            .setDeleteIntent(null) // No delete intent
            .build()
            
        // Additional protection for Android 16: Make notification undeletable
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            notification.flags = notification.flags or 
                Notification.FLAG_NO_CLEAR or 
                Notification.FLAG_ONGOING_EVENT or
                Notification.FLAG_FOREGROUND_SERVICE
        } else {
            // For Android 8-12
            notification.flags = notification.flags or 
                Notification.FLAG_NO_CLEAR or 
                Notification.FLAG_ONGOING_EVENT
        }
        
        return notification
    }

    /**
     * Start location tracking
     */
    private fun startLocationTracking() {
        if (isTracking) {
            Log.d(TAG, "Already tracking")
            return
        }

        try {
            // Basic location permission check
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                if (checkSelfPermission(android.Manifest.permission.ACCESS_FINE_LOCATION) 
                    != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                    Log.e(TAG, "Location permission not granted")
                    return
                }
            }
            
            // Android 13+ background location permission check
            if (isAndroid13OrHigher) {
                if (checkSelfPermission(android.Manifest.permission.ACCESS_BACKGROUND_LOCATION) 
                    != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                    Log.w(TAG, "Android 13+: Background location permission not granted")
                    Log.w(TAG, "Background location tracking may not work properly")
                    // Continue but warn
                } else {
                    Log.d(TAG, "Android 13+: Background location permission granted")
                }
            }

            // Get settings
            val settings = getLocationSettings()
            Log.d(TAG, "Location settings loaded: $settings")
            
            // Start location updates
            locationManager.requestLocationUpdates(
                LocationManager.GPS_PROVIDER,
                settings.fastestInterval, // Minimum time between updates
                settings.distanceFilter, // Minimum distance between updates
                this,
                Looper.getMainLooper()
            )
            
            Log.d(TAG, "Location tracking started with settings: interval=${settings.interval}ms, distance=${settings.distanceFilter}m")

            isTracking = true
            startTime = System.currentTimeMillis()
            locationCount = 0
            Log.d(TAG, "Location tracking started")
            
            // Start periodic location requests
            startPeriodicLocationRequests(settings.interval)
            
            // Update notification - startup message
            updateNotification("Location tracking started - GPS active | Accuracy: ${settings.accuracy} | Interval: ${settings.interval/1000}s")
            
        } catch (e: SecurityException) {
            Log.e(TAG, "Security exception: ${e.message}")
        } catch (e: Exception) {
            Log.e(TAG, "Error starting location tracking: ${e.message}")
        }
    }

    /**
     * Stop location tracking
     */
    private fun stopLocationTracking() {
        if (!isTracking) return

        try {
            locationManager.removeUpdates(this)
            stopPeriodicLocationRequests()
            isTracking = false
            Log.d(TAG, "Location tracking stopped")
        } catch (e: Exception) {
            Log.e(TAG, "Error stopping location tracking: ${e.message}")
        }
    }

    /**
     * Update notification
     * Android 8+ compatible, reduces unnecessary updates
     */
    private fun updateNotification(contentText: String) {
        try {
            // Android 8+ notification update
            if (isAndroid8OrHigher) {
                val notification = createNotification(contentText)
                val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
                
                // Notification permission check (Android 13+)
                if (isAndroid13OrHigher) {
                    if (manager.areNotificationsEnabled()) {
                        // Additional protection for Android 16: Make notification undeletable
                        manager.notify(NOTIFICATION_ID, notification)
                        
                        // Additional security: Check notification again
                        val activeNotifications = manager.activeNotifications
                        val ourNotification = activeNotifications.find { it.id == NOTIFICATION_ID }
                        if (ourNotification == null) {
                            Log.w(TAG, "Notification was removed, recreating...")
                            manager.notify(NOTIFICATION_ID, notification)
                        }
                        
                        Log.d(TAG, "Android 13+ notification updated: $contentText")
                    } else {
                        Log.w(TAG, "Android 13+: Notifications are disabled by user")
                    }
                } else {
                    manager.notify(NOTIFICATION_ID, notification)
                    Log.d(TAG, "Android 8-12 notification updated: $contentText")
                }
            } else {
                Log.d(TAG, "Android 7 and below: No notification update needed")
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error updating notification: ${e.message}")
        }
    }

    // ==================== LOCATION LISTENER METHODS ====================

    override fun onLocationChanged(location: Location) {
        try {
            Log.d(TAG, "onLocationChanged called: lat=${location.latitude}, lng=${location.longitude}, accuracy=${location.accuracy}")
            
            // Location quality check (from settings)
            val settings = getLocationSettings()
            if (location.accuracy > settings.maxAccuracyThreshold) {
                Log.w(TAG, "Location accuracy too low: ${location.accuracy}m (threshold: ${settings.maxAccuracyThreshold}m), skipping")
                return
            }
            
            // Compare with last location (skip if too close)
            val currentLastLocation = lastLocation
            if (currentLastLocation != null) {
                val distance = location.distanceTo(currentLastLocation)
                if (distance < 5) { // Less than 5 meter change
                    Log.d(TAG, "Location change too small: ${distance}m, skipping")
                    return
                }
            }
            
            lastLocation = location
            locationCount++
            
            // Send to React Native
            sendLocationToReactNative(location)
            
            // Update notification - OPTIMIZE: Update every 10 locations
            // Reduces unnecessary notification updates, improves performance
            if (locationCount % 10 == 0 || locationCount <= 5) {
                val timeAgo = formatTimeAgo(System.currentTimeMillis() - location.time)
                val accuracyText = if (location.accuracy < 10) "High" else if (location.accuracy < 50) "Medium" else "Low"
                val notificationText = "Last location: ${timeAgo} | Accuracy: ${accuracyText} | Total: ${locationCount} locations"
                updateNotification(notificationText)
                // Log only on important updates
                if (locationCount % 50 == 0) {
                    Log.d(TAG, "Notification updated (every 50 locations): $locationCount")
                }
            }
            
        } catch (e: Exception) {
            Log.e(TAG, "Error in onLocationChanged: ${e.message}")
        }
    }

    override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {
        Log.d(TAG, "Location provider status changed: $provider, status: $status")
    }

    override fun onProviderEnabled(provider: String) {
        Log.d(TAG, "Location provider enabled: $provider")
    }

    override fun onProviderDisabled(provider: String) {
        Log.w(TAG, "Location provider disabled: $provider")
    }

    // ==================== PERIODIC LOCATION REQUESTS ====================

    /**
     * Start periodic location requests
     */
    private fun startPeriodicLocationRequests(intervalMs: Long) {
        try {
            Log.d(TAG, "Starting periodic location requests with interval: ${intervalMs}ms")
            
            // Stop previous timer
            stopPeriodicLocationRequests()
            
            // Start new timer
            locationTimer = Timer()
            locationTimer?.scheduleAtFixedRate(object : TimerTask() {
                override fun run() {
                    try {
                        Log.d(TAG, "Periodic location request triggered")
                        requestCurrentLocation()
                    } catch (e: Exception) {
                        Log.e(TAG, "Error in periodic location request: ${e.message}")
                    }
                }
            }, 0, intervalMs) // Start immediately, then repeat based on interval
            
            Log.d(TAG, "Periodic location requests started successfully")
        } catch (e: Exception) {
            Log.e(TAG, "Error starting periodic location requests: ${e.message}")
        }
    }

    /**
     * Stop periodic location requests
     */
    private fun stopPeriodicLocationRequests() {
        try {
            locationTimer?.cancel()
            locationTimer = null
            Log.d(TAG, "Periodic location requests stopped")
        } catch (e: Exception) {
            Log.e(TAG, "Error stopping periodic location requests: ${e.message}")
        }
    }

    /**
     * Get current location and send
     */
    private fun requestCurrentLocation() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                if (checkSelfPermission(android.Manifest.permission.ACCESS_FINE_LOCATION) 
                    != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                    Log.e(TAG, "Location permission not granted for periodic request")
                    return
                }
            }
            
            // Get last known location
            val lastKnownLocation = locationManager.getLastKnownLocation(LocationManager.GPS_PROVIDER)
            if (lastKnownLocation != null) {
                Log.d(TAG, "Last known location found: lat=${lastKnownLocation.latitude}, lng=${lastKnownLocation.longitude}")
                
                // Location quality check (from settings)
                val settings = getLocationSettings()
                if (lastKnownLocation.accuracy <= settings.maxAccuracyThreshold) {
                    sendLocationToReactNative(lastKnownLocation)
                } else {
                    Log.w(TAG, "Last known location accuracy too low: ${lastKnownLocation.accuracy}m (threshold: ${settings.maxAccuracyThreshold}m)")
                }
            } else {
                Log.d(TAG, "No last known location available")
                
                // If no last location, make single location request
                locationManager.requestSingleUpdate(LocationManager.GPS_PROVIDER, object : LocationListener {
                    override fun onLocationChanged(location: Location) {
                        Log.d(TAG, "Single update location received: lat=${location.latitude}, lng=${location.longitude}")
                        val settings = getLocationSettings()
                        if (location.accuracy <= settings.maxAccuracyThreshold) {
                            sendLocationToReactNative(location)
                        }
                    }
                    
                    override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
                    override fun onProviderEnabled(provider: String) {}
                    override fun onProviderDisabled(provider: String) {}
                }, Looper.getMainLooper())
            }
        } catch (e: SecurityException) {
            Log.e(TAG, "Security exception in requestCurrentLocation: ${e.message}")
        } catch (e: Exception) {
            Log.e(TAG, "Error in requestCurrentLocation: ${e.message}")
        }
    }

    // ==================== REACT NATIVE BRIDGE ====================

    /**
     * Send location to React Native
     */
    private fun sendLocationToReactNative(location: Location) {
        try {
            if (reactContext == null) {
                Log.e(TAG, "React context is null, cannot send location")
                return
            }

            val locationData: WritableMap = Arguments.createMap().apply {
                putDouble("latitude", location.latitude)
                putDouble("longitude", location.longitude)
                putDouble("accuracy", location.accuracy.toDouble())
                putDouble("altitude", location.altitude)
                putDouble("heading", location.bearing.toDouble()) // Android bearing is correct
                putDouble("speed", location.speed.toDouble())
                // Fix timestamp: Use System.currentTimeMillis() (UTC time)
                putDouble("timestamp", System.currentTimeMillis().toDouble())
            }

            Log.d(TAG, "Sending location to React Native: lat=${location.latitude}, lng=${location.longitude}")

            reactContext?.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                ?.emit("onLocationUpdate", locationData)

        } catch (e: Exception) {
            Log.e(TAG, "Error sending location to React Native: ${e.message}")
        }
    }

    // ==================== SETTINGS MANAGEMENT ====================

    /**
     * Get location settings from SharedPreferences
     * NOTE: These settings are updated from React Native
     */
    private fun getLocationSettings(): LocationSettingsData {
        return try {
            val prefs = getSharedPreferences("location_settings", Context.MODE_PRIVATE)
            val settings = LocationSettingsData(
                interval = prefs.getLong("location_interval", 60000L),
                accuracy = prefs.getString("location_accuracy", "high") ?: "high",
                maxAccuracyThreshold = prefs.getFloat("max_accuracy_threshold", 100f),
                distanceFilter = prefs.getFloat("distance_filter", 10f),
                enableHighAccuracy = prefs.getBoolean("enable_high_accuracy", true),
                fastestInterval = prefs.getLong("fastest_interval", 5000L)
            )
            
            Log.d(TAG, "Settings loaded from SharedPreferences: $settings")
            settings
        } catch (e: Exception) {
            Log.e(TAG, "Error getting location settings: ${e.message}")
            LocationSettingsData() // Default values
        }
    }

    /**
     * Location settings data class
     */
    data class LocationSettingsData(
        val interval: Long = 60000L,
        val accuracy: String = "high",
        val maxAccuracyThreshold: Float = 100f, // Maximum acceptable accuracy (meters)
        val distanceFilter: Float = 10f,
        val enableHighAccuracy: Boolean = true,
        val fastestInterval: Long = 5000L
    )

    // ==================== UTILITY METHODS ====================

    /**
     * Format time (e.g., "2min ago")
     */
    private fun formatTimeAgo(timeMs: Long): String {
        val seconds = timeMs / 1000
        val minutes = seconds / 60
        val hours = minutes / 60
        
        return when {
            hours > 0 -> "${hours}h ago"
            minutes > 0 -> "${minutes}min ago"
            else -> "${seconds}s ago"
        }
    }

    /**
     * Set React context
     */
    fun setReactContext(context: ReactApplicationContext) {
        this.reactContext = context
    }

    /**
     * Battery optimization check
     */
    private fun checkBatteryOptimization() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                val powerManager = getSystemService(Context.POWER_SERVICE) as android.os.PowerManager
                if (!powerManager.isIgnoringBatteryOptimizations(packageName)) {
                    Log.w(TAG, "Battery optimization is enabled - service may be killed")
                    Log.w(TAG, "User should disable battery optimization for this app")
                } else {
                    Log.d(TAG, "Battery optimization is disabled - service should run normally")
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error checking battery optimization: ${e.message}")
        }
    }
}