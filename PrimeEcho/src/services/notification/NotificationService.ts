/**
 * Notification Service
 * Handles in-app and push notifications
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_CONFIG } from '../../config/api';

export interface Notification {
  id: string;
  type: 'like' | 'comment' | 'follow' | 'order' | 'live' | 'premium_content' | 'purchase' | 'payment';
  title: string;
  message: string;
  image?: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

class NotificationService {
  private baseUrl = API_CONFIG.BASE_URL;
  private readonly TOKEN_KEY = '@TradeWave:authToken';
  private readonly NOTIFICATIONS_KEY = '@TradeWave:notifications';

  /**
   * Get authentication token
   */
  private async getToken(): Promise<string> {
    try {
      const token = await AsyncStorage.getItem(this.TOKEN_KEY);
      return token || '';
    } catch {
      return '';
    }
  }

  /**
   * Get notifications from API
   */
  async getNotifications(page: number = 1, limit: number = 20, unreadOnly: boolean = false): Promise<{
    notifications: Notification[];
    total: number;
    unreadCount: number;
    page: number;
    limit: number;
  }> {
    try {
      const token = await this.getToken();
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      });
      if (unreadOnly) params.append('unreadOnly', 'true');

      const response = await fetch(`${this.baseUrl}/notifications?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch notifications');
      }

      const data = await response.json();
      
      // Cache notifications locally
      await AsyncStorage.setItem(this.NOTIFICATIONS_KEY, JSON.stringify(data.notifications));

      return data;
    } catch (error) {
      // Fallback to cached notifications
      try {
        const cached = await AsyncStorage.getItem(this.NOTIFICATIONS_KEY);
        if (cached) {
          const notifications = JSON.parse(cached);
          return {
            notifications,
            total: notifications.length,
            unreadCount: notifications.filter((n: Notification) => !n.read).length,
            page: 1,
            limit: notifications.length,
          };
        }
      } catch (e) {
        // Ignore cache errors
      }
      throw error;
    }
  }

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: string): Promise<void> {
    try {
      const token = await this.getToken();
      await fetch(`${this.baseUrl}/notifications/${notificationId}/read`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });

      // Update cached notifications
      const cached = await AsyncStorage.getItem(this.NOTIFICATIONS_KEY);
      if (cached) {
        const notifications: Notification[] = JSON.parse(cached);
        const updated = notifications.map((n) =>
          n.id === notificationId ? { ...n, read: true } : n
        );
        await AsyncStorage.setItem(this.NOTIFICATIONS_KEY, JSON.stringify(updated));
      }
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  }

  /**
   * Mark all notifications as read
   */
  async markAllAsRead(): Promise<void> {
    try {
      const token = await this.getToken();
      await fetch(`${this.baseUrl}/notifications/read-all`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });

      // Update cached notifications
      const cached = await AsyncStorage.getItem(this.NOTIFICATIONS_KEY);
      if (cached) {
        const notifications: Notification[] = JSON.parse(cached);
        const updated = notifications.map((n) => ({ ...n, read: true }));
        await AsyncStorage.setItem(this.NOTIFICATIONS_KEY, JSON.stringify(updated));
      }
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error);
    }
  }

  /**
   * Register device for push notifications
   */
  async registerDevice(deviceToken: string): Promise<void> {
    try {
      const token = await this.getToken();
      await fetch(`${this.baseUrl}/notifications/register-device`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ deviceToken, platform: 'mobile' }),
      });
    } catch (error) {
      console.error('Failed to register device for push notifications:', error);
    }
  }

  /**
   * Create local notification (for immediate display)
   */
  createLocalNotification(notification: Omit<Notification, 'id' | 'createdAt' | 'read'>): Notification {
    return {
      ...notification,
      id: `local-${Date.now()}`,
      read: false,
      createdAt: new Date().toISOString(),
    };
  }
}

export const notificationService = new NotificationService();


