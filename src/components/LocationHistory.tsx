// 📄 LocationHistory.tsx — Modern location tracking history with statistics dashboard and data management.
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Alert,
  Animated, 
} from 'react-native';
import { useLocationSaver } from '../hooks/useLocationSaver';
import { LocationRecord } from '../types/LocationTypes';
import { useI18n } from '../i18n/index';

// Modern UI Components
import Card from './ui/Card';
import Button from './ui/Button';
import { Body, Caption } from './ui/Text';
import LoadingSpinner from './ui/LoadingSpinner';
import Icon from './ui/Icon';
import LocationItem from './LocationItem';

// Theme and responsive
import { useThemeContext } from '../contexts/ThemeContext';
import { useResponsive } from '../hooks/useResponsive';

/**
 * Renders a comprehensive location history interface with statistics, data visualization, and management tools.
 * Features pull-to-refresh, responsive design, and real-time data updates.
 */
const LocationHistory: React.FC = () => {
  const [locations, setLocations] = useState<LocationRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<any>(null);
  const { t } = useI18n();
  
  // Theme and responsive hooks
  const { theme } = useThemeContext();
  const { isTablet } = useResponsive();
  
  // Animation values
  const fadeAnim = useMemo(() => new Animated.Value(0), []);
  const slideAnim = useMemo(() => new Animated.Value(50), []);

  const { getRecentLocations, getLocationStats } = useLocationSaver();

  // Load data - optimized with useCallback
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [locationsData, statsData] = await Promise.all([
        getRecentLocations(100),
        getLocationStats(),
      ]);
      setLocations(locationsData);
      setStats(statsData);
      
      // Start animation
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } catch (error) {
      console.error(t('debug.dataLoadingError'), error);
      Alert.alert(t('common.error'), t('alerts.dataLoadError'));
    } finally {
      setLoading(false);
    }
  }, [getRecentLocations, getLocationStats, t, fadeAnim, slideAnim]);

  // Initial data load on component mount
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Periodic refresh (if background tracking is running) - safe interval
  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval> | null = null;
    let isActive = true;
    
    const startPeriodicRefresh = () => {
      if (isActive) {
        intervalId = setInterval(() => {
          if (isActive) {
            loadData();
          }
        }, 10000); // Refresh every 10 seconds
      }
    };
    
    startPeriodicRefresh();

    return () => {
      isActive = false;
      if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
      }
    };
  }, [loadData]);

  // Refresh
  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  // Clear all records
  const handleCleanup = async () => {
    try {
      console.log('🗑️ Clear button clicked - Android/iOS');
      const { DatabaseService } = await import('../services/DatabaseService');
      const databaseService = DatabaseService.getInstance();
      console.log('📱 DatabaseService instance obtained');
      await databaseService.clearAllLocations();
      console.log('✅ clearAllLocations completed');
      await loadData();
      console.log('✅ loadData completed');
      Alert.alert(t('common.success'), t('alerts.allRecordsDeleted'));
    } catch (error) {
      console.error('❌ Clear error:', error);
      console.error(t('debug.cleanupAllError'), error);
      Alert.alert(t('common.error'), t('alerts.cleanupFailed'));
    }
  };



  // Format distance - more readable format
  const formatDistance = (distance: number): string => {
    if (distance < 0.001) {
      return `${(distance * 1000).toFixed(0)} m`;
    }
    if (distance < 1) {
      return `${(distance * 1000).toFixed(0)} m`;
    }
    if (distance < 10) {
      return `${distance.toFixed(2)} km`;
    }
    return `${distance.toFixed(1)} km`;
  };

  // Format speed
  const formatSpeed = (speed: number): string => {
    const kmh = speed * 3.6;
    if (kmh < 1) return `${(kmh * 1000).toFixed(0)} m/s`;
    return `${kmh.toFixed(1)} km/h`;
  };

  // Render individual location item using LocationItem component
  const renderLocationItem = ({ item, index }: { item: LocationRecord; index: number }) => {
    const isRecent = (Date.now() - item.timestamp) < 300000; // Within 5 minutes
    
    return (
      <Animated.View
        style={[
          styles.locationItemContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <LocationItem
          item={item}
          index={index}
          isRecent={isRecent}
        />
      </Animated.View>
    );
  };

  // Statistics render - advanced dashboard design
  const renderStats = () => {
    if (!stats) return null;

    // More detailed statistics
    const statItems = [
      {
        icon: 'location',
        value: stats.totalRecords,
        label: t('home.totalRecords'),
        subtitle: t('debug.totalLocationsTracked'),
        color: theme.colors.brand,
        backgroundColor: `${theme.colors.brand}15`,
        trend: stats.totalRecords > 0 ? 'up' : 'neutral',
      },
      {
        icon: 'route',
        value: formatDistance(stats.totalDistance),
        label: t('home.totalDistance'),
        subtitle: t('debug.totalDistanceTraveled'),
        color: theme.colors.success,
        backgroundColor: `${theme.colors.success}15`,
        trend: 'up',
      },
      {
        icon: 'target',
        value: `±${stats.averageAccuracy.toFixed(1)}m`,
        label: t('debug.averageAccuracy'),
        subtitle: t('debug.locationPrecision'),
        color: theme.colors.info,
        backgroundColor: `${theme.colors.info}15`,
        trend: stats.averageAccuracy < 10 ? 'up' : 'down',
      },
    ];

    // Additional statistics (if available)
    const additionalStats = [];
    if (stats.averageSpeed) {
      additionalStats.push({
        icon: 'speed',
        value: formatSpeed(stats.averageSpeed),
        label: t('debug.averageSpeed'),
        subtitle: t('debug.movementSpeed'),
        color: theme.colors.warning,
        backgroundColor: `${theme.colors.warning}15`,
        trend: 'neutral',
      });
    }

    return (
      <Animated.View
        style={[
          styles.statsContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <Card variant="elevated" color="info" style={styles.statsCard}>
          <View style={styles.statsHeader}>
            <View style={styles.statsTitleContainer}>
              <View style={[styles.statsIconContainer, { backgroundColor: `${theme.colors.brand}20` }]}>
                <Icon name="analytics" size="lg" color={theme.colors.brand} />
              </View>
              <View style={styles.statsTitleContent}>
                <Text style={[styles.statsTitle, { color: theme.colors.textPrimary }]}>
                  {t('debug.statistics')}
                </Text>
                <Caption color="secondary" style={styles.statsSubtitle}>
                  {t('debug.locationTrackingOverview')}
                </Caption>
              </View>
            </View>
            <View style={[styles.statsBadge, { backgroundColor: theme.colors.surfaceSecondary }]}>
              <Caption color="brand" style={styles.statsBadgeText}>
                {t('settings.live')}
              </Caption>
            </View>
          </View>
          
          <View style={[styles.statsGrid, isTablet && styles.statsGridTablet]}>
            {statItems.map((item, index) => (
              <Animated.View
                key={index}
                style={[
                  styles.statItem,
                  { 
                    backgroundColor: theme.colors.surfacePrimary,
                    borderColor: theme.colors.borderLight,
                  },
                ]}
              >
                <View style={[styles.statIconContainer, { backgroundColor: item.backgroundColor }]}>
                  <Icon name={item.icon} size="md" color={item.color} />
                  {item.trend === 'up' && (
                    <View style={[styles.trendIndicator, { backgroundColor: theme.colors.success }]}>
                      <Icon name="arrow-up" size="xs" color={theme.colors.textInverse} />
                    </View>
                  )}
                  {item.trend === 'down' && (
                    <View style={[styles.trendIndicator, { backgroundColor: theme.colors.error }]}>
                      <Icon name="arrow-down" size="xs" color={theme.colors.textInverse} />
                    </View>
                  )}
                </View>
                <View style={styles.statContent}>
                  <Text style={[styles.statValue, { color: item.color }]}>
                    {item.value}
                  </Text>
                  <Text style={[styles.statLabel, { color: theme.colors.textPrimary }]}>
                    {item.label}
                  </Text>
                  <Caption color="tertiary" style={styles.statSubtitle}>
                    {item.subtitle}
                  </Caption>
                </View>
              </Animated.View>
            ))}
          </View>

          {/* Show additional statistics if available */}
          {additionalStats.length > 0 && (
            <View style={styles.additionalStatsContainer}>
              <View style={styles.additionalStatsHeader}>
                <Caption color="secondary" style={styles.additionalStatsTitle}>
                  {t('debug.additionalMetrics')}
                </Caption>
              </View>
              <View style={styles.additionalStatsGrid}>
                {additionalStats.map((item, index) => (
                  <View
                    key={index}
                    style={[
                      styles.additionalStatItem,
                      { 
                        backgroundColor: theme.colors.surfaceSecondary,
                        borderColor: theme.colors.borderLight,
                      },
                    ]}
                  >
                    <Icon name={item.icon} size="sm" color={item.color} />
                    <View style={styles.additionalStatContent}>
                      <Text style={[styles.additionalStatValue, { color: item.color }]}>
                        {item.value}
                      </Text>
                      <Caption color="secondary" style={styles.additionalStatLabel}>
                        {item.label}
                      </Caption>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}
        </Card>
      </Animated.View>
    );
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.colors.backgroundPrimary }]}>
        <LoadingSpinner 
          type="spinner" 
          size="large" 
          color={theme.colors.brand}
          text={`${t('home.locationHistory')} ${t('common.loading')}`}
        />
      </View>
    );
  }

  // Header component for FlatList - modern design
  const renderListHeader = () => (
    <Animated.View
      style={[
        styles.headerContainer,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      {renderStats()}
      
      <Card variant="elevated" color="info" style={styles.statsCard}>
      <View style={styles.headerContent}>
          <View style={styles.headerTitleContainer}>
            <Icon name="history" size="md" color={theme.colors.brand} />
            <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>
              {t('debug.locationHistory')}
            </Text>
          </View>
          <Button
              title={t('debug.cleanupButton')}
              icon={<Icon name="delete" size="sm" />}
              variant="outline"
              size="small"
              onPress={handleCleanup}
              style={styles.cleanupButton}
            />
          
        </View>
      </Card>
    </Animated.View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.backgroundPrimary }]}>
      <FlatList
        data={locations}
        keyExtractor={(item) => `${item.id}-${item.timestamp}`}
        renderItem={renderLocationItem}
        ListHeaderComponent={renderListHeader}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh}
            tintColor={theme.colors.brand}
            colors={[theme.colors.brand]}
          />
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Animated.View
            style={[
              styles.emptyContainer,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <Card variant="filled" color="info" style={styles.emptyCard}>
              <Icon name="location-off" size="lg" color={theme.colors.textSecondary} />
              <Text style={[styles.emptyTitle, { color: theme.colors.textPrimary }]}>
                {t('debug.noLocationRecords')}
              </Text>
              <Body color="secondary" style={styles.emptyDescription}>
                {t('debug.noLocationRecordsDesc')}
              </Body>
            </Card>
          </Animated.View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  // Main container
  container: {
    flex: 1,
  },
  
  // Loading state
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  
  // List content
  listContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  
  // Header container
  headerContainer: {
    marginBottom: 5,
  },
  
  // Stats container
  statsContainer: {
    marginHorizontal: 16,
    marginBottom: 16,
  },
  statsCard: { 
    borderRadius: 16,
  },
  statsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  statsTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  statsIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    position: 'relative',
  },
  statsTitleContent: {
    flex: 1,
  },
  statsTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  statsSubtitle: {
    fontSize: 14,
    opacity: 0.7,
  },
  statsBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginLeft: 12,
  },
  statsBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statsGrid: {
    flexDirection: 'column',
    gap: 12,
  },
  statsGridTablet: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    minHeight: 80,
    position: 'relative',
    borderWidth: 1,
    flex: 1,
    minWidth: '30%',
  },
  statIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    position: 'relative',
  },
  trendIndicator: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statContent: {
    flex: 1,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
    lineHeight: 24,
  },
  statLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 2,
  },
  statSubtitle: {
    fontSize: 11,
    opacity: 0.6,
    lineHeight: 14,
  },
  
  // Additional stats
  additionalStatsContainer: {
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  additionalStatsHeader: {
    marginBottom: 12,
  },
  additionalStatsTitle: {
    fontSize: 14,
    fontWeight: '600',
    opacity: 0.8,
  },
  additionalStatsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  additionalStatItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    minHeight: 60,
    borderWidth: 1,
  },
  additionalStatContent: {
    flex: 1,
    marginLeft: 12,
  },
  additionalStatValue: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  additionalStatLabel: {
    fontSize: 11,
    opacity: 0.7,
  },
  
  // Header card
  headerCard: { 
    padding: 0,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerTitle: {
    marginLeft: 12,
    fontSize: 16,
    fontWeight: '600',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  buttonContainerTablet: {
    gap: 12,
  },
  cleanupButton: {
    minWidth: 80,
  },
  testButton: {
    minWidth: 80,
  },
  
  // Location items - compact design
  locationItemContainer: {
    marginHorizontal: 16,
    marginBottom: 8,
  },
  
  // Empty state
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyCard: {
    alignItems: 'center',
    padding: 32,
    minHeight: 200,
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyDescription: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    opacity: 0.7,
  },
});

export default LocationHistory;
