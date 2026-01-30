/**
 * User Service
 * Handles user authentication, profile management, and user-related operations
 */

import { Platform } from 'react-native';
import { API_CONFIG } from '../../config/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiService } from '../api/ApiService';
// User Service - No zustand import needed here

function normalizeUri(uri: string): string {
  if (!uri) return uri;
  if (Platform.OS === 'android' && !uri.startsWith('file://') && !uri.startsWith('content://') && !uri.startsWith('http')) {
    return `file://${uri}`;
  }
  return uri;
}

export interface User {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  avatar?: string;
  coverImage?: string;
  accountType: "basic" | "premium";
  verified: boolean;
  followerCount: number;
  followingCount: number;
  socialLinks?: {
    website?: string;
    instagram?: string;
    twitter?: string;
    youtube?: string;
    tiktok?: string;
  };
  preferences: {
    theme: "light" | "dark" | "auto";
    language: string;
    currency: string;
    notifications: {
      email: boolean;
      push: boolean;
      sms: boolean;
    };
  };
  subscription?: {
    isActive: boolean;
    plan: "basic" | "premium";
    provider: "stripe" | "paypal" | "paystack" | null;
    startDate?: Date | string;
    endDate?: Date | string;
    renewalDate?: Date | string;
    autoRenew: boolean;
  };
  userStats: {
    videoCount?: number;
    totalSales?: number;
    rating?: number;
    totalViews: number;
    totalLikes: number;
    totalShares: number;
    totalOrders: number;
    totalSpent: number;
    totalRevenue: number;
  };
  // Legacy fields for backward compatibility
  id?: string;
  fullName?: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  address?: Address;
  createdAt?: string;
  updatedAt?: string;
}

export interface Address {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

export interface UserPreferences {
  notifications: {
    email: boolean;
    push: boolean;
    sms: boolean;
  };
  theme: 'light' | 'dark' | 'auto';
  language: string;
  currency: string;
}

export interface UserStats {
  totalOrders: number;
  totalSpent: number;
  favoriteCreators: number;
  savedItems: number;
}

/** User in followers/following lists; may include relationship flags from API */
export interface FollowerUser extends Pick<User, '_id' | 'firstName' | 'lastName' | 'username' | 'avatar' | 'verified'> {
  isFollowing?: boolean;
  followsYou?: boolean;
}

class UserService {
  private baseUrl = API_CONFIG.BASE_URL;
  private readonly TOKEN_KEY = '@TradeWave:authToken';
  private readonly USER_DATA_KEY = '@TradeWave:userData';

  /**
   * Authenticate user
   */
  async login(email: string, password: string): Promise<{ user: User; token: string }> {
    try {
      const data = await apiService.post<{ user: User; token: string }>(
        API_CONFIG.ENDPOINTS.AUTH.LOGIN,
        { email, password },
        { requireAuth: false }
      );

      // Store token and user data for persistent login
      if (data?.token) {
        await AsyncStorage.setItem(this.TOKEN_KEY, data.token);
      }

      // Store user data locally for offline access
      if (data?.user) {
        await AsyncStorage.setItem(this.USER_DATA_KEY, JSON.stringify(data.user));
      }

      return data;
    } catch (error: any) {
      // ApiService already handles network errors and timeouts
      // Just rethrow with user-friendly message if needed
      throw error;
    }
  }

  /**
   * Register new user
   */
  async signup(data: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    confirmPassword: string;
  }): Promise<{ user: User; token: string }> {
    try {
      const responseData = await apiService.post<{ user: User; token: string }>(
        API_CONFIG.ENDPOINTS.AUTH.REGISTER,
        {
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email,
          password: data.password,
          confirmPassword: data.confirmPassword,
        },
        { requireAuth: false }
      );

      // Store token and user data for persistent login
      if (responseData?.token) {
        await AsyncStorage.setItem(this.TOKEN_KEY, responseData.token);
      }

      // Store user data locally for offline access
      if (responseData?.user) {
        await AsyncStorage.setItem(this.USER_DATA_KEY, JSON.stringify(responseData.user));
      }

      return responseData;
    } catch (error: any) {
      // ApiService already handles network errors and timeouts
      // Just rethrow with user-friendly message if needed
      throw error;
    }
  }

  /**
   * Verify email with OTP code
   */
  async verifyEmail(email: string, code: string): Promise<{ user: User; token: string }> {
    try {
      const responseData = await apiService.post<{ user: User; token: string }>(
        API_CONFIG.ENDPOINTS.AUTH.VERIFY_EMAIL,
        { email, code },
        { requireAuth: false }
      );

      // Store token if provided
      if (responseData?.token) {
        await AsyncStorage.setItem(this.TOKEN_KEY, responseData.token);
      }

      return responseData;
    } catch (error: any) {
      // ApiService already handles network errors and timeouts
      // Just rethrow with user-friendly message if needed
      throw error;
    }
  }

  /**
   * Get current user profile (handles { user } wrapper from API)
   */
  async getProfile(): Promise<User> {
    const res = await apiService.get<any>(API_CONFIG.ENDPOINTS.USER.ME);
    if (res && typeof res === 'object' && res.user) return res.user as User;
    return res as User;
  }

  /**
   * Get user feed (handles array or { feed } / { videos } / { data } from API).
   * If the API returns { user } only (wrong endpoint response), returns [].
   */
  async getFeed(): Promise<any[]> {
    try {
      const res = await apiService.get<any>(API_CONFIG.ENDPOINTS.USER.FEED);
      if (Array.isArray(res)) return res;
      if (!res || typeof res !== 'object') return [];
      const data = res.data;
      const arr =
        res.feed ??
        res.videos ??
        res.posts ??
        res.contents ??
        (Array.isArray(data) ? data : null) ??
        data?.feed ??
        data?.videos ??
        data?.posts ??
        res.user?.feed ??
        res.user?.posts ??
        res.user?.content ??
        [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  /**
   * Get public profile by username
   */
  async getPublicProfile(username: string): Promise<User> {
    return apiService.get<User>(API_CONFIG.ENDPOINTS.USER.VIEW_PAGE(username));
  }

  /**
   * Follow a user
   * POST /v1/user/:userId/follow
   * Authorization: Bearer <token>
   * No response body.
   */
  async followUser(userId: string): Promise<void> {
    await apiService.post<void>(API_CONFIG.ENDPOINTS.USER.FOLLOW(userId));
  }

  /**
   * Unfollow a user
   * POST /v1/user/:userId/unfollow
   * Authorization: Bearer <token>
   * No response body.
   */
  async unfollowUser(userId: string): Promise<void> {
    await apiService.post<void>(API_CONFIG.ENDPOINTS.USER.UNFOLLOW(userId));
  }

  /**
   * Get list of users who follow the given user
   * GET /v1/user/:userId/followers
   */
  async getFollowers(userId: string, page: number = 1, limit: number = 50): Promise<FollowerUser[]> {
    try {
      const path = `${API_CONFIG.ENDPOINTS.USER.FOLLOWERS(userId)}?page=${page}&limit=${limit}`;
      const res = await apiService.get<any>(path);
      const raw = res?.followers ?? res?.data ?? (Array.isArray(res) ? res : []);
      const list = Array.isArray(raw) ? raw : [];
      return list.map((u: any) => this.normalizeFollowerUser(u));
    } catch (_) {
      return [];
    }
  }

  /**
   * Get list of users the given user follows
   * GET /v1/user/:userId/following
   * Each returned user is followed by the profile user, so isFollowing is set true.
   */
  async getFollowing(userId: string, page: number = 1, limit: number = 50): Promise<FollowerUser[]> {
    try {
      const path = `${API_CONFIG.ENDPOINTS.USER.FOLLOWING(userId)}?page=${page}&limit=${limit}`;
      const res = await apiService.get<any>(path);
      const raw = res?.following ?? res?.data ?? (Array.isArray(res) ? res : []);
      const list = Array.isArray(raw) ? raw : [];
      return list.map((u: any) => ({ ...this.normalizeFollowerUser(u), isFollowing: true }));
    } catch (_) {
      return [];
    }
  }

  private normalizeFollowerUser(u: any): FollowerUser {
    const id = String(u._id ?? u.id ?? '');
    return {
      _id: id,
      firstName: u.firstName ?? u.first_name ?? '',
      lastName: u.lastName ?? u.last_name ?? '',
      username: u.username ?? u.email?.split('@')[0] ?? '',
      avatar: u.avatar,
      verified: Boolean(u.verified),
      isFollowing: u.isFollowing ?? u.is_following ?? false,
      followsYou: u.followsYou ?? u.follows_you ?? false,
    };
  }

  /**
   * Update user profile
   */
  async updateProfile(data: Partial<User>): Promise<User> {
    return apiService.patch<User>(API_CONFIG.ENDPOINTS.USER.UPDATE_PROFILE, data);
  }

  /**
   * Update user profile with FormData (supports file uploads)
   */
  async updateProfileFormData(data: {
    categories?: string[];
    avatar?: string;
    coverImage?: string;
    bio?: string;
    firstName?: string;
    lastName?: string;
    username?: string;
    socialLinks?: User['socialLinks'];
  }): Promise<User> {
    const formData = new FormData();

    // Add categories as JSON array string
    if (data.categories && data.categories.length > 0) {
      formData.append('categories', JSON.stringify(data.categories));
    }

    // Add avatar file if provided
    if (data.avatar) {
      formData.append('avatar', {
        uri: data.avatar,
        type: 'image/jpeg',
        name: 'avatar.jpg',
      } as any);
    }

    // Add cover image file if provided
    if (data.coverImage) {
      formData.append('coverImage', {
        uri: data.coverImage,
        type: 'image/jpeg',
        name: 'cover.jpg',
      } as any);
    }

    // Add bio text if provided
    if (data.bio) {
      formData.append('bio', data.bio);
    }

    // Add other fields if provided
    if (data.firstName) {
      formData.append('firstName', data.firstName);
    }
    if (data.lastName) {
      formData.append('lastName', data.lastName);
    }
    if (data.username) {
      formData.append('username', data.username);
    }
    if (data.socialLinks) {
      formData.append('socialLinks', JSON.stringify(data.socialLinks));
    }

    return apiService.patchFormData<User>(API_CONFIG.ENDPOINTS.USER.UPDATE_PROFILE, formData);
  }

  /**
   * Create product — same pattern as content: build FormData in service, postFormData.
   */

  /**
   * Update product (PATCH FormData): category, price, description, originalPrice, featured, images
   */
  async updateProduct(productId: string, formData: FormData): Promise<any> {
    return apiService.patchFormData(API_CONFIG.ENDPOINTS.USER.UPDATE_PRODUCT(productId), formData, { requireAuth: true });
  }

  /**
   * Get list of user's products
   */
  async getMyProducts(): Promise<any[]> {
    try {
      const data = await apiService.get<any>(API_CONFIG.ENDPOINTS.USER.MY_PRODUCTS);
      return Array.isArray(data) ? data : data.products || [];
    } catch (e) {
      // If no response body, return empty array
      return [];
    }
  }

  /**
   * Get product by ID (for feed when only IDs are returned)
   */
  async getProductById(productId: string): Promise<{ id: string; name: string; price: number; image?: string } | null> {
    if (!productId?.trim()) return null;
    try {
      const data = await apiService.get<any>(API_CONFIG.ENDPOINTS.PRODUCT.GET_BY_ID(productId));
      const raw = data?.data ?? data?.product ?? data;
      if (!raw) return null;
      const id = String(raw._id ?? raw.id ?? productId);
      const name = raw.name ?? raw.productName ?? raw.title ?? 'Product';
      const price = Number(raw.price ?? raw.unitPrice) || 0;
      const image = raw.image ?? raw.productImage ?? raw.thumbnail ?? raw.images?.[0] ?? '';
      return { id, name, price, image };
    } catch {
      return null;
    }
  }

  /**
   * Get user statistics
   */
  async getUserStats(): Promise<UserStats> {
    return apiService.get<UserStats>('/users/me/stats');
  }

  /**
   * Update user preferences
   */
  async updatePreferences(preferences: Partial<UserPreferences>): Promise<UserPreferences> {
    return apiService.patch<UserPreferences>('/users/me/preferences', preferences);
  }

  /**
   * Upload user avatar
   */
  async uploadAvatar(imageUri: string): Promise<string> {
    const formData = new FormData();
    formData.append('avatar', {
      uri: imageUri,
      type: 'image/jpeg',
      name: 'avatar.jpg',
    } as any);

    const data = await apiService.postFormData<{ avatarUrl: string }>('/users/me/avatar', formData);
    return data.avatarUrl;
  }

  /**
   * Reset password
   */
  async resetPassword(email: string): Promise<void> {
    await apiService.post(API_CONFIG.ENDPOINTS.AUTH.RESET_PASSWORD, { email }, { requireAuth: false });
  }

  /**
   * Change password
   */
  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await apiService.patch('/users/me/password', { currentPassword, newPassword });
  }

  /**
   * Delete user account
   */
  async deleteAccount(): Promise<void> {
    await apiService.delete('/users/me');
  }

  /**
   * Get authentication token (from secure storage)
   */
  private async getToken(): Promise<string> {
    try {
      const token = await AsyncStorage.getItem(this.TOKEN_KEY);
      return token || '';
    } catch (error) {
      return '';
    }
  }

  /**
   * Check if user has a stored token and validate it
   * Used for persistent authentication on app startup
   * Falls back to stored user data if API validation fails
   */
  async checkStoredAuth(): Promise<{ user: User; token: string } | null> {
    try {
      const token = await AsyncStorage.getItem(this.TOKEN_KEY);
      if (!token) {
        return null;
      }

      // Try to get stored user data first (for offline support)
      let storedUserData: any = null;
      try {
        const storedUserJson = await AsyncStorage.getItem(this.USER_DATA_KEY);
        if (storedUserJson) {
          storedUserData = JSON.parse(storedUserJson);
        }
      } catch (e) {
        console.warn('Error reading stored user data:', e);
      }

      // Try to validate token by fetching user profile from API
      try {
        const data = await apiService.get<User>(API_CONFIG.ENDPOINTS.USER.ME);

        if (data) {
          // Normalize user data from API - API returns new structure
          const apiUser: any = (data as any).user || data;

          // Map to new User structure
          const user: User = {
            _id: apiUser._id || apiUser.id,
            firstName: apiUser.firstName || '',
            lastName: apiUser.lastName || '',
            email: apiUser.email,
            username: apiUser.username || apiUser.email?.split('@')[0] || '',
            avatar: apiUser.avatar,
            coverImage: apiUser.coverImage,
            accountType: apiUser.accountType || 'basic',
            verified: apiUser.verified || false,
            followerCount: apiUser.followerCount || 0,
            followingCount: apiUser.followingCount || 0,
            socialLinks: apiUser.socialLinks,
            preferences: apiUser.preferences || {
              notifications: { email: true, push: true, sms: false },
              theme: 'auto',
              language: 'en',
              currency: 'USD',
            },
            subscription: apiUser.subscription,
            userStats: apiUser.userStats || {
              totalViews: 0,
              totalLikes: 0,
              totalShares: 0,
              totalOrders: 0,
              totalSpent: 0,
              totalRevenue: 0,
            },
            // Legacy fields for backward compatibility
            id: apiUser._id || apiUser.id,
            fullName: apiUser.fullName ||
              [apiUser.firstName, apiUser.lastName].filter(Boolean).join(' ') ||
              apiUser.email,
            phoneNumber: apiUser.phoneNumber,
            dateOfBirth: apiUser.dateOfBirth,
            address: apiUser.address,
            createdAt: apiUser.createdAt || new Date().toISOString(),
            updatedAt: apiUser.updatedAt || new Date().toISOString(),
          };

          // Update stored user data with fresh data from API
          await AsyncStorage.setItem(this.USER_DATA_KEY, JSON.stringify(user));

          return { user, token };
        }
      } catch (apiError) {
        // API call failed (network error, etc.), but we might have stored user data
        console.warn('API validation failed, using stored user data:', apiError);
      }

      // Fallback: Use stored user data if API validation failed
      if (storedUserData) {
        // Map stored data to new structure
        const user: User = {
          _id: storedUserData._id || storedUserData.id,
          firstName: storedUserData.firstName || '',
          lastName: storedUserData.lastName || '',
          email: storedUserData.email,
          username: storedUserData.username || storedUserData.email?.split('@')[0] || '',
          avatar: storedUserData.avatar,
          coverImage: storedUserData.coverImage,
          accountType: storedUserData.accountType || 'basic',
          verified: storedUserData.verified || false,
          followerCount: storedUserData.followerCount || 0,
          followingCount: storedUserData.followingCount || 0,
          socialLinks: storedUserData.socialLinks,
          preferences: storedUserData.preferences || {
            notifications: { email: true, push: true, sms: false },
            theme: 'auto',
            language: 'en',
            currency: 'USD',
          },
          subscription: storedUserData.subscription,
          userStats: storedUserData.userStats || {
            totalViews: 0,
            totalLikes: 0,
            totalShares: 0,
            totalOrders: 0,
            totalSpent: 0,
            totalRevenue: 0,
          },
          // Legacy fields
          id: storedUserData._id || storedUserData.id,
          fullName: storedUserData.fullName ||
            [storedUserData.firstName, storedUserData.lastName].filter(Boolean).join(' ') ||
            storedUserData.email,
          phoneNumber: storedUserData.phoneNumber,
          dateOfBirth: storedUserData.dateOfBirth,
          address: storedUserData.address,
          createdAt: storedUserData.createdAt || new Date().toISOString(),
          updatedAt: storedUserData.updatedAt || new Date().toISOString(),
        };

        // Return stored user data (offline mode)
        return { user, token };
      }

      // No token or user data found
      await this.clearToken();
      return null;
    } catch (error) {
      console.error('Error checking stored auth:', error);
      // Clear invalid token
      await this.clearToken();
      return null;
    }
  }

  /**
   * Clear authentication token and user data
   */
  async clearToken(): Promise<void> {
    try {
      await AsyncStorage.removeItem(this.TOKEN_KEY);
      await AsyncStorage.removeItem(this.USER_DATA_KEY);
    } catch (error) {
      // Ignore error
    }
  }
}

export const userService = new UserService();

