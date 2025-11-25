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
import Button from './ui/Button';
import LoadingSpinner from './ui/LoadingSpinner';
import Icon from './ui/Icon';
import LocationItem from './LocationItem';

// Theme
import { useThemeContext } from '../contexts/ThemeContext';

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
  
  // Animation values
  const fadeAnim = useMemo(() => new Animated.Value(0), []);
  const slideAnim = useMemo(() => new Animated.Value(50), []);

  const { getRecentLocations, getLocationStats } = useLocationSaver();

  // Store functions in ref to avoid dependency issues
  const getRecentLocationsRef = React.useRef(getRecentLocations);
  const getLocationStatsRef = React.useRef(getLocationStats);
  
  React.useEffect(() => {
    getRecentLocationsRef.current = getRecentLocations;
    getLocationStatsRef.current = getLocationStats;
  }, [getRecentLocations, getLocationStats]);

  // Load data - optimized with useCallback
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [locationsData, statsData] = await Promise.all([
        getRecentLocationsRef.current(100),
        getLocationStatsRef.current(),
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
    // fadeAnim and slideAnim are stable (created with useMemo), no need to include in deps
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t]);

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
  const handleCleanup = useCallback(async () => {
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
  }, [loadData, t]);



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


  // Render individual location item using LocationItem component
  const renderLocationItem = useCallback(({ item, index }: { item: LocationRecord; index: number }) => {
    // Check item validity
    if (!item || 
        typeof item.latitude !== 'number' || 
        typeof item.longitude !== 'number' ||
        isNaN(item.latitude) || 
        isNaN(item.longitude)) {
      return null;
    }

    const isRecent = (Date.now() - item.timestamp) < 300000; // Within 5 minutes
    const previousItem = index > 0 && locations[index - 1] ? locations[index - 1] : null;
    
    return (
      <Animated.View
        style={{
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        }}
      >
        <LocationItem
          item={item}
          index={index}
          previousItem={previousItem}
          isRecent={isRecent}
        />
      </Animated.View>
    );
  }, [locations, fadeAnim, slideAnim]);

  // Statistics render - advanced dashboard design
  const renderStats = useCallback(() => {
    if (!stats) return null;

    // More detailed statistics - Records, Distance, Accuracy
    const statItems = [
      {
        icon: 'location',
        value: stats.totalRecords ?? 0,
        label: t('home.totalRecords'),
        color: theme.colors.brand,
        backgroundColor: `${theme.colors.brand}15`,
      },
      {
        icon: 'route',
        value: formatDistance(stats.totalDistance ?? 0),
        label: t('home.totalDistance'),
        color: theme.colors.success,
        backgroundColor: `${theme.colors.success}15`,
      },
      {
        icon: 'target',
        value: `±${(stats.averageAccuracy ?? 0).toFixed(1)}m`,
        label: t('debug.averageAccuracy'),
        color: theme.colors.info,
        backgroundColor: `${theme.colors.info}15`,
      },
    ];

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
        <View style={styles.statsGrid}>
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
                <Icon name={item.icon} size="sm" color={item.color} />
              </View>
              <View style={styles.statContent}>
                <Text style={[styles.statValue, { color: item.color }]}>
                  {item.value}
                </Text>
                <Text style={[styles.statLabel, { color: theme.colors.textPrimary }]}>
                  {item.label}
                </Text>
              </View>
            </Animated.View>
          ))}
        </View>
      </Animated.View>
    );
  }, [stats, theme, t, fadeAnim, slideAnim]);

  // Header component for FlatList - modern design
  const renderListHeader = useCallback(() => (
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
      
      <View style={styles.headerContent}>
        <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>
          {t('debug.locationHistory')}
        </Text>
        <Button
          title={t('debug.cleanupButton')}
          icon={<Icon name="delete" size="sm" />}
          variant="ghost"
          size="small"
          onPress={handleCleanup}
          style={styles.cleanupButton}
        />
      </View>
    </Animated.View>
  ), [renderStats, fadeAnim, slideAnim, theme.colors.textPrimary, t, handleCleanup]);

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
            <View style={styles.emptyCard}>
              <Icon name="location-off" size="lg" color={theme.colors.textSecondary} />
              <Text style={[styles.emptyTitle, { color: theme.colors.textPrimary }]}>
                {t('debug.noLocationRecords')}
              </Text>
              <Text style={[styles.emptyDescription, { color: theme.colors.textSecondary }]}>
                {t('debug.noLocationRecordsDesc')}
              </Text>
            </View>
          </Animated.View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  // Main container
  container: {
    padding: 16,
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
  },
  
  // Header container
  headerContainer: {
    padding: 0, 
  },
  
  // Stats container
  statsContainer: {
    padding: 0, 
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 8, 
    marginBottom: 16,
  },
  statItem: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    minHeight: 120,
    position: 'relative',
    borderWidth: 1,
    flex: 1,
  },
  statIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
    lineHeight: 28,
    textAlign: 'center',
  },
  statLabel: {
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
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
  
  // Header content
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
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
  
  
  // Empty state
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
    paddingHorizontal: 32,
  },
  emptyCard: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  emptyTitle: {
    fontSize: 16,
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
