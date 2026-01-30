/**
 * Content Service
 * Handles video content, products, and interactive features
 * FIXED: Android-safe FormData uploads
 */

import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_CONFIG } from '../../config/api';
import { apiService } from '../api/ApiService';

export interface Video {
  id: string;
  creatorId: string;
  title: string;
  description?: string;
  thumbnail: string;
  videoUrl: string;
  duration: number;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  shareCount: number;
  isLiked: boolean;
  isSaved: boolean;
  tags: string[];
  category: string;
  createdAt: string;
}

/* ---------------- HELPERS ---------------- */

function normalizeUri(uri: string): string {
  if (!uri) return uri;
  if (
    Platform.OS === 'android' &&
    !uri.startsWith('file://') &&
    !uri.startsWith('content://') &&
    !uri.startsWith('http')
  ) {
    return `file://${uri}`;
  }
  return uri;
}

function getMimeType(
  uri: string,
  kind: 'video' | 'image'
): string {
  const u = uri.toLowerCase();
  if (kind === 'video') {
    if (u.endsWith('.mov')) return 'video/quicktime';
    if (u.endsWith('.avi')) return 'video/x-msvideo';
    return 'video/mp4';
  } else {
    if (u.endsWith('.png')) return 'image/png';
    if (u.endsWith('.webp')) return 'image/webp';
    if (u.endsWith('.gif')) return 'image/gif';
    return 'image/jpeg';
  }
}

/* ---------------- SERVICE ---------------- */

class ContentService {
  private readonly TOKEN_KEY = '@TradeWave:authToken';

  /* ---------- CREATE CONTENT ---------- */

  async createContent(data: {
    title: string;
    description: string;
    premium: boolean;
    category: string;
    tags: string[];
    products: string[];
    contentUri: string;
    thumbnailUri?: string;
    type: 'video' | 'image';
  }): Promise<any> {
    if (!data.title || !data.contentUri || !data.type) {
      throw new Error('Missing required fields');
    }

    const formData = new FormData();

    // TEXT FIELDS
    formData.append('title', data.title);
    formData.append('description', data.description);
    formData.append('premium', String(data.premium));
    formData.append('category', data.category);
    formData.append('tags', JSON.stringify(data.tags || []));
    formData.append('products', JSON.stringify(data.products || []));
    formData.append('type', data.type);

    // THUMBNAIL (OPTIONAL)
    if (data.thumbnailUri) {
      const uri = normalizeUri(data.thumbnailUri);
      const name = uri.split('/').pop() || 'thumbnail.jpg';
      formData.append('thumbnail', {
        uri,
        name,
        type: getMimeType(uri, 'image'),
      } as any);
    }

    // MAIN CONTENT (VIDEO / IMAGE)
    const contentUri = normalizeUri(data.contentUri);
    const contentName =
      contentUri.split('/').pop() ||
      (data.type === 'video' ? 'content.mp4' : 'content.jpg');

    formData.append('content', {
      uri: contentUri,
      name: contentName,
      type: getMimeType(contentUri, data.type),
    } as any);

    // DEBUG (safe)
    if ((formData as any)._parts) {
      console.log('[createContent] FormData:', (formData as any)._parts);
    }

    // SEND (IMPORTANT: no headers here)
    return apiService.postFormData(
      API_CONFIG.ENDPOINTS.USER.CREATE_CONTENT,
      formData,
      { requireAuth: true }
    );
  }

  /* ---------- MY CONTENT ---------- */

  async getMyContents(): Promise<any[]> {
    const res = await apiService.get<any>(
      API_CONFIG.ENDPOINTS.USER.MY_POSTS,
      { requireAuth: true }
    );
    return Array.isArray(res) ? res : res?.contents ?? [];
  }

  /* ---------- UPDATE CONTENT ---------- */

  async updateContent(
    contentId: string,
    data: {
      title: string;
      description: string;
      premium: boolean;
      category: string;
      tags: string[];
      products: string[];
      type: 'video' | 'image';
      contentUri?: string;
      thumbnailUri?: string;
    }
  ): Promise<any> {
    const formData = new FormData();

    formData.append('title', data.title);
    formData.append('description', data.description);
    formData.append('premium', String(data.premium));
    formData.append('category', data.category);
    formData.append('tags', JSON.stringify(data.tags || []));
    formData.append('products', JSON.stringify(data.products || []));
    formData.append('type', data.type);

    if (data.thumbnailUri) {
      const uri = normalizeUri(data.thumbnailUri);
      formData.append('thumbnail', {
        uri,
        name: uri.split('/').pop() || 'thumbnail.jpg',
        type: getMimeType(uri, 'image'),
      } as any);
    }

    if (data.contentUri) {
      const uri = normalizeUri(data.contentUri);
      formData.append('content', {
        uri,
        name:
          uri.split('/').pop() ||
          (data.type === 'video' ? 'content.mp4' : 'content.jpg'),
        type: getMimeType(uri, data.type),
      } as any);
    }

    return apiService.patchFormData(
      API_CONFIG.ENDPOINTS.USER.UPDATE_CONTENT(contentId),
      formData,
      { requireAuth: true }
    );
  }

  /* ---------- UPDATE LIKES & COMMENTS (engagement) ---------- */

  async updateContentEngagement(
    contentId: string,
    data: { likeCount?: number; comments?: Array<{ _id?: string; user?: { _id?: string; name?: string; avatar?: string }; text?: string; createdAt?: string }> }
  ): Promise<any> {
    return apiService.patch(
      API_CONFIG.ENDPOINTS.USER.UPDATE_CONTENT(contentId),
      data,
      { requireAuth: true }
    );
  }

  /* ---------- TOKEN ---------- */

  private async getToken(): Promise<string> {
    return (await AsyncStorage.getItem(this.TOKEN_KEY)) ?? '';
  }
}

export const contentService = new ContentService();
