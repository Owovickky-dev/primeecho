/**
 * Creator Service
 * Handles creator profiles, content management, and analytics
 */

export interface Creator {
  id: string;
  userId: string;
  displayName: string;
  username: string;
  bio?: string;
  avatar?: string;
  coverImage?: string;
  verified: boolean;
  followerCount: number;
  followingCount: number;
  videoCount: number;
  totalSales: number;
  rating: number;
  categories: string[];
  socialLinks: SocialLinks;
  createdAt: string;
  updatedAt: string;
}

export interface SocialLinks {
  website?: string;
  instagram?: string;
  twitter?: string;
  youtube?: string;
  tiktok?: string;
}

export interface CreatorStats {
  totalViews: number;
  totalLikes: number;
  totalComments: number;
  totalShares: number;
  totalRevenue: number;
  averageWatchTime: number;
  conversionRate: number;
  topProducts: ProductPerformance[];
}

export interface ProductPerformance {
  productId: string;
  productName: string;
  views: number;
  clicks: number;
  sales: number;
  revenue: number;
}

export interface LiveStream {
  id: string;
  creatorId: string;
  title: string;
  description?: string;
  thumbnail?: string;
  status: 'scheduled' | 'live' | 'ended';
  scheduledAt?: string;
  startedAt?: string;
  endedAt?: string;
  viewerCount: number;
  products: LiveStreamProduct[];
}

export interface LiveStreamProduct {
  productId: string;
  name: string;
  price: number;
  image: string;
  featured: boolean;
  timestamp: number; // When product was shown in stream
}

class CreatorService {
  private baseUrl = 'https://api.tradewave.com/v1/creators';

  /**
   * Get creator profile
   */
  async getCreator(creatorId: string): Promise<Creator> {
    const response = await fetch(`${this.baseUrl}/${creatorId}`);
    return response.json();
  }

  /**
   * Get current creator profile (authenticated)
   */
  async getMyCreatorProfile(): Promise<Creator> {
    const token = await this.getToken();
    const response = await fetch(`${this.baseUrl}/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  }

  /**
   * Create or update creator profile
   */
  async updateCreatorProfile(data: Partial<Creator>): Promise<Creator> {
    const token = await this.getToken();
    const response = await fetch(`${this.baseUrl}/me`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    return response.json();
  }

  /**
   * Get creator statistics
   */
  async getCreatorStats(creatorId?: string, period?: 'day' | 'week' | 'month' | 'year'): Promise<CreatorStats> {
    const token = await this.getToken();
    const url = creatorId 
      ? `${this.baseUrl}/${creatorId}/stats?period=${period || 'month'}`
      : `${this.baseUrl}/me/stats?period=${period || 'month'}`;
    
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  }

  /**
   * Follow/Unfollow creator
   */
  async toggleFollow(creatorId: string): Promise<{ following: boolean; followerCount: number }> {
    const token = await this.getToken();
    const response = await fetch(`${this.baseUrl}/${creatorId}/follow`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  }

  /**
   * Get creator's live streams
   */
  async getLiveStreams(creatorId: string, status?: 'scheduled' | 'live' | 'ended'): Promise<LiveStream[]> {
    const params = status ? `?status=${status}` : '';
    const response = await fetch(`${this.baseUrl}/${creatorId}/streams${params}`);
    return response.json();
  }

  /**
   * Start a live stream
   */
  async startLiveStream(data: {
    title: string;
    description?: string;
    scheduledAt?: string;
    products?: string[];
  }): Promise<LiveStream> {
    const token = await this.getToken();
    const response = await fetch(`${this.baseUrl}/me/streams`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    return response.json();
  }

  /**
   * End a live stream
   */
  async endLiveStream(streamId: string): Promise<LiveStream> {
    const token = await this.getToken();
    const response = await fetch(`${this.baseUrl}/me/streams/${streamId}/end`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.json();
  }

  /**
   * Add product to live stream
   */
  async addProductToStream(streamId: string, productId: string, featured: boolean = false): Promise<void> {
    const token = await this.getToken();
    await fetch(`${this.baseUrl}/me/streams/${streamId}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ productId, featured }),
    });
  }

  /**
   * Get creator's followers
   */
  async getFollowers(creatorId: string, page: number = 1, limit: number = 20): Promise<{
    followers: User[];
    total: number;
    page: number;
    limit: number;
  }> {
    const response = await fetch(`${this.baseUrl}/${creatorId}/followers?page=${page}&limit=${limit}`);
    return response.json();
  }

  /**
   * Get creator's following
   */
  async getFollowing(creatorId: string, page: number = 1, limit: number = 20): Promise<{
    following: Creator[];
    total: number;
    page: number;
    limit: number;
  }> {
    const response = await fetch(`${this.baseUrl}/${creatorId}/following?page=${page}&limit=${limit}`);
    return response.json();
  }

  /**
   * Search creators
   */
  async searchCreators(query: string, page: number = 1, limit: number = 20): Promise<{
    creators: Creator[];
    total: number;
    page: number;
    limit: number;
  }> {
    const response = await fetch(
      `${this.baseUrl}/search?q=${encodeURIComponent(query)}&page=${page}&limit=${limit}`
    );
    return response.json();
  }

  /**
   * Get authentication token
   */
  private async getToken(): Promise<string> {
    // Implementation to get token from secure storage
    return '';
  }
}

// Import User type (would be from user service in real implementation)
interface User {
  id: string;
  fullName: string;
  avatar?: string;
}

export const creatorService = new CreatorService();

