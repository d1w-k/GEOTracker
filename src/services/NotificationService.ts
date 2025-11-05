// 📄 services/NotificationService.ts — Notification service with cross-platform support and i18n integration.

import { Platform } from 'react-native';
import notifee, { AndroidImportance, AndroidVisibility } from '@notifee/react-native';
import { t } from '../i18n';

export interface NotificationConfig {
  title: string;
  message: string;
  channelId?: string;
  channelName?: string;
  importance?: 'low' | 'min' | 'default' | 'high' | 'max';
  priority?: 'min' | 'low' | 'default' | 'high' | 'max';
}

class NotificationService {
  private static instance: NotificationService;
  private isInitialized = false;

  private constructor() {}

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  /**
   * Initialize NotificationService
   */
  public async initialize(): Promise<void> {
    if (this.isInitialized) {
      console.log('NotificationService already initialized');
      return;
    }

    try {
      // Create notification channel for Android
      if (Platform.OS === 'android') {
        await this.createNotificationChannel();
      }

      // Set up background event handler (required for notifee)
      this.setupBackgroundEventHandler();
      
      // Set up foreground event handler (when app is open)
      this.setupForegroundEventHandler();

      this.isInitialized = true;
      console.log('NotificationService started');
    } catch (error) {
      console.error('NotificationService initialization error:', error);
    }
  }

  /**
   * Set up background event handler
   * Required for notifee - for notification operations in background
   */
  private setupBackgroundEventHandler(): void {
    try {
      notifee.onBackgroundEvent(async ({ type, detail }) => {
        console.log('📱 Background notification event:', { type, detail });
        
        // When notification is pressed in background
        if (type === 1) { // EventType.PRESS
          console.log('📱 Background notification pressed:', detail.notification);
          
          // If location tracking notification is pressed
          if (detail.notification?.data?.isPersistent === 'true') {
            console.log('📍 Location tracking notification pressed - opening app');
            // Deep link can be used to open app
            // For now just log
          }
        }
        
        // When notification is dismissed in background
        if (type === 2) { // EventType.DISMISS
          console.log('📱 Background notification dismissed:', detail.notification);
        }
        
        // When notification action button is pressed in background
        if (type === 3) { // EventType.ACTION_PRESS
          console.log('📱 Background notification action pressed:', detail.notification);
        }
      });
      
      console.log('✅ Background event handler set up');
    } catch (error) {
      console.error('❌ Background event handler setup error:', error);
    }
  }

  /**
   * Set up foreground event handler
   * For notification clicks when app is open
   */
  private setupForegroundEventHandler(): void {
    try {
      notifee.onForegroundEvent(({ type, detail }) => {
        console.log('📱 Foreground notification event:', { type, detail });
        
        // When notification is pressed while app is open
        if (type === 1) { // EventType.PRESS
          console.log('📱 Foreground notification pressed:', detail.notification);
          
          // If location tracking notification is pressed
          if (detail.notification?.data?.isPersistent === 'true') {
            console.log('📍 Location tracking notification pressed - app is already open');
            // App is already open, no special action needed
          }
        }
        
        // When notification is dismissed while app is open
        if (type === 2) { // EventType.DISMISS
          console.log('📱 Foreground notification dismissed:', detail.notification);
        }
        
        // When notification action button is pressed while app is open
        if (type === 3) { // EventType.ACTION_PRESS
          console.log('📱 Foreground notification action pressed:', detail.notification);
        }
      });
      
      console.log('✅ Foreground event handler set up');
    } catch (error) {
      console.error('❌ Foreground event handler setup error:', error);
    }
  }

  /**
   * Create notification channel for Android
   * Android 8+ REQUIRED: Notification channel required for foreground service
   */
  private async createNotificationChannel(): Promise<void> {
    try {
      // Main notification channel (for normal notifications)
      await notifee.createChannel({
        id: 'location-updates',
        name: 'Location Updates',
        description: 'Notifications for location tracking updates',
        importance: AndroidImportance.HIGH,
        visibility: AndroidVisibility.PUBLIC,
        sound: 'default',
        vibration: true,
      });

      // Foreground service channel (Android 8+ REQUIRED)
      // Google Play policy: Continuous notification must be shown during location tracking
      await notifee.createChannel({
        id: 'location_tracking_channel',
        name: 'Location Tracking',
        description: 'Background location tracking service',
        importance: AndroidImportance.LOW,
        visibility: AndroidVisibility.PUBLIC,
        // sound parameter removed - not needed for silent channel
        vibration: false, // No vibration
      });
      
      console.log('✅ Android 8+ notification channels created: location-updates, location_tracking_channel');
    } catch (error) {
      console.error('❌ Notification channel creation error:', error);
    }
  }

  /**
   * Send notification
   * Android 8+ compatible, compliant with Google Play policies
   */
  public async sendNotification(config: NotificationConfig, notificationId?: string): Promise<void> {
    if (!this.isInitialized) {
      console.warn('NotificationService not initialized, call initialize() first');
      return;
    }

    try {
      // Special settings for persistent notification
      const isPersistent = notificationId === 'persistent-location-tracking';
      const channelId = config.channelId || (isPersistent ? 'location_tracking_channel' : 'location-updates');
      
      await notifee.displayNotification({
        id: notificationId || 'persistent-location-tracking',
        title: config.title,
        body: config.message,
        data: {
          channelId: channelId,
          isPersistent: isPersistent.toString(), // Convert boolean to string
        },
        android: {
          channelId: channelId,
          importance: isPersistent ? AndroidImportance.LOW : AndroidImportance.HIGH,
          visibility: AndroidVisibility.PUBLIC,
          sound: isPersistent ? undefined : 'default', // Persistent notification silent
          vibrationPattern: isPersistent ? undefined : [300, 500], // Persistent notification no vibration
          smallIcon: 'ic_launcher',
          largeIcon: 'ic_launcher',
          ongoing: isPersistent, // REQUIRED: Notification must stay on screen while service is running
          autoCancel: !isPersistent, // REQUIRED: Persistent notification doesn't auto-cancel, only closes when service stops
          showTimestamp: true,
          showChronometer: isPersistent, // Show chronometer (shows how long it has been running)
          onlyAlertOnce: true, // Only sound once (doesn't disturb user)
        },
      });
      
      console.log('📱 Notification sent:', config.title, isPersistent ? '(Persistent - Android 8+ required)' : '(Normal)');
    } catch (error) {
      console.error('❌ Notification send error:', error);
    }
  }


  /**
   * Permission error notification
   */
  public async sendPermissionErrorNotification(): Promise<void> {
    await this.sendNotification({
      title: t('notifications.permissionRequiredTitle'),
      message: t('notifications.permissionRequiredMessage'),
      channelId: 'location-updates',
    });
  }

  /**
   * Check notification permission
   */
  public async checkNotificationPermission(): Promise<boolean> {
    try {
      const settings = await notifee.getNotificationSettings();
      return settings.authorizationStatus === 1; // AuthorizationStatus.AUTHORIZED
    } catch (error) {
      console.error('Notification permission check error:', error);
      return false;
    }
  }

  /**
   * Request notification permission
   */
  public async requestNotificationPermission(): Promise<boolean> {
    try {
      const settings = await notifee.requestPermission();
      return settings.authorizationStatus === 1; // AuthorizationStatus.AUTHORIZED
    } catch (error) {
      console.error('Notification permission request error:', error);
      return false;
    }
  }

  /**
   * Clear all notifications
   */
  public async clearAllNotifications(): Promise<void> {
    try {
      await notifee.cancelAllNotifications();
      console.log('All notifications cleared');
    } catch (error) {
      console.error('Notification clear error:', error);
    }
  }

  /**
   * Cancel specific notification
   */
  public async cancelNotification(id: string): Promise<void> {
    try {
      await notifee.cancelNotification(id);
      console.log(`Notification cancelled: ${id}`);
    } catch (error) {
      console.error(`Notification cancel error (${id}):`, error);
    }
  }

}

export { NotificationService };
