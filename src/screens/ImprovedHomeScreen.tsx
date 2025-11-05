// 📄 ImprovedHomeScreen.tsx — Main application screen with tabbed interface for location tracking, history, and settings.
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ModernTabContainer from '../components/ModernTabContainer';
import LocationHistory from '../components/LocationHistory';
import RecentLocations from '../components/RecentLocations';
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
  const [activeTab, setActiveTab] = useState<'location' | 'history' | 'settings'>('location');
  const [showJoinEvent, setShowJoinEvent] = useState(false);
  const { t } = useI18n();

  // Tab definitions
  const tabs = [
    {
      id: 'location',
      icon: '📍',
      accessibilityLabel: 'Current Location Tab',
      accessibilityHint: 'Double tap to view current location and tracking controls',
    },
    {
      id: 'history',
      icon: '📊',
      accessibilityLabel: 'Location History Tab',
      accessibilityHint: 'Double tap to view location history and statistics',
    },
    {
      id: 'settings',
      icon: '⚙️',
      accessibilityLabel: 'Settings Tab',
      accessibilityHint: 'Double tap to view app settings and preferences',
    },
  ];
  
  // Theme and responsive hooks
  const { theme, isDark, toggleTheme } = useThemeContext();
  const { getResponsiveValue } = useResponsive();
  
  // Event service
  const eventService = EventService.getInstance();
  const [eventStatus, setEventStatus] = useState<EventStatus | null>(null);
  const [currentEvent, setCurrentEvent] = useState<EventInfo | null>(null);
  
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

  // Initialize event service and listen to event status
  useEffect(() => {
    const initializeEventService = async () => {
      try {
        await eventService.initialize();
        
        // Get current event status
        const initialStatus = eventService.getEventStatus();
        setEventStatus(initialStatus);
        setCurrentEvent(initialStatus.eventInfo || null);
        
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
  const handleLeaveEvent = useCallback(() => {
    console.log('🚪 Leave event button clicked - redirecting to JoinEventScreen');
    setShowJoinEvent(true);
  }, []);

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
              onPress={handleLeaveEvent}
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
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <View>
            <Text style={[styles.appTitle, { color: theme.colors.textPrimary }]}>
              <Icon name="location" size="md" style={styles.iconSpacing} />
              {t('home.title')}
            </Text>
            <Text style={[styles.appSubtitle, { color: theme.colors.textSecondary }]}>
              {t('home.subtitle')}
            </Text>
          </View>
          <Button
            title=""
            variant="ghost"
            size="small"
            icon={<Icon name={isDark ? "sun" : "moon"} size="sm" />}
            onPress={toggleTheme}
            style={styles.themeToggle}
          />
        </View>
      </View>

      {/* Modern Tab Navigation */}
      <ModernTabContainer
        tabs={tabs}
        activeTab={activeTab}
        onTabPress={(tabId) => setActiveTab(tabId as 'location' | 'history' | 'settings')}
      />


      {/* Tab Content */}
      <View style={[styles.content, { backgroundColor: theme.colors.backgroundPrimary }]}>
        {activeTab === 'location' ? (
          <ScrollView style={styles.locationTab} showsVerticalScrollIndicator={false}>
            {locationContent}
            <RecentLocations maxItems={5} />
          </ScrollView>
        ) : activeTab === 'history' ? (
          <LocationHistory />
        ) : (
          <ScrollView style={styles.settingsTab} showsVerticalScrollIndicator={false}>
            <SimplifiedSettingsScreen />
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // backgroundColor tema ile uygulanacak
  },
  header: {
    backgroundColor: 'transparent',
    paddingHorizontal: semanticSpacing.padding.md,
    paddingVertical: semanticSpacing.padding.sm,
    borderBottomWidth: 1,
    borderBottomColor: semanticColors.borderLight,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  appTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 1,
  },
  appSubtitle: {
    fontSize: 12,
    fontWeight: '500',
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
  // Location content styles
  locationContent: {
    flex: 1,
    padding: 20,
    paddingTop: 24,
    // backgroundColor tema ile uygulanacak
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
    // backgroundColor tema ile uygulanacak
    borderRadius: 6,
    marginBottom: 6,
    borderWidth: 1,
    // borderColor tema ile uygulanacak
  },
  activeStatusItem: {
    // backgroundColor ve borderColor tema ile uygulanacak
    borderWidth: 1.5,
  },
  statusIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '500',
    // color tema ile uygulanacak
  },
  locationInfo: {
    // backgroundColor tema ile uygulanacak
    padding: 12,
    borderRadius: 6,
    marginBottom: 10,
    borderWidth: 1,
    // borderColor tema ile uygulanacak
  },
  locationTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    // color tema ile uygulanacak
    marginBottom: 6,
  },
  locationText: {
    fontSize: 13,
    // color tema ile uygulanacak
    fontFamily: 'monospace',
    marginBottom: 3,
  },
  locationDetails: {
    fontSize: 11,
    // color tema ile uygulanacak
  },
  statsInfo: {
    // backgroundColor tema ile uygulanacak
    padding: 10,
    borderRadius: 6,
    marginBottom: 10,
    borderWidth: 1,
    // borderColor tema ile uygulanacak
  },
  statsText: {
    fontSize: 13,
    // color tema ile uygulanacak
    textAlign: 'center',
  },
  errorInfo: {
    // backgroundColor tema ile uygulanacak
    padding: 10,
    borderRadius: 6,
    marginBottom: 10,
    borderWidth: 1,
    // borderColor tema ile uygulanacak
  },
  errorText: {
    fontSize: 12,
    // color tema ile uygulanacak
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
