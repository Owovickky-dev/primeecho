/**
 * Chat Store
 * Global state management for chat messages using Zustand
 * Provides instant message loading with background sync
 */

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Message, Chat } from './ChatService';

export interface DisplayMessage {
  id: string;
  text: string;
  sender: 'me' | 'other';
  time: string;
  timestamp?: string;
  avatar?: string;
  mediaUrl?: string;
  type?: 'text' | 'image' | 'video' | 'call';
  status?: 'sending' | 'sent' | 'failed';
  /** For type === 'call': audio | video */
  callType?: 'audio' | 'video';
  /** For type === 'call': answered | missed | rejected | no-answer */
  callStatus?: 'answered' | 'missed' | 'rejected' | 'no-answer' | 'ended';
  /** Call duration in seconds (for answered calls) */
  callDuration?: number;
  /** incoming = they called me, outgoing = I called them */
  callDirection?: 'incoming' | 'outgoing';
}

interface ChatState {
  // Map of chatId -> messages
  messages: Record<string, DisplayMessage[]>;
  // Map of chatId -> isSyncing
  syncing: Record<string, boolean>;
  // Map of chatId -> lastSyncTime
  lastSyncTime: Record<string, number>;
  
  // Actions
  setMessages: (chatId: string, messages: DisplayMessage[]) => void;
  addMessage: (chatId: string, message: DisplayMessage) => void;
  updateMessage: (chatId: string, messageId: string, updates: Partial<DisplayMessage>) => void;
  removeMessage: (chatId: string, messageId: string) => void;
  setSyncing: (chatId: string, isSyncing: boolean) => void;
  getMessages: (chatId: string) => DisplayMessage[];
  clearChat: (chatId: string) => void;
  
  // Cache management
  loadCachedMessages: (chatId: string) => Promise<void>;
  saveCachedMessages: (chatId: string) => Promise<void>;
}

const CACHE_PREFIX = '@TradeWave:chatMessages:';

// Stable empty array constant to avoid creating new arrays
const EMPTY_MESSAGES_ARRAY: DisplayMessage[] = [];

export const useChatStore = create<ChatState>((set, get) => ({
  messages: {},
  syncing: {},
  lastSyncTime: {},

  setMessages: (chatId, messages) =>
    set((state) => {
      // Ensure we always store an array (never undefined)
      const messagesArray = messages || EMPTY_MESSAGES_ARRAY;
      return {
        messages: { ...state.messages, [chatId]: messagesArray },
        lastSyncTime: { ...state.lastSyncTime, [chatId]: Date.now() },
      };
    }),

  addMessage: (chatId, message) =>
    set((state) => {
      // Initialize with empty array if not exists
      const existingMessages = state.messages[chatId] ?? EMPTY_MESSAGES_ARRAY;
      // Check if message already exists (avoid duplicates)
      const exists = existingMessages.some((m) => m.id === message.id);
      if (exists) return state;
      
      // Create new array only when adding message
      return {
        messages: {
          ...state.messages,
          [chatId]: [...existingMessages, message],
        },
      };
    }),

  updateMessage: (chatId, messageId, updates) =>
    set((state) => {
      const existingMessages = state.messages[chatId] ?? EMPTY_MESSAGES_ARRAY;
      const updatedMessages = existingMessages.map((msg) =>
        msg.id === messageId ? { ...msg, ...updates } : msg
      );
      return {
        messages: {
          ...state.messages,
          [chatId]: updatedMessages,
        },
      };
    }),

  removeMessage: (chatId, messageId) =>
    set((state) => {
      const existingMessages = state.messages[chatId] ?? EMPTY_MESSAGES_ARRAY;
      const filteredMessages = existingMessages.filter((msg) => msg.id !== messageId);
      return {
        messages: {
          ...state.messages,
          [chatId]: filteredMessages,
        },
      };
    }),

  setSyncing: (chatId, isSyncing) =>
    set((state) => ({
      syncing: { ...state.syncing, [chatId]: isSyncing },
    })),

  getMessages: (chatId) => {
    const messages = get().messages[chatId];
    // Return the actual array if it exists, otherwise return empty array
    // Note: This still creates a new array, but it's only called from outside the component
    return messages || [];
  },

  clearChat: (chatId) =>
    set((state) => {
      const newMessages = { ...state.messages };
      delete newMessages[chatId];
      const newSyncing = { ...state.syncing };
      delete newSyncing[chatId];
      const newLastSyncTime = { ...state.lastSyncTime };
      delete newLastSyncTime[chatId];
      return {
        messages: newMessages,
        syncing: newSyncing,
        lastSyncTime: newLastSyncTime,
      };
    }),

  loadCachedMessages: async (chatId) => {
    try {
      const cacheKey = `${CACHE_PREFIX}${chatId}`;
      const cachedJson = await AsyncStorage.getItem(cacheKey);
      if (cachedJson) {
        const cachedData = JSON.parse(cachedJson) as {
          messages: DisplayMessage[];
          timestamp: number;
        };
        // Only use cache if less than 2 days old
        const age = Date.now() - cachedData.timestamp;
        const twoDays = 2 * 24 * 60 * 60 * 1000;
        if (age < twoDays) {
          get().setMessages(chatId, cachedData.messages);
          console.log('📦 Loaded cached messages for chat:', chatId);
        } else {
          // Initialize with empty array if cache expired
          get().setMessages(chatId, EMPTY_MESSAGES_ARRAY);
        }
      } else {
        // Initialize with empty array if no cache
        get().setMessages(chatId, EMPTY_MESSAGES_ARRAY);
      }
    } catch (error) {
      console.warn('Error loading cached messages:', error);
      // Initialize with empty array on error
      get().setMessages(chatId, EMPTY_MESSAGES_ARRAY);
    }
  },

  saveCachedMessages: async (chatId) => {
    try {
      const messages = get().getMessages(chatId);
      const cacheKey = `${CACHE_PREFIX}${chatId}`;
      const cacheData = {
        messages,
        timestamp: Date.now(),
      };
      await AsyncStorage.setItem(cacheKey, JSON.stringify(cacheData));
    } catch (error) {
      console.warn('Error saving cached messages:', error);
    }
  },
}));
