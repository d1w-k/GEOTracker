// 📄 DatabaseService.ts — Realm-based database service for managing location data persistence and retrieval.

import Realm from 'realm';
import { LocationRecord } from '../types/LocationTypes';

/**
 * Service for managing location data persistence using Realm database.
 * Handles data storage, retrieval, and cleanup operations.
 */
export class DatabaseService {
  private static instance: DatabaseService;
  private realm: Realm | null = null;

  private constructor() {}

  public static getInstance(): DatabaseService {
    if (!DatabaseService.instance) {
      DatabaseService.instance = new DatabaseService();
    }
    return DatabaseService.instance;
  }

  /**
   * Initializes the Realm database with the location record schema.
   */
  public async initialize(): Promise<void> {
    try {
      if (this.realm) {
        console.log('✅ Database already initialized');
        return;
      }

      const config: Realm.Configuration = {
        schema: [
          {
            name: 'LocationRecord',
            primaryKey: 'id',
            properties: {
              id: 'string',
              latitude: 'double',
              longitude: 'double',
              accuracy: 'double',
              altitude: 'double?',
              heading: 'double?',
              speed: 'double?',
              timestamp: 'double',
              synced: 'bool',
              batteryLevel: 'int?',
              isCharging: 'bool?',
              createdAt: 'date',
              updatedAt: 'date',
            },
          },
        ],
        schemaVersion: 2,
        onMigration: (_oldRealm: Realm, _newRealm: Realm) => {
          // Migration from version 1 to 2: Add batteryLevel and isCharging fields
          // New fields are optional (int?, bool?), so existing records will have null values
          // No explicit migration needed - Realm handles optional fields automatically
        },
      };

      this.realm = new Realm(config);
      console.log('✅ Database initialized');
    } catch (error) {
      console.error('❌ Database initialization error:', error);
      throw error;
    }
  }

  /**
   * Save location
   */
  public async saveLocation(location: LocationRecord): Promise<string> {
    try {
      if (!this.realm) {
        await this.initialize();
      }

      const id = location.id || Date.now().toString();
      const now = new Date();

      this.realm!.write(() => {
        this.realm!.create('LocationRecord', {
          id,
          latitude: location.latitude,
          longitude: location.longitude,
          accuracy: location.accuracy,
          altitude: location.altitude ?? null,
          heading: location.heading ?? null,
          speed: location.speed ?? null,
          timestamp: location.timestamp,
          synced: location.synced,
          batteryLevel: location.batteryLevel ?? null,
          isCharging: location.isCharging ?? null,
          createdAt: location.createdAt || now,
          updatedAt: location.updatedAt || now,
        }, Realm.UpdateMode.Modified);
      });

      console.log('✅ Location saved:', id, {
        batteryLevel: location.batteryLevel,
        isCharging: location.isCharging,
      });
      return id;
    } catch (error) {
      console.error('❌ Location save error:', error);
      throw error;
    }
  }

  /**
   * Get last location
   */
  public async getLastLocation(): Promise<LocationRecord | null> {
    try {
      if (!this.realm) {
        await this.initialize();
      }

      const locations = this.realm!.objects<LocationRecord>('LocationRecord')
        .sorted('timestamp', true)
        .slice(0, 1);

      return locations.length > 0 ? locations[0] : null;
    } catch (error) {
      console.error('❌ Get last location error:', error);
      return null;
    }
  }

  /**
   * Get all locations
   */
  public async getAllLocations(): Promise<LocationRecord[]> {
    try {
      if (!this.realm) {
        await this.initialize();
      }

      const locations = this.realm!.objects<LocationRecord>('LocationRecord')
        .sorted('timestamp', true);

      return Array.from(locations);
    } catch (error) {
      console.error('❌ Get locations error:', error);
      return [];
    }
  }

  /**
   * Get last N locations
   */
  public async getRecentLocations(limit: number = 10): Promise<LocationRecord[]> {
    try {
      if (!this.realm) {
        await this.initialize();
      }

      const locations = this.realm!.objects<LocationRecord>('LocationRecord')
        .sorted('timestamp', true)
        .slice(0, limit);

      return Array.from(locations);
    } catch (error) {
      console.error('❌ Get recent locations error:', error);
      return [];
    }
  }

  /**
   * Get unsynchronized locations
   */
  public async getUnsyncedLocations(): Promise<LocationRecord[]> {
    try {
      if (!this.realm) {
        await this.initialize();
      }

      const locations = this.realm!.objects<LocationRecord>('LocationRecord')
        .filtered('synced == false')
        .sorted('timestamp', true);

      return Array.from(locations);
    } catch (error) {
      console.error('❌ Get unsynchronized locations error:', error);
      return [];
    }
  }

  /**
   * Mark locations as synchronized
   */
  public async markAsSynced(ids: string[]): Promise<void> {
    try {
      if (!this.realm) {
        await this.initialize();
      }

      this.realm!.write(() => {
        ids.forEach(id => {
          const location = this.realm!.objectForPrimaryKey<LocationRecord>('LocationRecord', id);
          if (location) {
            location.synced = true;
            location.updatedAt = new Date();
          }
        });
      });

      console.log('✅ Locations synchronized:', ids.length);
    } catch (error) {
      console.error('❌ Mark locations as synchronized error:', error);
      throw error;
    }
  }

  /**
   * Mark locations as synchronized (alias)
   */
  public async markLocationsAsSynced(ids: string[]): Promise<void> {
    return this.markAsSynced(ids);
  }

  /**
   * Total location count
   */
  public async getLocationCount(): Promise<number> {
    try {
      if (!this.realm) {
        await this.initialize();
      }

      return this.realm!.objects<LocationRecord>('LocationRecord').length;
    } catch (error) {
      console.error('❌ Get location count error:', error);
      return 0;
    }
  }

  /**
   * Clean old locations (older than 30 days)
   */
  public async cleanOldLocations(): Promise<void> {
    try {
      if (!this.realm) {
        await this.initialize();
      }

      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const oldLocations = this.realm!.objects<LocationRecord>('LocationRecord')
        .filtered('createdAt < $0', thirtyDaysAgo);

      this.realm!.write(() => {
        this.realm!.delete(oldLocations);
      });

      console.log('✅ Old locations cleaned:', oldLocations.length);
    } catch (error) {
      console.error('❌ Clean old locations error:', error);
    }
  }

  /**
   * Delete all locations
   */
  public async clearAllLocations(): Promise<void> {
    try {
      console.log('🗑️ Starting clearAllLocations...');
      
      if (!this.realm) {
        console.log('📱 No Realm, initializing...');
        await this.initialize();
      }

      const allLocations = this.realm!.objects<LocationRecord>('LocationRecord');
      const count = allLocations.length;
      console.log(`📊 Records to delete: ${count}`);

      if (count === 0) {
        console.log('ℹ️ No records to delete');
        return;
      }

      this.realm!.write(() => {
        this.realm!.delete(allLocations);
      });

      console.log(`✅ ${count} location records deleted`);
    } catch (error) {
      console.error('❌ Delete all locations error:', error);
      throw error;
    }
  }

  /**
   * Close database
   */
  public close(): void {
    if (this.realm) {
      this.realm.close();
      this.realm = null;
      console.log('✅ Database closed');
    }
  }
}
