// 📄 LocationItem.tsx — Reusable location item component with modern design and theme integration.
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Platform,
} from 'react-native';
import { LocationRecord } from '../types/LocationTypes';
import { useI18n } from '../i18n/index';

// Modern UI Components
import Card from './ui/Card';
import Icon from './ui/Icon';

// Theme
import { useThemeContext } from '../contexts/ThemeContext';

interface LocationItemProps {
  item: LocationRecord;
  index: number;
  isRecent?: boolean;
  isLatest?: boolean;
  onPress?: () => void;
  style?: any;
}

/**
 * Renders a location item with coordinates, timestamp, and recent indicator.
 * Features compact layout, theme integration, and press effects.
 */
const LocationItem: React.FC<LocationItemProps> = ({
  item,
  index,
  isRecent = false,
  isLatest = false,
  onPress,
  style: _style,
}) => {
  const { t } = useI18n();
  const { theme } = useThemeContext();

  // Format speed
  const formatSpeed = (speed: number): string => {
    const kmh = speed * 3.6;
    if (kmh < 1) return `${(kmh * 1000).toFixed(0)} m/s`;
    return `${kmh.toFixed(1)} km/h`;
  };

  // Zaman formatla - daha okunabilir format
  const formatTime = (timestamp: number): string => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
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
  };

  // RecordedAt formatla - UTC ISO formatından okunabilir format
  const formatRecordedAt = (date: Date): string => {
    return date.toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <Card 
      variant="elevated" 
      color={isRecent ? 'success' : 'neutral'}
      style={[styles.locationItem, ...(isRecent ? [styles.recentLocationItem] : [])]}
      pressable={!!onPress}
      pressEffect="scale"
      onPress={onPress}
    >
      <View style={styles.locationContent}>
        {/* Left side - Icon and sequence number */}
        <View style={styles.locationLeft}>
          <View style={[styles.locationIconContainer, { backgroundColor: `${theme.colors.brand}15` }]}>
            <Icon 
              name="location" 
              size="sm" 
              color={theme.colors.brand}
            />
          </View>
          <View style={styles.locationNumberContainer}>
            <Text style={[styles.locationNumber, { color: theme.colors.brand }]}>
              #{index + 1}
            </Text>
            {isRecent && (
              <View style={[styles.recentDot, { backgroundColor: theme.colors.success }]} />
            )}
            {isLatest && (
              <View style={[styles.latestDot, { backgroundColor: theme.colors.warning }]} />
            )}
          </View>
        </View>

        {/* Middle section - Coordinates */}
        <View style={styles.locationCenter}>
          <Text style={[styles.coordinateText, { color: theme.colors.textPrimary }]}>
            {item.latitude.toFixed(6)}°, {item.longitude.toFixed(6)}°
          </Text>
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Icon name="target" size="xs" color={theme.colors.textSecondary} />
              <Text style={[styles.metaText, { color: theme.colors.textSecondary }]}>
                ±{item.accuracy.toFixed(1)}m
              </Text>
            </View>
            {item.altitude && (
              <View style={styles.metaItem}>
                <Icon name="arrow-up" size="xs" color={theme.colors.textSecondary} />
                <Text style={[styles.metaText, { color: theme.colors.textSecondary }]}>
                  {item.altitude.toFixed(1)}m
                </Text>
              </View>
            )}
            {item.speed && (
              <View style={styles.metaItem}>
                <Icon name="speed" size="xs" color={theme.colors.textSecondary} />
                <Text style={[styles.metaText, { color: theme.colors.textSecondary }]}>
                  {formatSpeed(item.speed)}
                </Text>
              </View>
            )}
            {item.batteryLevel  && (
              <View style={styles.metaItem}>
                <Icon 
                  name={item.isCharging ? "zap" : "battery"} 
                  size="xs" 
                  color={
                    item.isCharging ? theme.colors.success :
                    item.batteryLevel < 20 ? theme.colors.error :
                    item.batteryLevel < 50 ? theme.colors.warning :
                    theme.colors.textSecondary
                  } 
                />
                <Text style={[
                  styles.metaText,
                  item.batteryLevel < 20 ? styles.batteryLowText : styles.batteryNormalText,
                  { 
                    color: 
                      item.isCharging ? theme.colors.success :
                      item.batteryLevel < 20 ? theme.colors.error :
                      item.batteryLevel < 50 ? theme.colors.warning :
                      theme.colors.textSecondary,
                  }
                ]}>
                  {item.batteryLevel}%
                </Text>
                {item.isCharging && (
                  <View style={[styles.chargingBadge, { backgroundColor: `${theme.colors.success}20` }]}>
                    <Text style={[styles.chargingBadgeText, { color: theme.colors.success }]}>
                      {t('common.charging')}
                    </Text>
                  </View>
                )}
                {item.isCharging === false && (
                  <View style={[styles.chargingBadge, { backgroundColor: `${theme.colors.textTertiary}20` }]}>
                    <Text style={[styles.chargingBadgeText, { color: theme.colors.textTertiary }]}>
                      {t('common.notCharging')}
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>
        </View>

        {/* Right side - Time and badges */}
        <View style={styles.locationRight}>
          <View style={styles.badgeContainer}>
            {/* Sync durumu */}
            <View style={[
              styles.syncBadge, 
              { backgroundColor: item.synced ? theme.colors.success : theme.colors.error }
            ]}>
              <Icon 
                name={item.synced ? "check" : "close"} 
                size="xs" 
                color={theme.colors.textInverse}
              />
              <Text style={[styles.syncBadgeText, { color: theme.colors.textInverse }]}>
                {item.synced ? t('common.synced') : t('common.pending')}
              </Text>
            </View>
            
            {isRecent && (
              <View style={[styles.recentBadge, { backgroundColor: theme.colors.success }]}>
                <Text style={[styles.recentBadgeText, { color: theme.colors.textInverse }]}>
                  {t('common.recent')}
                </Text>
              </View>
            )}
            {isLatest && (
              <View style={[styles.latestBadge, { backgroundColor: theme.colors.warning }]}>
                <Text style={[styles.latestBadgeText, { color: theme.colors.textInverse }]}>
                  {t('home.lastLocation')}
                </Text>
              </View>
            )}
          </View>
          <Text style={[styles.locationTime, { color: theme.colors.textSecondary }]}>
            {formatTime(item.timestamp)}
          </Text>
          {item.createdAt && (
            <Text style={[styles.recordedAtText, { color: theme.colors.textTertiary }]}>
              {formatRecordedAt(item.createdAt)}
            </Text>
          )}
        </View>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  locationItem: {
    padding: 12,
    marginBottom: 8,
  },
  recentLocationItem: {
    borderLeftWidth: 3,
    borderLeftColor: '#7ACB94',
  },
  locationContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  locationLeft: {
    alignItems: 'center',
    minWidth: 50,
  },
  locationIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  locationNumberContainer: {
    alignItems: 'center',
    position: 'relative',
  },
  locationNumber: {
    fontSize: 12,
    fontWeight: '700',
  },
  recentDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 2,
  },
  latestDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 2,
    backgroundColor: '#FFD166',
  },
  locationCenter: {
    flex: 1,
    minWidth: 0,
  },
  coordinateText: {
    fontSize: 13,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontWeight: '500',
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 11,
    marginLeft: 4,
    opacity: 0.8,
  },
  batteryLowText: {
    fontWeight: '600',
  },
  batteryNormalText: {
    fontWeight: '400',
  },
  chargingText: {
    fontSize: 10,
    fontWeight: '600',
    marginLeft: 2,
  },
  chargingBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginLeft: 4,
  },
  chargingBadgeText: {
    fontSize: 9,
    fontWeight: '600',
  },
  locationRight: {
    alignItems: 'flex-end',
    minWidth: 80,
  },
  badgeContainer: { 
    gap: 4,
    marginBottom: 4,
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
  },
  syncBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 5, 
    borderRadius: 10, 
    justifyContent: 'center',
  },
  syncBadgeText: {
    fontSize: 8,
    fontWeight: '700',
    textTransform: 'uppercase', 
  },
  recentBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  recentBadgeText: {
    fontSize: 9,
    fontWeight: '600',
  },
  latestBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  latestBadgeText: {
    fontSize: 9,
    fontWeight: '600',
  },
  locationTime: {
    fontSize: 11,
    opacity: 0.7,
    textAlign: 'right',
  },
  recordedAtText: {
    fontSize: 9,
    opacity: 0.5,
    textAlign: 'right',
    marginTop: 2,
  },
});

export default LocationItem;
