// 📄 App.tsx — Main application entry point with splash screen, permission handling, and navigation flow.

import React, { useState, useEffect } from 'react';
import { LogBox } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// Components
import SplashScreen from './src/components/SplashScreen';
import PermissionErrorScreen from './src/components/PermissionErrorScreen';
import ImprovedHomeScreen from './src/screens/ImprovedHomeScreen';
import ErrorBoundary from './src/components/ErrorBoundary';
import StatusBarManager from './src/components/StatusBarManager';

// Hooks
import { usePermissions } from './src/hooks/usePermissions';

// Services
import { NotificationService } from './src/services/NotificationService';
import { BackgroundLocationService } from './src/services/BackgroundLocationService';
import { SyncService } from './src/services/SyncService';

// i18n
import { loadSavedLanguage, I18nProvider } from './src/i18n/index';

// Theme
import { ThemeProvider } from './src/contexts/ThemeContext';

type AppState = 'splash' | 'error' | 'home';

/**
 * Main App component that manages application state and navigation flow.
 * Handles splash screen, permission requests, and main app rendering.
 */
function App() {
  const [appState, setAppState] = useState<AppState>('splash');

  // Hide popup errors in development mode
  useEffect(() => {
    if (__DEV__) {
      LogBox.ignoreLogs([
        'Unable to display loading message because react activity isn\'t active',
        'WindowManager$BadTokenException',
      ]);
    }
  }, []);
  
  const {
    permissions,
    error,
    loading,
    checking,
    checkPermissions,
  } = usePermissions();

  // Initialize services
  useEffect(() => {
    const initializeServices = async () => {
      try {
        // Initialize i18n
        await loadSavedLanguage();
        console.log('✅ i18n initialized');

        // Initialize NotificationService
        await NotificationService.getInstance().initialize();
        console.log('✅ NotificationService initialized');

        // Initialize BackgroundLocationService
        const backgroundService = BackgroundLocationService.getInstance();
        await backgroundService.initialize();
        console.log('✅ BackgroundLocationService initialized');
        
        // Initialize SyncService
        try {
          const syncService = SyncService.getInstance();
          await syncService.start();
          console.log('✅ SyncService initialized');
        } catch (syncError) {
          console.error('⚠️ SyncService initialization error (continuing):', syncError);
          // SyncService error does not stop the app
        }
        
        // Event listeners will be set up in BackgroundLocationService
        // We don't do double setup in App.tsx
        
      } catch (err) {
        console.error('Service initialization error:', err);
      }
    };

    initializeServices();
  }, []);


  // Splash screen is automatically shown at app startup

  /**
   * Handles splash screen completion and initiates permission checking.
   */
  const handleSplashFinish = () => {
    console.log('🚀 Splash screen finished, starting permission check');
    
    // Check permissions (only once)
    if (!permissions && !checking) {
      checkPermissions();
    }
  };

  // Redirect based on status when permissions are checked
  useEffect(() => {
    if (permissions) {
      console.log('🔍 Evaluating permission status:', {
        allGranted: permissions.allGranted,
        hasError: !!error,
        locationWhenInUse: permissions.locationWhenInUse.granted,
        locationAlways: permissions.locationAlways.granted,
        notification: permissions.notification.granted
      });
      
      // Only basic location permission is sufficient (locationAlways is optional)
      const hasBasicLocationPermission = permissions.locationWhenInUse.granted;
      
      if (permissions.allGranted || hasBasicLocationPermission) {
        console.log('✅ Sufficient permissions granted, redirecting to main page');
        setAppState('home');
      } else {
        // Location permissions not granted, redirect to error page
        console.log('❌ Location permissions not granted, redirecting to error page');
        setAppState('error');
      }
    }
  }, [permissions, error]);

  /**
   * Renders the appropriate screen based on current application state.
   * Returns splash, error screen, or main home screen.
   */
  const renderCurrentScreen = () => {
    switch (appState) {
      case 'splash':
        return <SplashScreen onFinish={handleSplashFinish} />;
      case 'error':
        return error ? (
          <PermissionErrorScreen
            error={error}
            permissions={permissions}
            onPermissionsGranted={() => setAppState('home')}
            loading={loading || checking}
          />
        ) : (
          <SplashScreen onFinish={handleSplashFinish} />
        );
      case 'home':
        return <ImprovedHomeScreen />;
      default:
        return <SplashScreen onFinish={handleSplashFinish} />;
    }
  };

  return (
    <ErrorBoundary>
      <I18nProvider>
        <ThemeProvider>
          <SafeAreaProvider>
            <StatusBarManager appState={appState} />
            {renderCurrentScreen()}
          </SafeAreaProvider>
        </ThemeProvider>
      </I18nProvider>
    </ErrorBoundary>
  );
}

export default App;
