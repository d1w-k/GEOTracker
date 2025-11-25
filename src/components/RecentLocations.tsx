// 📄 RecentLocations.tsx — Component for displaying recent location data with live updates and statistics.

/**
 * RECENT LOCATIONS COMPONENT - Shows last 5 locations on home page
 * 
 * This component:
 * - Listens to live location updates from LocationManager
 * - Gets last N locations from database
 * - Marks the latest location as "LATEST"
 * - Shows location info (coordinates, accuracy, time)
 * - Provides manual refresh with pull-to-refresh
 * 
 * Usage: <RecentLocations maxItems={5} />
 */
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { LocationRecord, LocationData } from '../types/LocationTypes';
import LocationManager from '../services/LocationManager';
import { useI18n } from '../i18n';
import { Title, Body, Caption } from './ui/Text';
import LocationItem from './LocationItem';

// Theme
import { useThemeContext } from '../contexts/ThemeContext';

interface RecentLocationsProps {
  maxItems?: number; // Maximum number of locations to show (default: 5)
}

const RecentLocations: React.FC<RecentLocationsProps> = ({ maxItems = 5 }) => {
  const [locations, setLocations] = useState<LocationRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [lastLocation, setLastLocation] = useState<LocationData | null>(null);
  const { t } = useI18n();
  const { theme } = useThemeContext();

  const locationManager = useRef(LocationManager.getInstance());

  // Load locations
  const loadLocations = useCallback(async () => {
    try {
      setLoading(true);
      const recentLocations = await locationManager.current.getRecentLocations(maxItems);
      setLocations(recentLocations);
      
      // Set the most recent location as lastLocation
      if (recentLocations.length > 0) {
        const latestLocation: LocationData = {
          latitude: recentLocations[0].latitude,
          longitude: recentLocations[0].longitude,
          accuracy: recentLocations[0].accuracy,
          altitude: recentLocations[0].altitude,
          speed: recentLocations[0].speed,
          timestamp: recentLocations[0].timestamp,
        };
        setLastLocation(latestLocation);
        console.log('RecentLocations: Latest location updated:', latestLocation);
      }
    } catch (error) {
      console.error('Error loading recent locations:', error);
    } finally {
      setLoading(false);
    }
  }, [maxItems]);

  // Listen to latest location from LocationManager
  useEffect(() => {
    const manager = locationManager.current;
    
    const handleLocationUpdate = (location: LocationData) => {
      setLastLocation(location);
      // Refresh list when latest location is updated
      loadLocations();
    };

    const handleStatusUpdate = (status: any) => {
      if (status.lastLocation) {
        setLastLocation(status.lastLocation);
      }
    };

    manager.addLocationListener(handleLocationUpdate);
    manager.addStatusListener(handleStatusUpdate);

    return () => {
      manager.removeLocationListener(handleLocationUpdate);
      manager.removeStatusListener(handleStatusUpdate);
    };
  }, [loadLocations]);

  // Initial data load on component mount
  useEffect(() => {
    loadLocations();
  }, [loadLocations]);

  // Refresh function
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadLocations();
    setRefreshing(false);
  }, [loadLocations]);


  // Render individual location item using LocationItem component
  const renderLocationItem = ({ item, index }: { item: LocationRecord; index: number }) => {
    const isLatest = !!(index === 0 && lastLocation && 
      Math.abs(item.latitude - lastLocation.latitude) < 0.0001 &&
      Math.abs(item.longitude - lastLocation.longitude) < 0.0001);
    const isRecent = (Date.now() - item.timestamp) < 300000; // Within 5 minutes

    return (
      <LocationItem
        item={item}
        index={index}
        isRecent={isRecent}
        isLatest={isLatest}
        style={styles.locationItem}
      />
    );
  };

  if (loading && locations.length === 0) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.colors.backgroundPrimary }]}>
        <ActivityIndicator size="large" color={theme.colors.brand} />
        <Body color="secondary" style={styles.loadingText}>{t('common.loading')}</Body>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surfacePrimary }]}>
      <View style={[styles.header, { borderBottomColor: theme.colors.borderLight }]}>
        <Title size="lg" color="primary" style={[styles.title, { color: theme.colors.textPrimary }]}>
          📍 {t('home.recentLocations')}
        </Title>
        <TouchableOpacity style={[styles.refreshButton, { backgroundColor: theme.colors.surfaceSecondary }]} onPress={onRefresh}>
          <Caption color="brand" style={styles.refreshButtonText}>🔄</Caption>
        </TouchableOpacity>
      </View>

      <ScrollView
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh}
            tintColor={theme.colors.brand}
            colors={[theme.colors.brand]}
          />
        }
        showsVerticalScrollIndicator={false}
        style={styles.scrollView}
      >
        {locations.length === 0 ? (
          <View style={[styles.emptyContainer, { backgroundColor: theme.colors.surfacePrimary }]}>
            <Body color="secondary" style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
              {t('home.noLocationData')}
            </Body>
            <Caption color="tertiary" style={[styles.emptySubtext, { color: theme.colors.textTertiary }]}>
              {t('home.subtitle')}
            </Caption>
          </View>
        ) : (
          locations.map((item, index) => (
            <View key={`${item.id}-${item.timestamp}`}>
              {renderLocationItem({ item, index })}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    margin: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    flex: 1,
    // backgroundColor applied with theme
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 30,
    borderRadius: 12,
    margin: 16,
    // backgroundColor applied with theme
  },
  loadingText: {
    marginTop: 8,
    fontSize: 13,
    // color applied with theme
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    // borderBottomColor applied with theme
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    // color applied with theme
  },
  refreshButton: {
    padding: 8,
    borderRadius: 8,
    // backgroundColor applied with theme
  },
  refreshButtonText: {
    fontSize: 14,
  },
  locationItem: {
    marginBottom: 8,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 30,
    // backgroundColor applied with theme
  },
  emptyText: {
    fontSize: 14,
    // color applied with theme
    marginBottom: 4,
  },
  emptySubtext: {
    fontSize: 12,
    // color applied with theme
  },
});

export default RecentLocations;
