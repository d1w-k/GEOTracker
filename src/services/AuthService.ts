/**
 * Auth Service - JWT Token Management
 * 
 * Responsibilities:
 * - JWT token management
 * - Authentication flow
 * - Token refresh mechanism
 * - Secure storage
 * - Token expiration check
 * 
 * Added as a new service without touching existing services.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiService } from './ApiService';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

export interface LoginResponse {
  success: boolean;
  data?: {
    user: AuthUser;
    tokens: AuthTokens;
  };
  error?: {
    code: string;
    message: string;
  };
}

export interface RefreshTokenResponse {
  success: boolean;
  data?: {
    accessToken: string;
    expiresAt: number;
  };
  error?: {
    code: string;
    message: string;
  };
}

export class AuthService {
  private static instance: AuthService;
  private apiService: ApiService;
  private currentTokens: AuthTokens | null = null;
  private currentUser: AuthUser | null = null;
  private refreshPromise: Promise<boolean> | null = null;

  // Storage keys
  private readonly STORAGE_KEYS = {
    ACCESS_TOKEN: 'auth_access_token',
    REFRESH_TOKEN: 'auth_refresh_token',
    TOKEN_EXPIRES_AT: 'auth_token_expires_at',
    USER_DATA: 'auth_user_data',
  };

  private constructor() {
    this.apiService = ApiService.getInstance();
  }

  public static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  /**
   * Start service - load saved tokens
   */
  public async initialize(): Promise<void> {
    try {
      console.log('🚀 Starting AuthService...');
      
      // Load saved tokens
      await this.loadSavedTokens();
      
      // Check token validity
      if (this.currentTokens) {
        const isValid = await this.validateToken();
        if (!isValid) {
          console.log('⚠️ Token invalid, cleaning...');
          await this.logout();
        }
      }
      
      console.log('✅ AuthService started');
    } catch (error) {
      console.error('❌ AuthService start error:', error);
      throw error;
    }
  }


  /**
   * Refresh token
   */
  public async refreshToken(): Promise<boolean> {
    try {
      // If refresh process is already ongoing, return the same promise
      if (this.refreshPromise) {
        return await this.refreshPromise;
      }

      if (!this.currentTokens?.refreshToken) {
        console.log('❌ No refresh token');
        return false;
      }

      console.log('🔄 Refreshing token...');
      
      this.refreshPromise = this.performTokenRefresh();
      const result = await this.refreshPromise;
      this.refreshPromise = null;
      
      return result;
    } catch (error) {
      console.error('❌ Token refresh error:', error);
      this.refreshPromise = null;
      return false;
    }
  }

  /**
   * Perform token refresh operation
   */
  private async performTokenRefresh(): Promise<boolean> {
    try {
      // Token refresh not required for Virtual Event API
      // Just return false
      console.log('⚠️ Token refresh not required for Virtual Event API');
      return false;
    } catch (error) {
      console.error('❌ Token refresh error:', error);
      await this.logout();
      return false;
    }
  }

  /**
   * Check token validity
   */
  public async validateToken(): Promise<boolean> {
    if (!this.currentTokens) {
      return false;
    }

    // Token expiration check
    const now = Date.now();
    const expiresAt = this.currentTokens.expiresAt;
    
    if (now >= expiresAt) {
      console.log('⚠️ Token expired');
      return false;
    }

    // Refresh 5 minutes before expiration
    const fiveMinutes = 5 * 60 * 1000;
    if (expiresAt - now <= fiveMinutes) {
      console.log('🔄 Token expiration approaching, refreshing...');
      return await this.refreshToken();
    }

    return true;
  }

  /**
   * Get valid access token
   */
  public async getValidAccessToken(): Promise<string | null> {
    try {
      const isValid = await this.validateToken();
      
      if (isValid && this.currentTokens) {
        return this.currentTokens.accessToken;
      }
      
      return null;
    } catch (error) {
      console.error('❌ Get token error:', error);
      return null;
    }
  }

  /**
   * Get user information
   */
  public getCurrentUser(): AuthUser | null {
    return this.currentUser;
  }

  /**
   * Check if logged in
   */
  public isAuthenticated(): boolean {
    return this.currentTokens !== null && this.currentUser !== null;
  }

  /**
   * Logout
   */
  public async logout(): Promise<void> {
    try {
      console.log('👋 Logging out...');
      
      // Server logout not required for Virtual Event API
      
      // Clear local storage
      await this.clearTokens();
      
      // Clear memory
      this.currentTokens = null;
      this.currentUser = null;
      this.refreshPromise = null;
      
      console.log('✅ Logged out');
    } catch (error) {
      console.error('❌ Logout error:', error);
      // Do local cleanup even if there is an error
      await this.clearTokens();
      this.currentTokens = null;
      this.currentUser = null;
      this.refreshPromise = null;
    }
  }

  /**
   * Save tokens
   */
  public async saveTokens(tokens: AuthTokens): Promise<void> {
    try {
      await AsyncStorage.multiSet([
        [this.STORAGE_KEYS.ACCESS_TOKEN, tokens.accessToken],
        [this.STORAGE_KEYS.REFRESH_TOKEN, tokens.refreshToken],
        [this.STORAGE_KEYS.TOKEN_EXPIRES_AT, tokens.expiresAt.toString()],
      ]);
      console.log('💾 Tokens saved');
    } catch (error) {
      console.error('❌ Token save error:', error);
      throw error;
    }
  }

  /**
   * Save user information
   */
  private async saveUserData(user: AuthUser): Promise<void> {
    try {
      await AsyncStorage.setItem(this.STORAGE_KEYS.USER_DATA, JSON.stringify(user));
      console.log('💾 User information saved');
    } catch (error) {
      console.error('❌ Save user information error:', error);
      throw error;
    }
  }

  /**
   * Load saved tokens
   */
  private async loadSavedTokens(): Promise<void> {
    try {
      const [accessToken, refreshToken, expiresAtStr, userDataStr] = await AsyncStorage.multiGet([
        this.STORAGE_KEYS.ACCESS_TOKEN,
        this.STORAGE_KEYS.REFRESH_TOKEN,
        this.STORAGE_KEYS.TOKEN_EXPIRES_AT,
        this.STORAGE_KEYS.USER_DATA,
      ]);

      if (accessToken[1] && refreshToken[1] && expiresAtStr[1]) {
        this.currentTokens = {
          accessToken: accessToken[1],
          refreshToken: refreshToken[1],
          expiresAt: parseInt(expiresAtStr[1], 10),
        };

        if (userDataStr[1]) {
          this.currentUser = JSON.parse(userDataStr[1]);
        }

        console.log('📱 Saved tokens loaded');
      }
    } catch (error) {
      console.error('❌ Load saved tokens error:', error);
    }
  }

  /**
   * Clear tokens
   */
  private async clearTokens(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([
        this.STORAGE_KEYS.ACCESS_TOKEN,
        this.STORAGE_KEYS.REFRESH_TOKEN,
        this.STORAGE_KEYS.TOKEN_EXPIRES_AT,
        this.STORAGE_KEYS.USER_DATA,
      ]);
      console.log('🧹 Tokens cleared');
    } catch (error) {
      console.error('❌ Clear tokens error:', error);
    }
  }

  /**
   * Get token expiration
   */
  public getTokenExpirationTime(): number | null {
    return this.currentTokens?.expiresAt || null;
  }

  /**
   * Get remaining time until token expiration (ms)
   */
  public getTimeUntilExpiration(): number | null {
    if (!this.currentTokens) {
      return null;
    }

    const now = Date.now();
    const expiresAt = this.currentTokens.expiresAt;
    
    return Math.max(0, expiresAt - now);
  }

  /**
   * Clear service
   */
  public destroy(): void {
    this.currentTokens = null;
    this.currentUser = null;
    this.refreshPromise = null;
    console.log('🧹 AuthService cleared');
  }
}
