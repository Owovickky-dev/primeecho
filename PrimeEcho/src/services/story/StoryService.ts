/**
 * Story Service
 * GET story viewers, GET stories by user, GET stories from users I'm following
 */

import { API_CONFIG } from '../../config/api';
import { apiService } from '../api/ApiService';

export interface StoryViewer {
  _id?: string;
  id?: string;
  userId?: string;
  username?: string;
  avatar?: string;
  viewedAt?: string;
}

export interface StoryCreator {
  id?: string;
  name?: string;
  avatar?: string;
}

export interface Story {
  _id?: string;
  id?: string;
  creatorId?: string;
  creator?: StoryCreator;
  mediaUrl?: string;
  mediaType?: string;
  createdAt?: string;
  expiresAt?: string;
}

/** Group of stories from one user for list + viewer */
export interface StoryGroup {
  creatorId: string;
  creatorName: string;
  creatorAvatar?: string;
  stories: Story[];
}

class StoryService {
  /**
   * Get viewers for a story.
   * GET /stories/:storyId/viewers
   */
  async getStoryViewers(storyId: string): Promise<StoryViewer[]> {
    const res = await apiService.get<StoryViewer[] | { viewers: StoryViewer[] }>(
      API_CONFIG.ENDPOINTS.STORIES.VIEWERS(storyId),
      { requireAuth: true }
    );
    return Array.isArray(res) ? res : (res && (res as { viewers: StoryViewer[] }).viewers) || [];
  }

  /**
   * Get stories of a specific user.
   * GET /stories?userId=:userId
   */
  async getStoriesByUserId(userId: string): Promise<Story[]> {
    const path = `${API_CONFIG.ENDPOINTS.STORIES.LIST}?userId=${encodeURIComponent(userId)}`;
    const res = await apiService.get<Story[] | { stories: Story[] }>(path, { requireAuth: true });
    return Array.isArray(res) ? res : (res && (res as { stories: Story[] }).stories) || [];
  }

  /**
   * Get stories from users I'm following.
   * GET /stories/
   */
  async getStoriesFollowing(): Promise<Story[]> {
    const path = `${API_CONFIG.ENDPOINTS.STORIES.LIST}/`;
    const res = await apiService.get<Story[] | { stories: Story[] }>(path, { requireAuth: true });
    return Array.isArray(res) ? res : (res && (res as { stories: Story[] }).stories) || [];
  }

  /**
   * Create a new story.
   * POST /stories/create - form-data: caption, media, thumbnail (optional)
   */
  async createStory(params: {
    caption: string;
    media: { uri: string; name?: string; type?: string };
    thumbnail?: { uri: string; name?: string; type?: string };
  }): Promise<Story> {
    const formData = new FormData();
    formData.append('caption', params.caption);
    formData.append('media', {
      uri: params.media.uri,
      name: params.media.name ?? 'media.jpg',
      type: params.media.type ?? 'image/jpeg',
    } as any);
    if (params.thumbnail?.uri) {
      formData.append('thumbnail', {
        uri: params.thumbnail.uri,
        name: params.thumbnail.name ?? 'thumbnail.jpg',
        type: params.thumbnail.type ?? 'image/jpeg',
      } as any);
    }
    const res = await apiService.postFormData<Story | { story: Story }>(
      API_CONFIG.ENDPOINTS.STORIES.CREATE,
      formData,
      { requireAuth: true }
    );
    return (res && typeof res === 'object' && '_id' in res) ? (res as Story) : (res as { story: Story }).story;
  }
}

export const storyService = new StoryService();
