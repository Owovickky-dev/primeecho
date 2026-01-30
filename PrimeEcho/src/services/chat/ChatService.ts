/**
 * Chat Service
 * Handles chat operations via API
 */

import { apiService } from '../api/ApiService';

export interface ChatThread {
  id: string;
  name: string;
  avatar?: string;
  lastMessage?: string;
  /** Formatted display time (e.g. "5 mins") */
  time?: string;
  lastMessageTime?: string;
  unreadCount: number;
  isOnline?: boolean;
  verified?: boolean;
  createdAt?: string;
  updatedAt?: string;
  /** Snapchat-style: user has an unviewed story (gradient ring) */
  hasStory?: boolean;
  /** Snapchat-style: user's story was already viewed (gray ring) */
  storyViewed?: boolean;
  /** Optional last seen timestamp for "Last seen 5m ago" */
  lastSeen?: string;
}

export interface Message {
  id: string;
  threadId: string;
  senderId: string;
  senderName?: string;
  content: string;
  type?: 'text' | 'image' | 'video';
  mediaUrl?: string;
  readAt?: string;
  createdAt: string;
}

export interface Chat {
  id: string;
  thread: ChatThread;
  messages: Message[];
  participants: Array<{
    id: string;
    name: string;
    avatar?: string;
    isOnline?: boolean;
  }>;
  createdAt: string;
  updatedAt: string;
}

class ChatService {
  /**
   * Get all user chats
   */
  async getAllChats(): Promise<ChatThread[]> {
    try {
      const data = await apiService.get<any>('/chat/');
      return Array.isArray(data) ? data : data.chats || data.threads || [];
    } catch (e) {
      // If no response body, return empty array
      return [];
    }
  }

  /**
   * Get single chat by ID
   */
  async getChat(chatId: string, forceRefresh?: boolean): Promise<Chat> {
    // Note: forceRefresh parameter is accepted for API compatibility but may not be used by backend
    return apiService.get<Chat>(`/chat/${chatId}/get-chat`);
  }

  /**
   * Send a message to a chat
   */
  async sendMessage(
    chatId: string,
    payload: {
      message: string;
      type?: 'text' | 'image' | 'video';
      mediaUrl?: string;
    }
  ): Promise<Message> {
    const formData = new FormData();
    formData.append('message', payload.message);
    formData.append('type', payload.type || 'text');
    
    if (payload.mediaUrl) {
      formData.append('mediaUrl', payload.mediaUrl);
    }

    return apiService.postFormData<Message>(`/chat/${chatId}/send-message`, formData);
  }
}

export const chatService = new ChatService();
