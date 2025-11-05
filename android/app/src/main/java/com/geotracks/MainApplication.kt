package com.geotracks

import android.app.Application
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.geotracks.BuildConfig

/**
 * MAIN APPLICATION CLASS - Android
 * 
 * This class:
 * - Initializes React Native host and packages
 * - Registers custom native modules (LocationServicePackage)
 * - Configures development mode settings
 * - Handles React Native application lifecycle
 */
class MainApplication : Application(), ReactApplication {

  /**
   * Initialize React Native host with custom packages
   * Registers LocationServicePackage for native module access
   */
  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          // Packages that cannot be autolinked yet can be added manually here, for example:
          // add(MyReactNativePackage())
          add(LocationServicePackage())
        },
    )
  }

  /**
   * Application initialization
   * Configures development settings and loads React Native
   */
  override fun onCreate() {
    super.onCreate()
    
    // Prevent popup errors in development mode
    if (BuildConfig.DEBUG) {
      // Disable React Native dev loading view
      System.setProperty("react.native.dev.loading", "false")
    }
    
    loadReactNative(this)
  }
}
