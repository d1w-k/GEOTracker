package com.geotracks

import android.content.Context
import android.content.Intent
import android.util.Log
import com.facebook.react.bridge.*
import com.facebook.react.modules.core.DeviceEventManagerModule

/**
 * REACT NATIVE BRIDGE MODULE
 * 
 * This module:
 * - Acts as bridge between React Native and Native Android
 * - Starts/stops service
 * - Updates settings
 * - Checks service status
 */
class LocationServiceModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {
    
    companion object {
        private const val TAG = "LocationServiceModule"
        
        // Static React context reference (for access from Service)
        var reactContext: ReactApplicationContext? = null
            private set
            
        // Android API level checks
        private val isAndroid8OrHigher = android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O
    }

    init {
        // Set static reference
        LocationServiceModule.reactContext = reactApplicationContext
        Log.d(TAG, "LocationServiceModule initialized")
    }

    override fun getName(): String = "LocationServiceModule"

    /**
     * Start service
     */
    @ReactMethod
    fun startLocationService(promise: Promise) {
        try {
            Log.d(TAG, "Starting location service...")
            
            val intent = Intent(reactApplicationContext, LocationForegroundService::class.java)
            
            // Android 8+ için ZORUNLU: startForegroundService kullan
            // Sistem, bildirim yoksa servisi birkaç saniye içinde durdurabilir
            if (isAndroid8OrHigher) {
                Log.d(TAG, "Android 8+ detected: Using startForegroundService (notification required)")
                reactApplicationContext.startForegroundService(intent)
            } else {
                Log.d(TAG, "Android 7 and below: Using startService")
                reactApplicationContext.startService(intent)
            }
            
            Log.d(TAG, "Location service started successfully")
            promise.resolve("Service started")
            
        } catch (e: Exception) {
            Log.e(TAG, "Error starting location service: ${e.message}")
            promise.reject("ERROR", e.message)
        }
    }

    /**
     * Stop service
     * Android 8+ compatible, notification closes automatically
     */
    @ReactMethod
    fun stopLocationService(promise: Promise) {
        try {
            Log.d(TAG, "Stopping location service...")
            
            val intent = Intent(reactApplicationContext, LocationForegroundService::class.java)
            reactApplicationContext.stopService(intent)
            
            // Android 8+: Notification closes automatically when service stops
            // Google Play policy: Notification must close when service stops
            Log.d(TAG, "Android 8+ compatible: Service stopped, notification will be cleared automatically")
            
            Log.d(TAG, "Location service stopped successfully")
            promise.resolve("Service stopped")
            
        } catch (e: Exception) {
            Log.e(TAG, "Error stopping location service: ${e.message}")
            promise.reject("ERROR", e.message)
        }
    }

    /**
     * Check service status
     */
    @ReactMethod
    fun isLocationServiceRunning(promise: Promise) {
        try {
            val isRunning = LocationForegroundService.isServiceRunning()
            Log.d(TAG, "Service running status: $isRunning")
            promise.resolve(isRunning)
        } catch (e: Exception) {
            Log.e(TAG, "Error checking service status: ${e.message}")
            promise.reject("ERROR", e.message)
        }
    }

    /**
     * Update location interval (legacy method - for compatibility)
     */
    @ReactMethod
    fun updateLocationInterval(intervalMs: Int) {
        Log.d(TAG, "Updating location interval to: ${intervalMs}ms")
        try {
            val prefs = reactApplicationContext.getSharedPreferences("location_settings", Context.MODE_PRIVATE)
            prefs.edit().putLong("location_interval", intervalMs.toLong()).apply()
            Log.d(TAG, "Location interval updated successfully")
        } catch (e: Exception) {
            Log.e(TAG, "Error updating location interval: ${e.message}")
        }
    }

    /**
     * Update all location settings
     */
    @ReactMethod
    fun updateLocationSettings(settings: ReadableMap) {
        Log.d(TAG, "Updating location settings: $settings")
        try {
            val prefs = reactApplicationContext.getSharedPreferences("location_settings", Context.MODE_PRIVATE)
            val editor = prefs.edit()
            
            // Location settings
            if (settings.hasKey("locationInterval")) {
                editor.putLong("location_interval", settings.getInt("locationInterval").toLong())
            }
            if (settings.hasKey("locationAccuracy")) {
                editor.putString("location_accuracy", settings.getString("locationAccuracy"))
            }
            if (settings.hasKey("maxAccuracyThreshold")) {
                editor.putFloat("max_accuracy_threshold", settings.getDouble("maxAccuracyThreshold").toFloat())
            }
            if (settings.hasKey("distanceFilter")) {
                editor.putFloat("distance_filter", settings.getDouble("distanceFilter").toFloat())
            }
            if (settings.hasKey("enableHighAccuracy")) {
                editor.putBoolean("enable_high_accuracy", settings.getBoolean("enableHighAccuracy"))
            }
            if (settings.hasKey("fastestInterval")) {
                editor.putLong("fastest_interval", settings.getInt("fastestInterval").toLong())
            }
            
            editor.apply()
            Log.d(TAG, "Location settings updated successfully")
        } catch (e: Exception) {
            Log.e(TAG, "Error updating location settings: ${e.message}")
        }
    }

    /**
     * Restart service (for setting changes)
     */
    @ReactMethod
    fun restartLocationService(promise: Promise) {
        try {
            Log.d(TAG, "Restarting location service...")
            
            // Stop first (sync)
            try {
                val intent = Intent(reactApplicationContext, LocationForegroundService::class.java)
                reactApplicationContext.stopService(intent)
                Log.d(TAG, "Service stopped for restart")
            } catch (e: Exception) {
                Log.w(TAG, "Error stopping service for restart: ${e.message}")
            }
            
            // Wait briefly
            Thread.sleep(1000)
            
            // Restart
            startLocationService(promise)
            
        } catch (e: Exception) {
            Log.e(TAG, "Error restarting location service: ${e.message}")
            promise.reject("ERROR", e.message)
        }
    }

    /**
     * Get service statistics
     */
    @ReactMethod
    fun getServiceStats(promise: Promise) {
        try {
            val stats = Arguments.createMap().apply {
                putBoolean("isRunning", LocationForegroundService.isServiceRunning())
                putDouble("uptime", System.currentTimeMillis().toDouble())
            }
            
            Log.d(TAG, "Service stats: $stats")
            promise.resolve(stats)
        } catch (e: Exception) {
            Log.e(TAG, "Error getting service stats: ${e.message}")
            promise.reject("ERROR", e.message)
        }
    }
}