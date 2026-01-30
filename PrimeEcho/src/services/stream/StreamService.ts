/**
 * Stream Service
 * Handles livestream operations via API
 */

import { apiService } from '../api/ApiService';

export interface LiveStream {
  _id?: string;
  id?: string;
  streamId?: string;
  title: string;
  host?: string; // User ID reference
  /** Populated host/creator from API: user who is streaming */
  hostName?: string;
  hostUsername?: string;
  hostAvatar?: string;
  hostProfile?: {
    _id?: string;
    id?: string;
    firstName?: string;
    lastName?: string;
    username?: string;
    avatar?: string;
    [key: string]: any;
  };
  status: 'scheduled' | 'live' | 'ended';
  scheduledAt?: string | Date;
  streamUrl?: string; // URL for streaming
  viewers?: Array<{
    userId?: string;
    username?: string;
    joinedAt?: string;
  }>;
  products?: Array<{
    productId?: string;
    name?: string;
    price?: number;
    currentBid?: number;
    image?: string;
    [key: string]: any; // For additional auction info
  }>;
  comments?: Array<{
    userId?: string;
    username?: string;
    message?: string;
    createdAt?: string;
    [key: string]: any;
  }>;
  // Legacy fields for backward compatibility
  creatorId?: string;
  creatorName?: string;
  creatorUsername?: string;
  creatorAvatar?: string;
  description?: string;
  thumbnail?: string;
  startedAt?: string;
  endedAt?: string;
  viewerCount?: number;
  tags?: string[];
  isRecordingEnabled?: boolean;
}

export interface ScheduledStreamData {
  title: string;
  scheduledAt: string; // ISO date string
  isRecordingEnabled?: boolean;
  tags?: string[];
  thumbnail?: string;
  streamId?: string;
}

class StreamService {
  /**
   * Get all my live streams
   */
  async getMyStreams(): Promise<LiveStream[]> {
    try {
      const data = await apiService.get<any>('/stream');
      return Array.isArray(data) ? data : data.streams || [];
    } catch (e) {
      // If no response body, return empty array
      return [];
    }
  }

  /**
   * Get live streams for Explore (discover) - currently uses same endpoint;
   * backend may return all public streams or filter by status=live
   */
  async getLiveStreams(): Promise<LiveStream[]> {
    try {
      const data = await apiService.get<any>('/stream');
      const list = Array.isArray(data) ? data : data.streams || [];
      return list.filter((s: LiveStream) => s.status === 'live');
    } catch (e) {
      return [];
    }
  }

  /**
   * Get stream by ID
   */
  async getStreamById(streamId: string): Promise<LiveStream> {
    return apiService.get<LiveStream>(`/stream/${streamId}`);
  }

  /**
   * Create live stream
   */
  async createLiveStream(data: {
    title: string;
    description?: string;
    tags?: string[];
    products?: string[];
    thumbnail?: string;
  }): Promise<LiveStream> {
    return apiService.post<LiveStream>('/stream', {
      title: data.title,
      description: data.description,
      tags: data.tags,
      products: data.products,
      thumbnail: data.thumbnail,
    });
  }

  /**
   * Schedule live stream (FormData)
   */
  async scheduleLiveStream(data: ScheduledStreamData): Promise<LiveStream> {
    const formData = new FormData();

    // Required fields
    formData.append('title', data.title);
    formData.append('scheduledAt', data.scheduledAt);

    // Optional fields
    if (data.isRecordingEnabled !== undefined) {
      formData.append('isRecordingEnabled', String(data.isRecordingEnabled));
    }

    if (data.tags && data.tags.length > 0) {
      formData.append('tags', JSON.stringify(data.tags));
    }

    if (data.thumbnail) {
      formData.append('thumbnail', {
        uri: data.thumbnail,
        type: 'image/jpeg',
        name: 'thumbnail.jpg',
      } as any);
    }

    if (data.streamId) {
      formData.append('streamId', data.streamId);
    }

    // POST /v1/stream/schedule - FormData: title, scheduledAt, isRecordingEnabled, tags (JSON), thumbnail, streamId
    const res = await apiService.postFormData<LiveStream | void>('/stream/schedule', formData);
    return (res ?? {}) as LiveStream;
  }

  /**
   * End live stream - POST /v1/stream/:streamId/end (no response body)
   */
  async endLiveStream(streamId: string): Promise<void> {
    await apiService.post<void>(`/stream/${streamId}/end`);
  }

  /**
   * Add comment to livestream
   */
  async addComment(streamId: string, message: string): Promise<void> {
    await apiService.post(`/stream/${streamId}/livestream-chat`, {
      message,
    });
  }

  /**
   * Bid on product in live stream
   */
  async bidProduct(streamId: string, productId: string, amount: number): Promise<void> {
    await apiService.post(`/stream/${streamId}/${productId}/bid`, {
      amount,
    });
  }

  /**
   * Mark product as sold in live stream
   */
  async markProductAsSold(streamId: string, productId: string, amount: number): Promise<void> {
    await apiService.post(`/stream/${streamId}/${productId}/sold`, {
      amount,
    });
  }

  /**
   * Add product to livestream (FormData)
   */
  async addProductToLivestream(
    streamId: string,
    data: {
      existingProductId?: string;
      name?: string;
      description?: string;
      price?: number;
      category?: string;
      images?: string[]; // Array of image URIs
    }
  ): Promise<void> {
    const formData = new FormData();

    // Optional existing product ID
    if (data.existingProductId) {
      formData.append('existingProductId', data.existingProductId);
    }

    // Optional new product fields
    if (data.name) {
      formData.append('name', data.name);
    }

    if (data.description) {
      formData.append('description', data.description);
    }

    if (data.price !== undefined) {
      formData.append('price', String(data.price));
    }

    if (data.category) {
      formData.append('category', data.category);
    }

    // Add images if provided
    if (data.images && data.images.length > 0) {
      data.images.forEach((imageUri, index) => {
        formData.append('images', {
          uri: imageUri,
          type: 'image/jpeg',
          name: `image-${index}.jpg`,
        } as any);
      });
    }

    await apiService.postFormData(`/stream/${streamId}/products`, formData);
  }
}

export const streamService = new StreamService();
