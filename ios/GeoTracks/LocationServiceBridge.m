#import <React/RCTBridgeModule.h>
#import <React/RCTEventEmitter.h>

/**
 * REACT NATIVE BRIDGE MODULE - iOS
 * 
 * This bridge module:
 * - Exposes iOS LocationServiceModule methods to React Native
 * - Handles method calls from JavaScript to native iOS code
 * - Provides promise-based async communication
 * - Enables event emission from native to React Native
 */

@interface RCT_EXTERN_MODULE(LocationServiceModule, RCTEventEmitter)

/**
 * Start location tracking service
 * Returns: Promise with success/error result
 */
RCT_EXTERN_METHOD(startLocationService:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

/**
 * Stop location tracking service
 * Returns: Promise with success/error result
 */
RCT_EXTERN_METHOD(stopLocationService:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

/**
 * Check if location service is currently running
 * Returns: Promise with boolean status
 */
RCT_EXTERN_METHOD(isLocationServiceRunning:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

/**
 * Update location tracking interval (legacy method)
 * Parameters: intervalMs - Location update interval in milliseconds
 */
RCT_EXTERN_METHOD(updateLocationInterval:(NSNumber)intervalMs)

/**
 * Update comprehensive location settings
 * Parameters: settings - Dictionary containing all location configuration
 */
RCT_EXTERN_METHOD(updateLocationSettings:(NSDictionary)settings)

/**
 * Restart location service (for setting changes)
 * Returns: Promise with success/error result
 */
RCT_EXTERN_METHOD(restartLocationService:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

/**
 * Get service statistics and status information
 * Returns: Promise with service stats object
 */
RCT_EXTERN_METHOD(getServiceStats:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

/**
 * Check Background App Refresh status on iOS
 * Returns: Promise with refresh status information
 */
RCT_EXTERN_METHOD(checkBackgroundAppRefreshStatus:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

/**
 * Open iOS Settings for Background App Refresh configuration
 * Returns: Promise with success/error result
 */
RCT_EXTERN_METHOD(openBackgroundAppRefreshSettings:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)

@end
