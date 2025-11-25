// 📄 ImprovedHomeScreen.tsx — Main application screen with tabbed interface for location tracking, history, and settings.
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  Platform,
  Image,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import ModernTabContainer from '../components/ModernTabContainer';
import LocationHistory from '../components/LocationHistory';
import SimplifiedSettingsScreen from './SimplifiedSettingsScreen';
import JoinEventScreen from './JoinEventScreen';
import { useI18n } from '../i18n/index';
import { useBackgroundLocation } from '../hooks/useBackgroundLocation';
import { PermissionService, PermissionResult } from '../services/PermissionService';
import { EventService } from '../services/EventService';
import { ApiService } from '../services/ApiService';
import { SyncService } from '../services/SyncService';
import { EventInfo, EventStatus } from '../types/EventTypes';

// Modern UI Components
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import StatusIndicator from '../components/ui/StatusIndicator';
import LoadingSpinner from '../components/ui/LoadingSpinner';
import Icon from '../components/ui/Icon';
import { Title, Body, Caption, Label } from '../components/ui/Text';

// Theme
import { semanticColors, semanticSpacing } from '../theme';
import { useThemeContext } from '../contexts/ThemeContext';
import useResponsive from '../hooks/useResponsive';

const ImprovedHomeScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'location' | 'history' | 'settings' | 'event' | 'statistics'>('location');
  const [showJoinEvent, setShowJoinEvent] = useState(false);
  const { t } = useI18n();

  // Theme and responsive hooks
  const { theme, isDark, toggleTheme } = useThemeContext();
  const { getResponsiveValue } = useResponsive();
  
  // Event service
  const eventService = EventService.getInstance();
  const [eventStatus, setEventStatus] = useState<EventStatus | null>(null);
  const [currentEvent, setCurrentEvent] = useState<EventInfo | null>(null);

  // Tab definitions - Different tabs when event is joined
  const tabs = useMemo(() => eventStatus?.isJoined ? [
    {
      id: 'event',
      icon: '📅',
      label: t('event.titleShort'),
      accessibilityLabel: 'Event Tab',
      accessibilityHint: 'Double tap to view event tracking',
    },
    {
      id: 'statistics',
      icon: '📊',
      label: t('event.statistics'),
      accessibilityLabel: 'Statistics Tab',
      accessibilityHint: 'Double tap to view statistics',
    },
    {
      id: 'settings',
      icon: '⚙️',
      label: t('settings.title'),
      accessibilityLabel: 'Settings Tab',
      accessibilityHint: 'Double tap to view app settings and preferences',
    },
  ] : [
    {
      id: 'location',
      icon: '📍',
      label: t('home.title'),
      accessibilityLabel: 'Current Location Tab',
      accessibilityHint: 'Double tap to view current location and tracking controls',
    },
    {
      id: 'history',
      icon: '📊',
      label: t('debug.locationHistory'),
      accessibilityLabel: 'Location History Tab',
      accessibilityHint: 'Double tap to view location history and statistics',
    },
    {
      id: 'settings',
      icon: '⚙️',
      label: t('settings.title'),
      accessibilityLabel: 'Settings Tab',
      accessibilityHint: 'Double tap to view app settings and preferences',
    },
  ], [eventStatus?.isJoined, t]);
  
  // Network monitoring
  const apiService = ApiService.getInstance();
  const syncService = SyncService.getInstance();
  const [isOnline, setIsOnline] = useState(true);
  const [syncStatus, setSyncStatus] = useState<any>(null);
  
  // Background location hook
  const {
    isRunning,
    startBackgroundTracking,
    stopBackgroundTracking,
    location,
    error,
    loading,
    getCurrentLocation,
    hasPermission,
    locationCount,
  } = useBackgroundLocation();

  // Permission states with proper typing
  const [permissions, setPermissions] = useState<PermissionResult | null>(null);

  // Timer state for tracking elapsed time
  const [trackingStartTime, setTrackingStartTime] = useState<number | null>(null);
  const [elapsedTime, setElapsedTime] = useState<number>(0);

  const TRACKING_START_TIME_KEY = 'tracking_start_time';

  // Load saved tracking start time on mount and when isRunning changes
  useEffect(() => {
    const loadTrackingStartTime = async () => {
      try {
        const savedStartTime = await AsyncStorage.getItem(TRACKING_START_TIME_KEY);
        
        if (savedStartTime) {
          const startTime = parseInt(savedStartTime, 10);
          
          // Wait a bit for isRunning to be set from hook
          await new Promise<void>(resolve => setTimeout(() => resolve(), 1500));
          
          if (isRunning) {
            // Tracking is running - load and restore timer
            setTrackingStartTime(startTime);
            // Calculate elapsed time from saved start time to now
            const now = Date.now();
            const elapsed = Math.floor((now - startTime) / 1000);
            setElapsedTime(elapsed);
            console.log('✅ Tracking timer restored from storage:', {
              startTime: new Date(startTime).toISOString(),
              now: new Date(now).toISOString(),
              elapsedSeconds: elapsed,
              elapsedMinutes: Math.floor(elapsed / 60),
              elapsedHours: Math.floor(elapsed / 3600)
            });
          } else {
            // Tracking is not running but start time exists - clear it
            await AsyncStorage.removeItem(TRACKING_START_TIME_KEY);
            setTrackingStartTime(null);
            setElapsedTime(0);
            console.log('✅ Cleared tracking start time (tracking not running)');
          }
        } else if (isRunning) {
          // No saved start time but tracking is running - create new one
          const startTime = Date.now();
          setTrackingStartTime(startTime);
          setElapsedTime(0);
          await AsyncStorage.setItem(TRACKING_START_TIME_KEY, startTime.toString());
          console.log('✅ Created new tracking start time:', startTime);
        }
      } catch (err) {
        console.error('Error loading tracking start time:', err);
      }
    };

    loadTrackingStartTime();
  }, [isRunning]);

  // Timer effect - update elapsed time every second when tracking is running
  useEffect(() => {
    if (!isRunning || !trackingStartTime) {
      if (!isRunning) {
        setElapsedTime(0);
      }
      return;
    }

    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - trackingStartTime) / 1000);
      setElapsedTime(elapsed);
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, trackingStartTime]);

  // Track when tracking starts/stops and save to storage
  useEffect(() => {
    const handleTrackingChange = async () => {
      if (isRunning && !trackingStartTime) {
        // Start tracking - save start time
        const startTime = Date.now();
        setTrackingStartTime(startTime);
        try {
          await AsyncStorage.setItem(TRACKING_START_TIME_KEY, startTime.toString());
          console.log('✅ Tracking start time saved:', startTime);
        } catch (err) {
          console.error('Error saving tracking start time:', err);
        }
      } else if (!isRunning && trackingStartTime) {
        // Stop tracking - clear start time
        setTrackingStartTime(null);
        setElapsedTime(0);
        try {
          await AsyncStorage.removeItem(TRACKING_START_TIME_KEY);
          console.log('✅ Tracking start time cleared');
        } catch (err) {
          console.error('Error clearing tracking start time:', err);
        }
      }
    };

    handleTrackingChange();
  }, [isRunning, trackingStartTime]);

  // Format elapsed time as HH:MM:SS
  const formatElapsedTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Initialize event service and listen to event status
  useEffect(() => {
    const initializeEventService = async () => {
      try {
        await eventService.initialize();
        
        // Get current event status
        const initialStatus = eventService.getEventStatus();
        setEventStatus(initialStatus);
        setCurrentEvent(initialStatus.eventInfo || null);
        
        // Show JoinEventScreen on first launch if not joined to any event
        if (!initialStatus.isJoined) {
          setShowJoinEvent(true);
        }
        
        console.log('✅ EventService initialized:', initialStatus);
      } catch (err) {
        console.error('❌ EventService initialization error:', err);
      }
    };

    initializeEventService();
  }, [eventService]);

  // Listen to event status
  useEffect(() => {
    const statusListener = (status: EventStatus) => {
      setEventStatus(status);
      setCurrentEvent(status.eventInfo || null);
      console.log('📊 Event status updated:', status);
    };

    const eventListener = (event: EventInfo | null) => {
      setCurrentEvent(event);
      console.log('🎯 Event updated:', event?.eventName || 'No event');
    };

    // Register listeners
    const removeStatusListener = eventService.addStatusListener(statusListener);
    const removeEventListener = eventService.addEventListener(eventListener);

    return () => {
      removeStatusListener();
      removeEventListener();
    };
  }, [eventService]);

  // Listen to network status
  useEffect(() => {
    const checkNetworkStatus = () => {
      const online = apiService.isNetworkOnline();
      setIsOnline(online);
      console.log('📡 Network status:', online ? 'Online' : 'Offline');
    };

    // Initial check
    checkNetworkStatus();

    // Listen to sync status
    const syncStatusListener = (status: any) => {
      setSyncStatus(status);
      console.log('🔄 Sync status updated:', status);
    };

    const removeSyncStatusListener = syncService.addStatusListener(syncStatusListener);

    return () => {
      removeSyncStatusListener();
    };
  }, [apiService, syncService]);

  // Check permissions on mount
  React.useEffect(() => {
    const checkPermissions = async () => {
      try {
        const permissionService = PermissionService.getInstance();
        const permissionStatus = await permissionService.checkAllPermissions();
        setPermissions(permissionStatus);
      } catch (err) {
        console.error('Permission check error:', err);
      }
    };
    checkPermissions();
  }, []);

  // Event handlers
  const handleJoinEvent = useCallback(() => {
    setShowJoinEvent(true);
  }, []);

  const handleEventJoined = useCallback((eventInfo: EventInfo) => {
    setShowJoinEvent(false);
    Alert.alert(
      t('common.success'),
      `${t('event.joinSuccess')}: ${eventInfo.eventName}`,
      [{ text: t('common.ok') }]
    );
  }, [t]);

  const handleBackFromJoinEvent = useCallback(() => {
    setShowJoinEvent(false);
  }, []);


  // Leave event - redirect to JoinEventScreen
  const handleLeaveEvent = useCallback(async (clearLocationData: boolean = false) => {
    try {
      console.log('🚪 Leave event button clicked', { clearLocationData });
      
      // Stop background tracking first
      stopBackgroundTracking();
      
      // Leave event via EventService (this will also logout via AuthService)
      const success = await eventService.leaveEvent(clearLocationData);
      
      if (success) {
        console.log('✅ Event left successfully');
        // Event status will be updated via listeners, which will trigger UI update
        // Show JoinEventScreen
        setShowJoinEvent(true);
      } else {
        console.error('❌ Failed to leave event');
        Alert.alert(
          t('common.error'),
          t('event.leaveEventErrorMessage') || 'Failed to leave event. Please try again.'
        );
      }
      } catch (leaveError) {
        console.error('❌ Leave event error:', leaveError);
        Alert.alert(
          t('common.error'),
          t('event.leaveEventErrorMessage') || 'An error occurred while leaving the event.'
        );
      }
  }, [eventService, stopBackgroundTracking, t]);

  // Logout handler
  const handleLogout = useCallback(() => {
    Alert.alert(
      t('event.leaveEvent'),
      t('event.leaveEventConfirm'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('event.leaveEventOnly') || 'Leave Only',
          style: 'default',
          onPress: () => handleLeaveEvent(false)
        },
        {
          text: t('event.leaveEventAndClearData') || 'Leave and Clear Data',
          style: 'destructive',
          onPress: () => handleLeaveEvent(true)
        },
      ]
    );
  }, [t, handleLeaveEvent]);

  // Format event date
  const formatEventDate = (dateString?: string): string => {
    if (!dateString) return 'N/A';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return dateString;
    }
  };

  // Extract event distance from event name
  const getEventDistance = useMemo(() => {
    if (!currentEvent) return 'N/A';
    const match = currentEvent.eventName.match(/(\d+)K/i);
    return match ? `${match[1]}K` : 'N/A';
  }, [currentEvent]);

  // Memoized location content
  const locationContent = useMemo(() => (
    <View style={[
      styles.locationContent, 
      { 
        backgroundColor: theme.colors.backgroundSecondary,
        shadowColor: theme.colors.cardShadow,
      }
    ]}>
      {/* Network Status */}
      <Card 
        variant="outlined" 
        color={isOnline ? 'success' : 'error'}
        style={styles.networkStatusCard}
      >
        <View style={styles.networkStatusHeader}>
          <View style={styles.networkStatusTitleContainer}>
            <StatusIndicator 
              status={isOnline ? 'online' : 'offline'} 
              size="medium"
              animated={syncStatus?.isSyncing}
            />
            <Label color="primary" style={styles.networkStatusTitle}>
              {isOnline ? 'Online' : 'Offline'}
            </Label>
          </View>
          {syncStatus && (
            <StatusIndicator 
              status={syncStatus.isSyncing ? 'syncing' : 
                     syncStatus.queueSize > 0 ? 'warning' : 'success'} 
              size="small"
              showText
              text={syncStatus.isSyncing ? 'Syncing...' : 
                    syncStatus.queueSize > 0 ? `${syncStatus.queueSize} pending` : 
                    'Synced'}
            />
          )}
        </View>
        {!isOnline && (
          <Caption color="tertiary" style={styles.networkStatusSubtitle}>
            Data is being saved offline and will be synchronized when connection is established
          </Caption>
        )}
      </Card>

      {/* iOS Background App Refresh Status - Only show if not enabled */}
      {Platform.OS === 'ios' && permissions?.backgroundAppRefresh && !permissions.backgroundAppRefresh.isAvailable && (
        <Card 
          variant="outlined" 
          color="warning"
          style={styles.backgroundRefreshCard}
        >
          <View style={styles.backgroundRefreshHeader}>
            <View style={styles.backgroundRefreshTitleContainer}>
              <StatusIndicator 
                status="warning" 
                size="medium"
              />
              <Label color="primary" style={styles.backgroundRefreshTitle}>
                {t('permissions.backgroundAppRefreshRequired')}
              </Label>
            </View>
            <Button
              title={t('permissions.backgroundAppRefreshSettings')}
              variant="outline"
              size="small"
              onPress={async () => {
                try {
                  console.log('🔧 Opening Background App Refresh settings...');
                  const permissionService = PermissionService.getInstance();
                  await permissionService.openBackgroundAppRefreshSettings();
                  
                  // Refresh status after a short delay after settings are opened
                  setTimeout(async () => {
                    try {
                      const updatedPermissions = await permissionService.checkAllPermissions();
                      setPermissions(updatedPermissions);
                      console.log('🔄 Background App Refresh status updated');
                    } catch (refreshError) {
                      console.error('❌ Background App Refresh status update error:', refreshError);
                    }
                  }, 2000);
                } catch (settingsError) {
                  console.error('❌ Background App Refresh settings open error:', settingsError);
                }
              }}
              style={styles.backgroundRefreshButton}
            />
          </View>
          <Caption color="tertiary" style={styles.backgroundRefreshSubtitle}>
            {permissions.backgroundAppRefresh.message || t('permissions.backgroundAppRefreshMessageDenied')}
          </Caption>
        </Card>
      )}

      {/* Event Status */}
      {eventStatus?.isJoined && currentEvent && (
        <Card 
          variant="elevated" 
          color="primary"
          style={styles.eventStatusCard}
        >
          <View style={styles.eventStatusHeader}>
          <Title size="lg" color="primary" style={styles.eventStatusTitle}>
            <Icon name="event" size="md" style={styles.iconSpacing} />
            {currentEvent.eventName}
          </Title>
            <StatusIndicator 
              status={eventStatus.canTrack ? 'success' : 'warning'}
              size="small"
              showText
              text={eventStatus.canTrack ? t('event.canTrack') : t('event.cannotTrack')}
            />
          </View>
          <Body color="secondary" style={styles.eventStatusSubtitle}>
            {t('event.participantName')}: {currentEvent.participantName} | {t('event.bibNumber')}: {currentEvent.bibNumber}
          </Body>
          <View style={styles.eventStatusActions}>
            <Button
              title={t('event.leaveEvent')}
              icon={<Icon name="logout" size="sm" />}
              variant="danger"
              size="small"
              onPress={() => handleLeaveEvent(false)}
              style={styles.leaveEventButton}
            />
          </View>
        </Card>
      )}

      {/* Join Event Button */}
      {!eventStatus?.isJoined && (
        <Card 
          variant="filled" 
          color="info"
          size="md"
          style={styles.joinEventCard}
        >
          <Title size="lg" color="primary" style={styles.joinEventTitle}>
            <Icon name="event" size="md" style={styles.iconSpacing} />
            {t('event.noEventJoined')}
          </Title>
          <Body color="secondary" style={styles.joinEventSubtitle}>
            {t('event.joinEventFirst')}
          </Body>
        <Button
          title={t('event.joinEvent')}
          variant="primary"
          size={getResponsiveValue({ sm: 'medium', md: 'large', default: 'medium' })}
          onPress={handleJoinEvent}
          fullWidth
          style={styles.joinEventButton}
        />
        </Card>
      )}

      {/* Location Status */}
      <Card variant="outlined" size="sm" style={styles.statusBar}>
        {isRunning && (
          <View style={[styles.statusItem, { backgroundColor: theme.colors.surfacePrimary, borderColor: theme.colors.borderLight }]}>
            <StatusIndicator 
              status="success" 
              size="medium"
              animated
            />
            <Body color="secondary" style={styles.statusText}>
              {t('home.trackingActive')} - {t('home.trackingActiveDesc')}
            </Body>
          </View>
        )}
        {loading && (
          <View style={[styles.statusItem, { backgroundColor: theme.colors.surfacePrimary, borderColor: theme.colors.borderLight }]}>
            <LoadingSpinner 
              type="dots" 
              size="small" 
              color={semanticColors.brand}
            />
            <Body color="secondary" style={styles.statusText}>
              {t('common.loading')}
            </Body>
          </View>
        )}
      </Card>

      {/* Location Info */}
      {location && (
        <Card variant="elevated" size="md" style={styles.locationInfo}>
          <Title size="lg" color="primary" style={styles.locationTitle}>
            <Icon name="location" size="sm" style={styles.iconSpacing} />
            {t('debug.lastLocation')}
          </Title>
          <Body color="secondary" style={styles.locationText}>
            {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
          </Body>
          <Caption color="tertiary" style={styles.locationDetails}>
            {t('home.accuracy')}: {location.accuracy}m | {new Date(location.timestamp).toLocaleTimeString()}
          </Caption>
        </Card>
      )}

      {/* Stats */}
      {locationCount > 0 && (
        <Card variant="filled" color="info" size="md" style={styles.statsInfo}>
          <Body color="secondary" style={styles.statsText}>
            <Icon name="history" size="sm" style={styles.iconSpacing} />
            {t('home.totalLocations')}: {locationCount}
          </Body>
        </Card>
      )}

      {/* Error Display */}
      {error && (
        <Card variant="outlined" color="error" size="md" style={styles.errorInfo}>
          <Body color="error" style={styles.errorText}>
            <Icon name="error" size="sm" style={styles.iconSpacing} />
            {t('common.error')}: {error.message}
          </Body>
        </Card>
      )}

      {/* Main Action Button */}
      <Button
        title={isRunning ? `${t('home.stopTracking')}` : `${t('home.startTracking')}`}
        icon={isRunning ? <Icon name="stop" size="sm" /> : <Icon name="play" size="sm" />}
        variant={isRunning ? 'danger' : 'primary'}
        size={getResponsiveValue({ sm: 'medium', md: 'large', default: 'large' })}
        onPress={() => isRunning ? stopBackgroundTracking() : startBackgroundTracking()}
        disabled={loading || !hasPermission}
        loading={loading}
        fullWidth
        style={styles.mainButton}
      />

      {/* Quick Location Button */}
      <Button
        title={t('debug.oneTimeLocation')}
        icon={<Icon name="location" size="sm" />}
        variant="outline"
        size="medium"
        onPress={getCurrentLocation}
        disabled={loading || !hasPermission}
        style={styles.quickButton}
      />
    </View>
  ), [isRunning, loading, location, locationCount, error, hasPermission, t, stopBackgroundTracking, startBackgroundTracking, getCurrentLocation, eventStatus, currentEvent, handleJoinEvent, handleLeaveEvent, isOnline, syncStatus, getResponsiveValue, theme.colors.backgroundSecondary, theme.colors.borderLight, theme.colors.surfacePrimary, theme.colors.cardShadow, permissions?.backgroundAppRefresh]);

  // Show special screen when event is joined and event tab is active
  const isEventScreen = eventStatus?.isJoined && currentEvent && activeTab === 'event';

  // Set default tab to event when event is joined
  useEffect(() => {
    if (eventStatus?.isJoined && activeTab === 'location' && !showJoinEvent) {
      setActiveTab('event');
    }
  }, [eventStatus?.isJoined, activeTab, showJoinEvent]);

  // If Join Event Screen is being shown
  if (showJoinEvent) {
    return (
      <JoinEventScreen
        onEventJoined={handleEventJoined}
        onBack={handleBackFromJoinEvent}
      />
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.backgroundPrimary }]} edges={['top', 'bottom']}>
      {/* Header - GEO TRACKS logo + Logout */}
      <View style={[styles.header, { backgroundColor: theme.colors.backgroundPrimary }]}>
        <View style={styles.headerContent}>
          <View style={styles.logoContainer}>
            <Image
              source={require('../../assets/logo.png')}
              style={styles.logoImage}
              resizeMode="contain"
            />
           
          </View>
          {eventStatus?.isJoined && (
            <Button
              title={t('common.logout')}
              variant="ghost"
              size="small"
              icon={<Icon name="logout" size="sm" color={theme.colors.textPrimary} />}
              onPress={handleLogout}
              style={styles.logoutButton}
            />
          )}
          {!eventStatus?.isJoined && (
            <Button
              title=""
              variant="ghost"
              size="small"
              icon={<Icon name={isDark ? "sun" : "moon"} size="sm" />}
              onPress={toggleTheme}
              style={styles.themeToggle}
            />
          )}
        </View>
      </View>

      {/* Tab Content */}
      <View style={[styles.content, { backgroundColor: theme.colors.backgroundPrimary }]}>
        {isEventScreen && currentEvent ? (
          <ScrollView style={styles.eventScreen} showsVerticalScrollIndicator={false}>
            <Card
              variant="elevated"
              style={[
                styles.mainEventCard,
                {
                  backgroundColor: theme.colors.surfaceSecondary,
                  shadowColor: theme.colors.shadow.color,
                  shadowOffset: theme.colors.shadow.offset,
                  shadowOpacity: theme.colors.shadow.opacity,
                  shadowRadius: theme.colors.shadow.radius,
                  elevation: theme.colors.shadow.elevation,
                }
              ]}
            >
              {/* Event Title */}
              <Title size="xl" color="primary" align="left" style={styles.eventTitle}>
                {currentEvent.eventName}
              </Title>
              
              {/* Orange Separator */}
              <View style={[styles.separator, { backgroundColor: theme.colors.primary }]} />

              {/* Event Details Cards */}
              <View style={styles.eventCardsContainer}>
                {/* Event Date */}
                <Card
                  variant="elevated"
                  style={[styles.eventCard, { backgroundColor: theme.colors.subcardBackground }]}
                >
                  <View style={styles.eventCardContent}>
                    <View style={styles.eventCardIconContainer}>
                      <Icon name="calendar" size="sm" color={theme.colors.primary} />
                    </View>
                    <View style={styles.eventCardTextContainer}>
                      <Caption color="secondary">
                        {t('event.eventDate')}
                      </Caption>
                      <Body color="primary" weight="bold">
                        {formatEventDate(currentEvent.eventStartTime)}
                      </Body>
                    </View>
                  </View>
                </Card>

                {/* Your Bib Number */}
                <Card
                  variant="elevated"
                  style={[styles.eventCard, { backgroundColor: theme.colors.subcardBackground }]}
                >
                  <View style={styles.eventCardContent}>
                    <View style={styles.eventCardIconContainer}>
                      <Icon name="hash" size="sm" color={theme.colors.primary} />
                    </View>
                    <View style={styles.eventCardTextContainer}>
                      <Caption color="secondary">
                        {t('event.yourBibNumber')}
                      </Caption>
                      <Body color="primary" weight="bold">
                        {currentEvent.bibNumber}
                      </Body>
                    </View>
                  </View>
                </Card>

                {/* Event Distance */}
                <Card
                  variant="elevated"
                  style={[styles.eventCard, { backgroundColor: theme.colors.subcardBackground }]}
                >
                  <View style={styles.eventCardContent}>
                    <View style={styles.eventCardIconContainer}>
                      <Icon name="ruler" size="sm" color={theme.colors.primary} />
                    </View>
                    <View style={styles.eventCardTextContainer}>
                      <Caption color="secondary">
                        {t('event.eventDistance')}
                      </Caption>
                      <Body color="primary" weight="bold">
                        {getEventDistance}
                      </Body>
                    </View>
                  </View>
                </Card>
              </View>

              {/* Stop Tracking Button */}
              {isRunning && (
                <Button
                  title={t('home.stopTracking')}
                  icon={<Icon name="stop" size="sm" />}
                  variant="danger"
                  size="large"
                  onPress={stopBackgroundTracking}
                  disabled={loading}
                  loading={loading}
                  fullWidth
                  style={styles.stopTrackingButton}
                />
              )}

              {/* Start Tracking Button */}
              {!isRunning && (
                <Button
                  title={t('event.startTracking')}
                  icon={<Icon name="send" size="sm" />}
                  variant="primary"
                  size="large"
                  onPress={startBackgroundTracking}
                  disabled={loading || !hasPermission}
                  loading={loading}
                  fullWidth
                  style={styles.startTrackingButton}
                />
              )}

              {/* Timer and Pings Cards */}
              {isRunning && (
                <View style={styles.timerPingsContainer}>
                  {/* Timer Card */}
                  <Card
                    variant="elevated"
                    style={[styles.eventCard, { backgroundColor: theme.colors.subcardBackground }]}
                  >
                    <View style={styles.eventCardContent}>
                      <View style={styles.eventCardIconContainer}>
                        <Icon name="clock" size="sm" color={theme.colors.primary} />
                      </View>
                      <View style={styles.eventCardTextContainer}>
                        <Caption color="secondary">
                          {t('event.elapsedTime')}
                        </Caption>
                        <Body color="primary" weight="bold">
                          {formatElapsedTime(elapsedTime)}
                        </Body>
                      </View>
                    </View>
                  </Card>

                  {/* Pings Card */}
                  <Card
                    variant="elevated"
                    style={[styles.eventCard, { backgroundColor: theme.colors.subcardBackground }]}
                  >
                    <View style={styles.eventCardContent}>
                      <View style={styles.eventCardIconContainer}>
                        <Icon name="location" size="sm" color={theme.colors.success} />
                      </View>
                      <View style={styles.eventCardTextContainer}>
                        <Caption color="secondary">
                          {t('event.pings')}
                        </Caption>
                        <Body color="success" weight="bold">
                          {locationCount}
                        </Body>
                      </View>
                    </View>
                  </Card>
                </View>
              )}
            </Card>
          </ScrollView>
        ) : activeTab === 'location' ? (
          <ScrollView style={styles.locationTab} showsVerticalScrollIndicator={false}>
            {locationContent}
          </ScrollView>
        ) : activeTab === 'history' ? (
          <LocationHistory />
        ) : activeTab === 'statistics' ? (
          <LocationHistory />
        ) : (
          <ScrollView style={styles.settingsTab} showsVerticalScrollIndicator={false}>
            <SimplifiedSettingsScreen />
          </ScrollView>
        )}
      </View>

      {/* Bottom tab bar */}
      <View style={[styles.bottomTabbar, { backgroundColor: theme.colors.surfaceSecondary, borderTopColor: theme.colors.borderLight }]}>
        <ModernTabContainer
          tabs={tabs}
          activeTab={activeTab}
          onTabPress={(tabId) => setActiveTab(tabId as 'location' | 'history' | 'settings' | 'event' | 'statistics')}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // backgroundColor will be applied with theme
  },
  header: {
    backgroundColor: 'transparent',
    paddingHorizontal: semanticSpacing.padding.md,
    paddingVertical: semanticSpacing.padding.sm,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  logoImage: {
    width: '60%',
    height: 40,
    maxWidth: 200,
  },
  logoutButton: {
    minWidth: 44,
    minHeight: 44,
  },
  themeToggle: {
    minWidth: 44,
    minHeight: 44,
  },
  iconSpacing: {
    marginRight: 8,
  },
  content: {
    flex: 1,
  },
  locationTab: {
    flex: 1,
  },
  settingsTab: {
    flex: 1,
  },
  // Event Screen Styles
  eventScreen: {
    flex: 1,
    padding: 20,
  },
  mainEventCard: {
    padding: 20,
    borderRadius: 12,
  },
  eventTitle: {
    marginBottom: 16,
  },
  separator: {
    height: 2,
    width: '100%',
    marginBottom: 24,
  },
  eventCardsContainer: {
    flexDirection: 'column',
    marginBottom: 32,
    gap: 12,
  },
  eventCard: {
    width: '100%',
    padding: 8, 
    borderRadius: 12,
  },
  eventCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  eventCardIconContainer: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventCardTextContainer: {
    flex: 1,
    gap: 4,
  },
  startTrackingButton: {
    marginTop: 12,
  },
  stopTrackingButton: {
    marginTop: 12,
    marginBottom: 16,
    backgroundColor: '#DC3545',
    borderColor: '#DC3545',
  },
  timerPingsContainer: {
    flexDirection: 'column',
    gap: 12,
    marginTop: 16,
    marginBottom: 0,
  },
  bottomTabbar: {
    borderTopWidth: 1,
    paddingBottom: 4,
    paddingTop: 2,
  },
  // Location content styles
  locationContent: {
    flex: 1,
    padding: 20,
    paddingTop: 24,
    // backgroundColor will be applied with theme
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    marginTop: 8,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statusBar: {
    marginBottom: 12,
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    // backgroundColor will be applied with theme
    borderRadius: 6,
    marginBottom: 6,
    borderWidth: 1,
    // borderColor will be applied with theme
  },
  activeStatusItem: {
    // backgroundColor and borderColor will be applied with theme
    borderWidth: 1.5,
  },
  statusIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '500',
    // color will be applied with theme
  },
  locationInfo: {
    // backgroundColor will be applied with theme
    padding: 12,
    borderRadius: 6,
    marginBottom: 10,
    borderWidth: 1,
    // borderColor will be applied with theme
  },
  locationTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    // color will be applied with theme
    marginBottom: 6,
  },
  locationText: {
    fontSize: 13,
    // color will be applied with theme
    fontFamily: 'monospace',
    marginBottom: 3,
  },
  locationDetails: {
    fontSize: 11,
    // color will be applied with theme
  },
  statsInfo: {
    // backgroundColor will be applied with theme
    padding: 10,
    borderRadius: 6,
    marginBottom: 10,
    borderWidth: 1,
    // borderColor will be applied with theme
  },
  statsText: {
    fontSize: 13,
    // color will be applied with theme
    textAlign: 'center',
  },
  errorInfo: {
    // backgroundColor will be applied with theme
    padding: 10,
    borderRadius: 6,
    marginBottom: 10,
    borderWidth: 1,
    // borderColor will be applied with theme
  },
  errorText: {
    fontSize: 12,
    // color will be applied with theme
    textAlign: 'center',
  },
  mainButton: {
    marginBottom: semanticSpacing.margin.md,
  },
  quickButton: {
    marginBottom: semanticSpacing.margin.sm,
  },
  // Event Status Styles
  eventStatusCard: {
    marginBottom: semanticSpacing.margin.md,
  },
  eventStatusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  eventStatusTitle: {
    flex: 1,
  },
  eventStatusSubtitle: {
    marginBottom: semanticSpacing.margin.md,
  },
  eventStatusActions: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'stretch',
  },
  leaveEventButton: {
    minWidth: 200,
    maxWidth: 300,
    marginBottom: 8,
    height: 40,
  },
  // Join Event Styles
  joinEventCard: {
    marginBottom: semanticSpacing.margin.md,
  },
  joinEventTitle: {
    marginBottom: semanticSpacing.margin.sm,
  },
  joinEventSubtitle: {
    marginBottom: semanticSpacing.margin.md,
  },
  joinEventButton: {
    marginTop: semanticSpacing.margin.sm,
  },
  // Network Status Styles
  networkStatusCard: {
    marginBottom: semanticSpacing.margin.md,
  },
  networkStatusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  networkStatusTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  networkStatusTitle: {
    marginLeft: semanticSpacing.margin.sm,
  },
  networkStatusSubtitle: {
    marginTop: semanticSpacing.margin.sm,
  },
  // Background App Refresh Styles
  backgroundRefreshCard: {
    marginBottom: semanticSpacing.margin.md,
  },
  backgroundRefreshHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backgroundRefreshTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  backgroundRefreshTitle: {
    marginLeft: semanticSpacing.margin.sm,
  },
  backgroundRefreshButton: {
    minWidth: 80,
  },
  backgroundRefreshSubtitle: {
    marginTop: semanticSpacing.margin.sm,
  },
});

export default ImprovedHomeScreen;
