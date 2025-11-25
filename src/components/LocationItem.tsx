// 📄 LocationItem.tsx — Reusable location item component with modern design and theme integration.
import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Platform,
} from 'react-native';
import { LocationRecord } from '../types/LocationTypes';
import { useI18n } from '../i18n/index';

// Modern UI Components
import Icon from './ui/Icon';

// Theme
import { useThemeContext } from '../contexts/ThemeContext';

interface LocationItemProps {
  item: LocationRecord;
  index: number;
  previousItem?: LocationRecord | null;
  isRecent?: boolean;
  isLatest?: boolean;
  onPress?: () => void;
  style?: any;
}

// Calculate distance between two coordinates using Haversine formula (in meters)
const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
  try {
    if (
      typeof lat1 !== 'number' ||
      typeof lon1 !== 'number' ||
      typeof lat2 !== 'number' ||
      typeof lon2 !== 'number' ||
      isNaN(lat1) ||
      isNaN(lon1) ||
      isNaN(lat2) ||
      isNaN(lon2) ||
      !isFinite(lat1) ||
      !isFinite(lon1) ||
      !isFinite(lat2) ||
      !isFinite(lon2)
    ) {
      return 0;
    }

    const R = 6371e3;
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    const distance = R * c;

    if (isNaN(distance) || !isFinite(distance) || distance < 0) {
      return 0;
    }

    return distance;
  } catch (error) {
    console.error('Distance calculation error:', error);
    return 0;
  }
};

/**
 * Renders a location item with coordinates, timestamp, and recent indicator.
 * Features compact layout, theme integration, and press effects.
 */
const LocationItem: React.FC<LocationItemProps> = ({
  item,
  index: _index,
  previousItem,
  isRecent: _isRecent = false,
  isLatest: _isLatest = false,
  onPress: _onPress,
  style: _style,
}) => {
  const { t } = useI18n();
  const { theme } = useThemeContext();

  // Validate item - must be called before any early returns
  const isValidItem = useMemo(() => {
    try {
      return (
        item &&
        typeof item === 'object' &&
        typeof item.latitude === 'number' &&
        typeof item.longitude === 'number' &&
        !isNaN(item.latitude) &&
        !isNaN(item.longitude) &&
        isFinite(item.latitude) &&
        isFinite(item.longitude) &&
        item.latitude >= -90 &&
        item.latitude <= 90 &&
        item.longitude >= -180 &&
        item.longitude <= 180
      );
    } catch (error) {
      console.error('Item validation error:', error);
      return false;
    }
  }, [item]);

  // Format coordinates safely
  const formattedCoordinates = useMemo(() => {
    try {
      const lat = typeof item.latitude === 'number' && !isNaN(item.latitude)
        ? item.latitude.toFixed(6)
        : '0.000000';
      const lon = typeof item.longitude === 'number' && !isNaN(item.longitude)
        ? item.longitude.toFixed(6)
        : '0.000000';
      return `${lat}°, ${lon}°`;
    } catch (error) {
      console.error('Coordinate formatting error:', error);
      return '0.000000°, 0.000000°';
    }
  }, [item.latitude, item.longitude]);

  // Format speed helper
  const formatSpeed = useMemo(() => {
    return (speed: number): string => {
      try {
        if (typeof speed !== 'number' || isNaN(speed) || speed < 0) {
          return '0 km/h';
        }
        const kmh = speed * 3.6;
        if (kmh < 1) {
          return `${(kmh * 1000).toFixed(0)} m/s`;
        }
        return `${kmh.toFixed(1)} km/h`;
      } catch (error) {
        console.error('Speed formatting error:', error);
        return '0 km/h';
      }
    };
  }, []);

  // Calculate distance to previous location
  const distance = useMemo(() => {
    try {
      if (!previousItem) {
        return 0;
      }

      const prevLat = previousItem.latitude;
      const prevLon = previousItem.longitude;
      const currLat = item.latitude;
      const currLon = item.longitude;

      if (
        typeof prevLat !== 'number' ||
        typeof prevLon !== 'number' ||
        typeof currLat !== 'number' ||
        typeof currLon !== 'number' ||
        isNaN(prevLat) ||
        isNaN(prevLon) ||
        isNaN(currLat) ||
        isNaN(currLon) ||
        !isFinite(prevLat) ||
        !isFinite(prevLon) ||
        !isFinite(currLat) ||
        !isFinite(currLon)
      ) {
        return 0;
      }

      const calculatedDistance = calculateDistance(prevLat, prevLon, currLat, currLon);
      return calculatedDistance;
    } catch (error) {
      console.error('Distance calculation error:', error);
      return 0;
    }
  }, [previousItem, item.latitude, item.longitude]);

  // Format time
  const formattedTime = useMemo(() => {
    try {
      if (!item.timestamp || typeof item.timestamp !== 'number' || isNaN(item.timestamp)) {
        return t('common.justNow');
      }

      const date = new Date(item.timestamp);
      if (isNaN(date.getTime())) {
        return t('common.justNow');
      }

      const now = Date.now();
      const diffMs = now - item.timestamp;
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffMins < 1) return t('common.justNow');
      if (diffMins < 60) return `${diffMins}${t('common.minutesAgo')}`;
      if (diffHours < 24) return `${diffHours}${t('common.hoursAgo')}`;
      if (diffDays < 7) return `${diffDays}${t('common.daysAgo')}`;

      return date.toLocaleDateString('tr-TR', {
        day: '2-digit',
        month: '2-digit',
        year: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch (error) {
      console.error('Time formatting error:', error);
      return t('common.justNow');
    }
  }, [item.timestamp, t]);

  // Format altitude safely
  const formattedAltitude = useMemo(() => {
    try {
      let altitudeValue: number;

      // Check if altitude exists and is a valid number
      if (item.altitude === undefined || item.altitude === null) {
        // Default value if altitude is not available
        altitudeValue = 0;
      } else {
        // Convert to number if it's a string
        altitudeValue = typeof item.altitude === 'string' 
          ? parseFloat(item.altitude) 
          : item.altitude;

        if (
          typeof altitudeValue !== 'number' ||
          isNaN(altitudeValue) ||
          !isFinite(altitudeValue)
        ) {
          // Default value if altitude is invalid
          altitudeValue = 0;
        }
      }

      // Show altitude (default 0.0m if not available)
      return `${altitudeValue >= 0 ? '+' : ''}${altitudeValue.toFixed(1)}m`;
    } catch (error) {
      console.error('Altitude formatting error:', error, 'item.altitude:', item.altitude);
      // Default value on error
      return '+0.0m';
    }
  }, [item.altitude]);

  // Format speed safely
  const formattedSpeed = useMemo(() => {
    try {
      let speedValue: number;

      if (
        item.speed === undefined ||
        item.speed === null
      ) {
        // Default value if speed is not available
        speedValue = 0;
      } else {
        // Convert to number if it's a string
        speedValue = typeof item.speed === 'string' 
          ? parseFloat(item.speed) 
          : item.speed;

        if (
          typeof speedValue !== 'number' ||
          isNaN(speedValue) ||
          !isFinite(speedValue) ||
          speedValue < 0
        ) {
          // Default value if speed is invalid
          speedValue = 0;
        }
      }

      // Show speed (default 0 km/h if not available)
      return formatSpeed(speedValue);
    } catch (error) {
      console.error('Speed formatting error:', error);
      // Default value on error
      return '0 km/h';
    }
  }, [item.speed, formatSpeed]);

  // Format distance
  const formattedDistance = useMemo(() => {
    try {
      let distanceValue: number;

      if (distance === undefined || distance === null || isNaN(distance) || !isFinite(distance)) {
        // Default value if distance is not available
        distanceValue = 0;
      } else {
        distanceValue = distance;
      }

      // Show distance (default 0.0m if not available or very small)
      if (distanceValue < 0.1) {
        distanceValue = 0;
      }

      return `${distanceValue.toFixed(1)}m`;
    } catch (error) {
      console.error('Distance formatting error:', error);
      // Default value on error
      return '0.0m';
    }
  }, [distance]);

  // Early return after all hooks
  if (!isValidItem) {
    return null;
  }

  try {
    return (
      <View style={styles.locationItemContainer}>
        <View style={[styles.leftBorder, { backgroundColor: theme.colors.success }]} />

        <View style={[styles.locationItem, { backgroundColor: theme.colors.surfacePrimary }]}>
          <View style={styles.locationContent}>
            <View style={styles.locationHeader}>
              <Text style={[styles.coordinateText, { color: theme.colors.textPrimary }]}>
                {formattedCoordinates}
              </Text>
              <View style={styles.timeContainer}>
                {item.synced !== undefined && (
                  <Icon
                    name={item.synced ? "success" : "sync"}
                    size="xs"
                    color={item.synced ? theme.colors.success : theme.colors.warning}
                    style={styles.syncIcon}
                  />
                )}
                <Text style={[styles.locationTime, { color: theme.colors.textSecondary }]}>
                  {formattedTime}
                </Text>
              </View>
            </View>

            <View style={styles.metaRow}>
              {formattedAltitude && (
                <View style={styles.metaItem}>
                  <Icon name="target" size="xs" color={theme.colors.textSecondary} />
                  <Text style={[styles.metaText, { color: theme.colors.textSecondary }]}>
                    {formattedAltitude}
                  </Text>
                </View>
              )}
              {formattedDistance && (
                <View style={styles.metaItem}>
                  <Icon name="info" size="xs" color={theme.colors.textSecondary} />
                  <Text style={[styles.metaText, { color: theme.colors.textSecondary }]}>
                    {formattedDistance}
                  </Text>
                </View>
              )}
              {formattedSpeed && (
                <View style={styles.metaItem}>
                  <Icon name="speed" size="xs" color={theme.colors.textSecondary} />
                  <Text style={[styles.metaText, { color: theme.colors.textSecondary }]}>
                    {formattedSpeed}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>
      </View>
    );
  } catch (error) {
    console.error('LocationItem render error:', error);
    return null;
  }
};

const styles = StyleSheet.create({
  locationItemContainer: {
    flexDirection: 'row',
     marginBottom: 12,
  },
  leftBorder: {
    width: 4,
    borderRadius: 2,
    marginRight: 12,
    minHeight: 80,
  },
  locationItem: {
    flex: 1,
    padding: 14,
    minWidth: 0,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  locationContent: {
    flexDirection: 'column',
    gap: 12,
  },
  locationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  coordinateText: {
    fontSize: 13,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontWeight: '500',
    flex: 1,
    lineHeight: 18,
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 12,
  },
  syncIcon: {
    marginRight: 2,
  },
  locationTime: {
    fontSize: 10,
    fontWeight: '400',
    lineHeight: 14,
    opacity: 0.7,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 10,
    fontWeight: '400',
    lineHeight: 14,
    opacity: 0.8,
  },
});

export default LocationItem;
