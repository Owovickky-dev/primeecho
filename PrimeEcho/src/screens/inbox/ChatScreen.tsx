/**
 * Chat Screen - Individual chat conversation
 * Separate screen for chat conversations (hides bottom tab)
 */

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  useColorScheme,
  ActivityIndicator,
  Image,
  Alert,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import { LinearGradient } from 'react-native-linear-gradient';
import { io, Socket } from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CameraRoll } from '@react-native-camera-roll/camera-roll';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { API_CONFIG } from '../../config/api';
import * as Haptics from 'react-native-haptic-feedback';
import { chatService, callService, type Message, type ChatThread, type CallHistoryItem } from '../../services';
import { useUserStore } from '../../services';
import { useChatStore, type DisplayMessage as StoreDisplayMessage } from '../../services/chat/ChatStore';

type ChatScreenRouteProp = RouteProp<RootStackParamList, 'Chat'>;
type ChatScreenNavProp = StackNavigationProp<RootStackParamList, 'Chat'>;

// Use DisplayMessage from ChatStore (aliased as StoreDisplayMessage)
type DisplayMessage = StoreDisplayMessage;

// Component for message image with loading, error states, and download functionality
const MessageImage: React.FC<{ uri: string; style: any }> = ({ uri, style }) => {
  const [imageError, setImageError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);
  const [imageKey, setImageKey] = useState(0);

  const handleRetry = () => {
    console.log('🔄 Retrying image load for:', uri);
    setImageError(false);
    setImageLoading(true);
    setImageKey(prev => prev + 1);
  };

  const handleDownload = async () => {
    if (isDownloading) {
      console.log('⏳ Download already in progress');
      return;
    }

    console.log('📥 Starting download for image:', uri);
    setIsDownloading(true);

    try {
      // Request permissions first
      let hasPermission = false;
      
      if (Platform.OS === 'android') {
        // Android 13+ uses READ_MEDIA_IMAGES, older versions use WRITE_EXTERNAL_STORAGE
        const androidVersion = Platform.Version;
        let permission;
        
        if (typeof androidVersion === 'number' && androidVersion >= 33) {
          permission = PERMISSIONS.ANDROID.READ_MEDIA_IMAGES;
          console.log('📱 Android 13+ detected, using READ_MEDIA_IMAGES');
        } else {
          permission = PERMISSIONS.ANDROID.WRITE_EXTERNAL_STORAGE;
          console.log('📱 Android <13 detected, using WRITE_EXTERNAL_STORAGE');
        }

        const permissionStatus = await check(permission);
        console.log('📋 Permission status:', permissionStatus);

        if (permissionStatus === RESULTS.GRANTED) {
          hasPermission = true;
        } else if (permissionStatus === RESULTS.DENIED) {
          const requestResult = await request(permission);
          console.log('📋 Permission request result:', requestResult);
          hasPermission = requestResult === RESULTS.GRANTED;
        } else {
          console.log('❌ Permission permanently denied or unavailable');
          Alert.alert(
            'Permission Required',
            'Please grant storage permission in settings to download images.',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Open Settings', onPress: () => Linking.openSettings() }
            ]
          );
          return;
        }
      } else {
        // iOS
        const permissionStatus = await check(PERMISSIONS.IOS.PHOTO_LIBRARY_ADD_ONLY);
        console.log('📋 iOS permission status:', permissionStatus);

        if (permissionStatus === RESULTS.GRANTED || permissionStatus === RESULTS.LIMITED) {
          hasPermission = true;
        } else {
          const requestResult = await request(PERMISSIONS.IOS.PHOTO_LIBRARY_ADD_ONLY);
          console.log('📋 iOS permission request result:', requestResult);
          hasPermission = requestResult === RESULTS.GRANTED || requestResult === RESULTS.LIMITED;
        }
      }

      if (!hasPermission) {
        throw new Error('Storage permission not granted');
      }

      console.log('✅ Permission granted, saving image...');
      const imageUri = uri;
      console.log('📥 Image URI:', imageUri);

      // Save to camera roll
      const result = await CameraRoll.save(imageUri, { type: 'photo' });
      console.log('✅ Image saved to camera roll:', result);

      console.log('✅ Image downloaded successfully');
      Haptics.trigger('notificationSuccess');
      Alert.alert('Success', 'Image saved to your gallery');
    } catch (error: any) {
      console.error('❌ Download error:', error);
      console.error('❌ Error details:', {
        message: error?.message,
        code: error?.code,
        name: error?.name,
        stack: error?.stack,
        uri: uri,
        platform: Platform.OS,
      });

      Haptics.trigger('notificationError');
      Alert.alert(
        'Download Failed',
        error?.message || 'Could not download image. Please check permissions and try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <View style={{ position: 'relative', width: '100%', ...style }}>
      <Image
        key={imageKey}
        source={{ uri: `${uri}${imageKey > 0 ? `?t=${Date.now()}` : ''}` }}
        style={[
          {
            width: '100%',
            height: 300,
            minHeight: 250,
            maxHeight: 500,
          },
          style
        ]}
        resizeMode="cover"
        onError={(error) => {
          console.error('❌ Image load error:', error.nativeEvent?.error || error);
          console.error('❌ Failed URI:', uri);
          setImageError(true);
          setImageLoading(false);
        }}
        onLoadStart={() => {
          console.log('🔄 Image loading started:', uri);
          setImageLoading(true);
          setImageError(false);
        }}
        onLoadEnd={() => {
          console.log('✅ Image loaded successfully:', uri);
          setImageLoading(false);
          setImageError(false);
        }}
        onLoad={(event) => {
          const { width, height } = event.nativeEvent.source;
          console.log('📐 Image dimensions:', { width, height, uri });
        }}
      />
      
      {/* Show download/loading overlay */}
      {(imageLoading || imageError) && (
        <View style={{ 
          position: 'absolute', 
          top: 0, 
          left: 0, 
          right: 0, 
          bottom: 0, 
          alignItems: 'center', 
          justifyContent: 'center', 
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          borderRadius: borderRadius.base,
        }}>
          <TouchableOpacity
            onPress={imageError ? handleDownload : undefined}
            activeOpacity={0.7}
            disabled={imageLoading}
            style={{
              width: 56,
              height: 56,
              borderRadius: borderRadius.full,
              backgroundColor: 'rgba(255, 255, 255, 0.95)',
              alignItems: 'center',
              justifyContent: 'center',
              ...shadows.lg,
            }}
          >
            {imageLoading ? (
              <ActivityIndicator size="small" color={colors.primary[500]} />
            ) : (
              <Icon name="download-outline" size={28} color={colors.primary[500]} />
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* Download button overlay when image is loaded (optional - can be removed) */}
      {!imageLoading && !imageError && (
        <TouchableOpacity
          onPress={handleDownload}
          activeOpacity={0.8}
          disabled={isDownloading}
          style={{
            position: 'absolute',
            bottom: spacing[2],
            right: spacing[2],
            width: 40,
            height: 40,
            borderRadius: borderRadius.full,
            backgroundColor: 'rgba(0, 0, 0, 0.6)',
            alignItems: 'center',
            justifyContent: 'center',
            ...shadows.md,
          }}
        >
          {isDownloading ? (
            <ActivityIndicator size="small" color={colors.neutral.white} />
          ) : (
            <Icon name="download-outline" size={20} color={colors.neutral.white} />
          )}
        </TouchableOpacity>
      )}
    </View>
  );
};

export const ChatScreen: React.FC = () => {
  const navigation = useNavigation<ChatScreenNavProp>();
  const route = useRoute<ChatScreenRouteProp>();
  const colorScheme = useColorScheme();
  const isLightMode = colorScheme === 'light';
  const { thread } = route.params;
  const { user } = useUserStore();
  
  // Chat store for instant message loading
  // Stable empty array ref to avoid creating new arrays
  const emptyArrayRef = useRef<StoreDisplayMessage[]>([]);
  
  // Create stable selector function - returns the same reference when data hasn't changed
  const messagesSelector = useCallback(
    (state: any) => {
      const chatMessages = state.messages[thread.id];
      // Return the array from store, or stable empty array ref if not initialized
      // Using ref ensures we return the same empty array reference
      return chatMessages ?? emptyArrayRef.current;
    },
    [thread.id]
  );
  
  // Get messages from store - selector ensures stable reference
  const messages = useChatStore(messagesSelector);
  
  // Memoize syncing selector
  const syncingSelector = useCallback(
    (state: any) => Boolean(state.syncing[thread.id]),
    [thread.id]
  );
  
  const isSyncing = useChatStore(syncingSelector);
  
  // Get store actions (these are stable references - no memoization needed)
  const setMessages = useChatStore((state) => state.setMessages);
  const addMessage = useChatStore((state) => state.addMessage);
  const updateMessage = useChatStore((state) => state.updateMessage);
  const removeMessage = useChatStore((state) => state.removeMessage);
  const setSyncing = useChatStore((state) => state.setSyncing);
  const loadCachedMessages = useChatStore((state) => state.loadCachedMessages);
  const saveCachedMessages = useChatStore((state) => state.saveCachedMessages);
  
  const [message, setMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [chatData, setChatData] = useState<any>(null);
  const [isFollowing, setIsFollowing] = useState(false); // Track follow status
  const [likedMessages, setLikedMessages] = useState<Set<string>>(new Set()); // Track liked messages
  const scrollViewRef = useRef<ScrollView>(null);
  const socketRef = useRef<Socket | null>(null);
  const TOKEN_KEY = '@TradeWave:authToken';

  // Format API message to display format
  const formatMessage = (apiMessage: any, currentUserId: string): StoreDisplayMessage => {
    // Extract sender ID from nested sender object
    const senderId = apiMessage.sender?._id || apiMessage.senderId || '';
    const isMe = senderId === currentUserId;
    
    // Extract message content
    const messageContent = apiMessage.message || apiMessage.content || '';
    
    // Format timestamp
    const date = new Date(apiMessage.createdAt);
    const timeStr = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    
    // Extract sender name for avatar
    const senderName = apiMessage.sender 
      ? `${apiMessage.sender.firstName || ''} ${apiMessage.sender.lastName || ''}`.trim()
      : '';
    
    return {
      id: apiMessage._id || apiMessage.id || '',
      text: messageContent,
      sender: isMe ? 'me' : 'other',
      time: timeStr,
      timestamp: apiMessage.createdAt,
      avatar: !isMe && apiMessage.sender?.avatar ? apiMessage.sender.avatar : undefined,
      mediaUrl: apiMessage.mediaUrl,
      type: apiMessage.type || 'text',
      status: 'sent',
    };
  };

  const userId = user?.id ?? (user as any)?._id ?? '';

  // Build display message for a call history item (WhatsApp/Facebook style)
  const formatCallAsMessage = (call: CallHistoryItem, myId: string): StoreDisplayMessage => {
    const isOutgoing = (call.callerId === myId) || (call.callerId && call.calleeId && call.callerId === myId);
    const direction: 'incoming' | 'outgoing' = isOutgoing ? 'outgoing' : 'incoming';
    const isMissed = call.status === 'missed' || call.status === 'rejected' || call.status === 'no-answer';
    const label = call.type === 'video' ? 'Video call' : 'Voice call';
    let text: string;
    if (isMissed) {
      if (direction === 'incoming') {
        text = call.type === 'video' ? 'Missed video call' : 'Missed voice call';
      } else {
        text = call.type === 'video' ? 'Video call missed' : 'Voice call missed';
      }
    } else {
      const dur = call.duration != null ? Math.floor(call.duration / 60) + ':' + String(Math.floor(call.duration % 60)).padStart(2, '0') : '';
      text = dur ? `${label} - ${dur}` : label;
    }
    const date = new Date(call.createdAt);
    const timeStr = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    return {
      id: 'call-' + (call._id || call.id || call.callId || Date.now()),
      text,
      sender: isOutgoing ? 'me' : 'other',
      time: timeStr,
      timestamp: call.createdAt,
      type: 'call',
      callType: call.type,
      callStatus: call.status,
      callDuration: call.duration,
      callDirection: direction,
      status: 'sent',
    };
  };

  // Fetch chat data from API silently in background (no loading spinner)
  const fetchChat = async (forceRefresh: boolean = false) => {
    try {
      setSyncing(thread.id, true);
      
      const chat = await chatService.getChat(thread.id, forceRefresh);
      setChatData(chat);
      
      const messagesArray = chat.messages || (Array.isArray(chat) ? chat : []);
      const formattedMessages: StoreDisplayMessage[] =
        messagesArray.length > 0 && userId
          ? messagesArray.map((msg: any) => formatMessage(msg, userId))
          : [];

      const otherParticipant = chat.participants?.find((p: any) => (p._id || p.id) !== userId);
      const otherUserId = otherParticipant ? (otherParticipant._id || otherParticipant.id) : undefined;
      let combined = [...formattedMessages];
      if (userId && otherUserId) {
        try {
          const history = await callService.getCallHistory();
          const withThisUser = history.filter(
            (c) =>
              (c.callerId === userId && (c.calleeId === otherUserId || c.otherUserId === otherUserId)) ||
              (c.callerId === otherUserId && (c.calleeId === userId || !c.calleeId))
          );
          const callMessages = withThisUser.map((c) => formatCallAsMessage(c, userId));
          combined = [...formattedMessages, ...callMessages].sort((a, b) => {
            const tA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
            const tB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
            return tA - tB;
          });
        } catch (_e) {
          // keep combined as formattedMessages only
        }
      }

      setMessages(thread.id, combined);
      await saveCachedMessages(thread.id);
      setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);
    } catch (error: any) {
      console.error('Error fetching chat:', error);
    } finally {
      setSyncing(thread.id, false);
    }
  };

  // Initialize Socket.IO connection
  const initializeSocket = async () => {
    try {
      const token = await AsyncStorage.getItem(TOKEN_KEY);
      if (!token) {
        console.error('No auth token found for socket connection');
        return;
      }

      // Extract base URL without /v1
      const baseUrl = API_CONFIG.BASE_URL.replace('/v1', '');
      
      // Create socket connection with authentication
      const socket = io(baseUrl, {
        transports: ['websocket'],
        auth: {
          token: token,
        },
      });

      socketRef.current = socket;

      // Connection event handlers
      socket.on('connect', () => {
        console.log('✅ Socket connected');
        // Join the chat room
        socket.emit('join-room', thread.id);
      });

      socket.on('disconnect', () => {
        console.log('❌ Socket disconnected');
      });

      socket.on('connect_error', (error) => {
        console.error('Socket connection error:', error);
      });

      // Listen for incoming chat messages
      socket.on('chat', (data: { id: string; userId: string; message: string; createdAt: string }) => {
        console.log('📨 Received message via socket:', data);
        
        // Get store state directly
        const store = useChatStore.getState();
        
        // Check if message already exists - use direct property access
        const existingMessages = store.messages[thread.id] || [];
        const exists = existingMessages.some(msg => msg.id === data.id);
        if (exists) return;
        
        // Check if this is our own message (to replace temp message)
        const isOwnMessage = data.userId === user?.id;
        const tempMessage = existingMessages.find(msg => msg.id.startsWith('temp-') && msg.text === data.message);
        
        if (isOwnMessage && tempMessage) {
          // Replace temp message with real message
          const realMessage: StoreDisplayMessage = {
            id: data.id,
            text: data.message,
            sender: 'me',
            time: new Date(data.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }),
            timestamp: data.createdAt,
            type: 'text',
            status: 'sent',
          };
          store.removeMessage(thread.id, tempMessage.id);
          store.addMessage(thread.id, realMessage);
          store.saveCachedMessages(thread.id);
        } else if (!isOwnMessage) {
          // Add incoming message from other user
          const incomingMessage: StoreDisplayMessage = {
            id: data.id,
            text: data.message,
            sender: 'other',
            time: new Date(data.createdAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }),
            timestamp: data.createdAt,
            type: 'text',
            status: 'sent',
          };
          store.addMessage(thread.id, incomingMessage);
          store.saveCachedMessages(thread.id);
        }

        // Scroll to bottom
        setTimeout(() => {
          scrollViewRef.current?.scrollToEnd({ animated: true });
        }, 100);
      });

      // Handle socket errors
      socket.on('error', (error: { message: string; detail?: string }) => {
        console.error('Socket error:', error);
        Alert.alert('Error', error.message || 'An error occurred');
      });

    } catch (error) {
      console.error('Failed to initialize socket:', error);
    }
  };

  // Cleanup socket on unmount
  const cleanupSocket = () => {
    if (socketRef.current) {
      // Leave the room
      socketRef.current.emit('leave-room', thread.id);
      // Disconnect socket
      socketRef.current.disconnect();
      socketRef.current = null;
    }
  };

  // Load cached messages immediately on mount (before API call)
  useEffect(() => {
    // Load cached messages instantly - this will initialize empty array if no cache
    loadCachedMessages(thread.id).then(() => {
      // Scroll to bottom after cached messages load
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: false });
      }, 50);
    });
  }, [thread.id, loadCachedMessages]);

  // Fetch chat silently in background when screen is focused
  useFocusEffect(
    React.useCallback(() => {
      // Fetch messages silently in background (no loading spinner)
      fetchChat(false);
      // Initialize socket connection
      initializeSocket();
      
      // Cleanup on unmount
      return () => {
        cleanupSocket();
      };
    }, [thread.id, user?.id])
  );

  // Hide tab bar when this screen is focused
  useFocusEffect(
    React.useCallback(() => {
      const parent = navigation.getParent();
      if (parent) {
        parent.setOptions({
          tabBarStyle: { display: 'none' },
        });
      }
      return () => {
        if (parent) {
          parent.setOptions({
            tabBarStyle: undefined, // Restore default tab bar
          });
        }
      };
    }, [navigation])
  );

  const handleSendMessage = async () => {
    if (message.trim() && !isSending) {
      const messageText = message.trim();
      Haptics.trigger('impactMedium');
      
      // Optimistically add message to UI immediately with "sending" status
      const tempMessage: StoreDisplayMessage = {
        id: `temp-${Date.now()}`,
        text: messageText,
        sender: 'me',
        time: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }),
        timestamp: new Date().toISOString(),
        type: 'text',
        status: 'sending',
      };
      
      addMessage(thread.id, tempMessage);
      setMessage('');
      
      // Scroll to bottom
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);

      try {
        setIsSending(true);
        
        console.log('📤 Sending message via API:', {
          chatId: thread.id,
          message: messageText,
          endpoint: `${thread.id}/send-message`
        });
        
        const response = await chatService.sendMessage(thread.id, {
          message: messageText,
          type: 'text',
        });
        
        console.log('✅ Message sent successfully via API:', response);
        
        // Replace temp message with real message from API
        if (response && user?.id) {
          const userId = user.id;
          const realMessage = formatMessage(response, userId);
          console.log('📝 Formatted message from API:', realMessage);
          
          // Remove temp message and add real one
          removeMessage(thread.id, tempMessage.id);
          addMessage(thread.id, realMessage);
          
          // Save to cache
          await saveCachedMessages(thread.id);
          
          // Also emit via socket if connected (for real-time updates to other users)
          if (socketRef.current && socketRef.current.connected) {
            console.log('📡 Broadcasting message via socket for real-time updates');
            socketRef.current.emit('chat', {
              roomId: thread.id,
              message: messageText,
            });
          }
        } else {
          // Update status to sent even if response format is unexpected
          updateMessage(thread.id, tempMessage.id, { status: 'sent' });
          console.warn('⚠️ No response from API or user ID missing', {
            hasResponse: !!response,
            hasUserId: !!user?.id,
          });
        }
        
      } catch (error: any) {
        console.error('❌ Error sending message via API:', error);
        
        // Update message status to failed instead of removing
        updateMessage(thread.id, tempMessage.id, { status: 'failed' });
        
        // Show error alert with more details
        const errorMessage = error?.response?.data?.message || error?.message || 'Failed to send message. Please try again.';
        Alert.alert(
          'Failed to send message',
          errorMessage,
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Retry', 
              onPress: () => {
                removeMessage(thread.id, tempMessage.id);
                setMessage(messageText);
                handleSendMessage();
              }
            }
          ]
        );
      } finally {
        setIsSending(false);
      }
    }
  };

  const handleAudioCall = () => {
    Haptics.trigger('impactMedium');
    navigation.navigate('AudioCall', {
      user: {
        id: thread.id,
        name: thread.name,
        avatar: thread.avatar,
        verified: thread.verified || false,
      },
    });
  };

  const handleVideoCall = () => {
    Haptics.trigger('impactMedium');
    navigation.navigate('VideoCall', {
      user: {
        id: thread.id,
        name: thread.name,
        avatar: thread.avatar,
        verified: thread.verified || false,
      },
    });
  };

  const handleFollow = () => {
    Haptics.trigger('impactLight');
    setIsFollowing(true);
    // TODO: Call API to follow user
  };

  const handleLikeMessage = (messageId: string) => {
    Haptics.trigger('impactLight');
    setLikedMessages(prev => {
      const newSet = new Set(prev);
      if (newSet.has(messageId)) {
        newSet.delete(messageId);
      } else {
        newSet.add(messageId);
      }
      return newSet;
    });
    // TODO: Call API to like/unlike message
  };

  // Group messages by date
  const groupMessagesByDate = () => {
    const grouped: { [key: string]: StoreDisplayMessage[] } = {};
    messages.forEach((msg: StoreDisplayMessage) => {
      let dateKey = 'Today';
      if (msg.timestamp) {
        try {
          const msgDate = new Date(msg.timestamp);
          const today = new Date();
          const yesterday = new Date(today);
          yesterday.setDate(yesterday.getDate() - 1);
          
          if (msgDate.toDateString() === today.toDateString()) {
            dateKey = 'Today';
          } else if (msgDate.toDateString() === yesterday.toDateString()) {
            dateKey = 'Yesterday';
          } else {
            dateKey = msgDate.toLocaleDateString('en-US', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            });
          }
        } catch (e) {
          dateKey = 'Today';
        }
      }
      if (!grouped[dateKey]) {
        grouped[dateKey] = [];
      }
      grouped[dateKey].push(msg);
    });
    return grouped;
  };

  // Group messages by date for rendering
  const groupedMessages = groupMessagesByDate();
  const dates = Object.keys(groupedMessages);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <View style={[styles.container, isLightMode ? styles.containerLight : styles.containerDark]}>
        <SafeAreaView style={styles.safeArea} edges={['top']}>
          {/* Modern Header */}
          <View style={[styles.modernHeader, isLightMode && styles.modernHeaderLight]}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
              activeOpacity={0.7}
            >
              <Icon
                name="arrow-back"
                size={24}
                color={colors.neutral.black}
              />
            </TouchableOpacity>
            <View style={styles.headerProfile}>
              <View style={styles.headerAvatarRing}>
                <LinearGradient
                  colors={thread.hasStory ? ['#FFD93D', '#FF6B9D', '#C44569'] : [colors.neutral[300], colors.neutral[400]]}
                  style={styles.headerStoryRingGradient}
                  start={{ x: 0, y: 1 }}
                  end={{ x: 1, y: 0 }}
                >
                  <View style={[styles.headerStoryRingInner, isLightMode && styles.headerStoryRingInnerLight]}>
                    {thread.avatar ? (
                      <Image source={{ uri: thread.avatar }} style={styles.headerAvatar} />
                    ) : (
                      <View style={styles.headerAvatarPlaceholder}>
                        <Icon name="person" size={20} color={colors.neutral[600]} />
                      </View>
                    )}
                  </View>
                </LinearGradient>
                {thread.isOnline && <View style={styles.headerOnlineDot} />}
              </View>
              <View style={styles.headerNameBlock}>
                <Text style={[styles.headerName, isLightMode && styles.headerNameLight]}>{thread.name}</Text>
                <Text
                  style={[
                    styles.headerStatus,
                    thread.isOnline ? styles.headerStatusOnline : styles.headerStatusOffline,
                  ]}
                >
                  {thread.isOnline ? 'Active now' : 'Offline'}
                </Text>
              </View>
            </View>
            <View style={styles.headerActions}>
              <TouchableOpacity
                style={styles.headerActionButton}
                onPress={handleAudioCall}
                activeOpacity={0.7}
              >
                <Icon 
                  name="call-outline" 
                  size={24} 
                  color={isLightMode ? colors.neutral.black : colors.neutral.white} 
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.headerActionButton}
                onPress={handleVideoCall}
                activeOpacity={0.7}
              >
                <Icon 
                  name="videocam-outline" 
                  size={24} 
                  color={isLightMode ? colors.neutral.black : colors.neutral.white} 
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Follow Banner */}
          {!isFollowing && (
            <View style={styles.followBanner}>
              <TouchableOpacity style={styles.dismissBanner}>
                <Icon name="close" size={20} color={colors.neutral[600]} />
              </TouchableOpacity>
              <Text style={styles.followBannerText}>Follow this user to get the latest updates</Text>
              <TouchableOpacity
                style={styles.followButton}
                onPress={handleFollow}
                activeOpacity={0.8}
              >
                <Text style={styles.followButtonText}>Follow back</Text>
              </TouchableOpacity>
            </View>
          )}

         

          {/* Subtle syncing indicator */}
          {isSyncing && (
            <View style={styles.syncingIndicator}>
              <ActivityIndicator size="small" color={colors.neutral[400]} />
              <Text style={styles.syncingText}>Syncing...</Text>
            </View>
          )}

          {/* Messages - Always render, no loading spinner */}
          <ScrollView
              ref={scrollViewRef}
              style={styles.messagesContainer}
              contentContainerStyle={styles.messagesContent}
              showsVerticalScrollIndicator={false}
              onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
            >
              {messages.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={[styles.emptyText, isLightMode && styles.emptyTextLight]}>
                    No messages yet. Start the conversation!
                  </Text>
                </View>
              ) : (
                dates.map((date, dateIndex) => (
                  <View key={date}>
                    {/* Date Separator */}
                    <View style={styles.dateSeparator}>
                      <Text style={styles.dateText}>
                        {date === 'Today' || date === 'Yesterday' 
                          ? `${date}, ${new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })}`
                          : `${date}, ${groupedMessages[date]?.[0]?.time || ''}`
                        }
                      </Text>
                    </View>
                    
                    {/* Context Message (for first message) */}
                    {dateIndex === 0 && messages[0]?.sender === 'other' && (
                      <View style={styles.contextMessage}>
                        <Text style={styles.contextText}>Replied to your Story</Text>
                      </View>
                    )}
                    
                    {/* System Message */}
                    {dateIndex === 0 && (
                      <View style={styles.systemMessage}>
                        <Text style={styles.systemText}>Message request accepted. You can start chatting.</Text>
                      </View>
                    )}
                    
                    {/* Messages for this date */}
                    {groupedMessages[date].map((msg, msgIndex) =>
                      msg.type === 'call' ? (
                        <View key={msg.id} style={styles.callMessageRow}>
                          <Icon
                            name={msg.callType === 'video' ? 'videocam' : 'call'}
                            size={20}
                            color={
                              msg.callStatus === 'missed' || msg.callStatus === 'rejected' || msg.callStatus === 'no-answer'
                                ? colors.error[500]
                                : (isLightMode ? colors.neutral[600] : colors.neutral[400])
                            }
                            style={styles.callMessageIcon}
                          />
                          <Text
                            style={[
                              styles.callMessageText,
                              isLightMode ? styles.callMessageTextLight : styles.callMessageTextDark,
                              (msg.callStatus === 'missed' || msg.callStatus === 'rejected' || msg.callStatus === 'no-answer') && styles.callMessageTextMissed,
                            ]}
                          >
                            {msg.text}
                          </Text>
                          <Text style={[styles.callMessageTime, isLightMode ? styles.callMessageTimeLight : styles.callMessageTimeDark]}>
                            {msg.time}
                          </Text>
                        </View>
                      ) : (
                      <View
                        key={msg.id}
                        style={[
                          styles.modernMessageBubble,
                          msg.sender === 'me'
                            ? styles.modernMessageBubbleMe
                            : styles.modernMessageBubbleOther,
                        ]}
                      >
                        {msg.sender === 'other' && (
                          <View style={styles.modernMessageAvatar}>
                            {thread.avatar ? (
                              <Image source={{ uri: thread.avatar }} style={styles.messageAvatarImage} />
                            ) : (
                              <Icon name="person" size={20} color={colors.neutral[600]} />
                            )}
                          </View>
                        )}
                        <View
                          style={[
                            styles.modernMessageContent,
                            msg.sender === 'me' ? styles.modernMessageContentMe : styles.modernMessageContentOther,
                            msg.mediaUrl && styles.modernMessageContentWithMedia,
                          ]}
                        >
                          {msg.mediaUrl && (
                            <View style={styles.imageContainer}>
                              <TouchableOpacity
                                activeOpacity={0.9}
                                onPress={() => {
                                  // TODO: Open full screen image viewer
                                  console.log('🖼️ Opening image:', msg.mediaUrl);
                                }}
                              >
                                <MessageImage uri={msg.mediaUrl} style={styles.modernMessageImage} />
                              </TouchableOpacity>
                            </View>
                          )}
                          {msg.text ? (
                            <View style={[
                              styles.textContainer,
                              msg.mediaUrl && styles.textContainerWithImage
                            ]}>
                              <Text
                                style={[
                                  styles.modernMessageText,
                                  msg.sender === 'me' && styles.modernMessageTextMe,
                                ]}
                              >
                                {msg.text}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                        
                        {/* Tap to Like */}
                        {msg.sender === 'other' && (
                          <TouchableOpacity
                            style={styles.likeContainer}
                            onPress={() => handleLikeMessage(msg.id)}
                            activeOpacity={0.7}
                          >
                            <Icon
                              name={likedMessages.has(msg.id) ? 'heart' : 'heart-outline'}
                              size={14}
                              color={likedMessages.has(msg.id) ? '#FF3040' : colors.neutral[400]}
                            />
                            <Text style={styles.likeText}>Tap to like</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    ))}
                  </View>
                ))
              )}
            </ScrollView>

          {/* Modern Input */}
          <View style={[styles.modernInputContainer, isLightMode && styles.modernInputContainerLight]}>
            <View style={styles.modernInputWrapper}>
              <TextInput
                style={styles.modernInput}
                placeholder="Send a message..."
                placeholderTextColor={colors.neutral[400]}
                value={message}
                onChangeText={setMessage}
                multiline
                maxLength={500}
                editable={!isSending}
              />
              <TouchableOpacity style={styles.emojiButton} activeOpacity={0.7}>
                <Icon name="happy-outline" size={24} color={colors.neutral[600]} />
              </TouchableOpacity>
            </View>
            {message.trim() ? (
              <TouchableOpacity
                style={[styles.modernSendButton, isSending && styles.modernSendButtonDisabled]}
                onPress={handleSendMessage}
                activeOpacity={0.8}
                disabled={isSending}
              >
                {isSending ? (
                  <ActivityIndicator size="small" color={colors.neutral.white} />
                ) : (
                  <Icon
                    name="paper-plane"
                    size={20}
                    color={colors.neutral.white}
                  />
                )}
              </TouchableOpacity>
            ) : (
              <TouchableOpacity style={styles.modernSendButton} activeOpacity={0.7}>
                <Icon name="paper-plane" size={20} color={colors.neutral.white} />
              </TouchableOpacity>
            )}
          </View>
        </SafeAreaView>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  containerLight: {
    backgroundColor: colors.neutral.white,
  },
  containerDark: {
    backgroundColor: colors.neutral.black,
  },
  safeArea: {
    flex: 1,
  },
  // Modern Header
  modernHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    backgroundColor: colors.neutral.white,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.neutral[100],
  },
  modernHeaderLight: {
    backgroundColor: colors.neutral.white,
  },
  backButton: {
    padding: spacing[2],
    marginRight: spacing[2],
  },
  headerProfile: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerAvatarRing: {
    position: 'relative',
    marginRight: spacing[2],
  },
  headerStoryRingGradient: {
    padding: 2,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerStoryRingInner: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    backgroundColor: colors.neutral[800],
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerStoryRingInnerLight: {
    backgroundColor: colors.neutral[100],
  },
  headerAvatar: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.full,
  },
  headerAvatarPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.full,
    backgroundColor: colors.neutral[200],
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerOnlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 10,
    height: 10,
    borderRadius: borderRadius.full,
    backgroundColor: colors.success[500],
    borderWidth: 2,
    borderColor: colors.neutral.white,
  },
  headerNameBlock: {
    flex: 1,
  },
  headerName: {
    ...typography.styles.body,
    color: colors.neutral.black,
    fontWeight: '700',
    fontSize: 16,
  },
  headerNameLight: {
    color: colors.neutral.black,
  },
  headerStatus: {
    ...typography.styles.caption,
    fontSize: 12,
    marginTop: 2,
  },
  headerStatusOnline: {
    color: colors.success[500],
  },
  headerStatusOffline: {
    color: colors.neutral[500],
  },
  menuButton: {
    padding: spacing[2],
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  headerActionButton: {
    padding: spacing[2],
  },
  // Follow Banner
  followBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    backgroundColor: colors.neutral[50],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.neutral[100],
  },
  dismissBanner: {
    padding: spacing[1],
    marginRight: spacing[2],
  },
  followBannerText: {
    ...typography.styles.body,
    color: colors.neutral.black,
    flex: 1,
    fontSize: 14,
  },
  followButton: {
    backgroundColor: '#FF3040',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.base,
  },
  followButtonText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '600',
    fontSize: 14,
  },
  // Profile Section
  profileSection: {
    alignItems: 'center',
    paddingVertical: spacing[6],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.neutral[100],
  },
  profileAvatar: {
    width: 100,
    height: 100,
    borderRadius: borderRadius.full,
    marginBottom: spacing[3],
  },
  profileAvatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: borderRadius.full,
    marginBottom: spacing[3],
    backgroundColor: colors.neutral[200],
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileName: {
    ...typography.styles.h5,
    color: colors.neutral.black,
    fontWeight: '700',
    marginBottom: spacing[1],
  },
  profileUsername: {
    ...typography.styles.body,
    color: colors.neutral[400],
    fontSize: 14,
    marginBottom: spacing[2],
  },
  profileStats: {
    ...typography.styles.caption,
    color: colors.neutral[400],
    fontSize: 13,
  },
  // Messages Container
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    paddingBottom: spacing[2],
  },
  // Date Separator
  dateSeparator: {
    alignItems: 'center',
    marginVertical: spacing[4],
  },
  dateText: {
    ...typography.styles.caption,
    color: colors.neutral[400],
    fontSize: 12,
  },
  // Context Message
  contextMessage: {
    alignItems: 'center',
    marginBottom: spacing[2],
  },
  contextText: {
    ...typography.styles.caption,
    color: colors.neutral[400],
    fontSize: 12,
  },
  // System Message
  systemMessage: {
    alignItems: 'center',
    marginBottom: spacing[4],
  },
  systemText: {
    ...typography.styles.caption,
    color: colors.neutral[400],
    fontSize: 12,
  },
  callMessageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    marginVertical: spacing[2],
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    gap: spacing[2],
    maxWidth: '85%',
  },
  callMessageIcon: {
    marginRight: spacing[1],
  },
  callMessageText: {
    ...typography.styles.bodySmall,
    fontWeight: '600',
    flex: 1,
  },
  callMessageTextLight: {
    color: colors.neutral[700],
  },
  callMessageTextDark: {
    color: colors.neutral[300],
  },
  callMessageTextMissed: {
    color: colors.error[500],
  },
  callMessageTime: {
    ...typography.styles.caption,
    fontSize: 11,
  },
  callMessageTimeLight: {
    color: colors.neutral[500],
  },
  callMessageTimeDark: {
    color: colors.neutral[500],
  },
  // Modern Message Bubbles
  modernMessageBubble: {
    flexDirection: 'row',
    marginBottom: spacing[2],
    alignItems: 'flex-start',
  },
  modernMessageBubbleMe: {
    justifyContent: 'flex-end',
  },
  modernMessageBubbleOther: {
    justifyContent: 'flex-start',
  },
  modernMessageAvatar: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[2],
    backgroundColor: colors.neutral[200],
    overflow: 'hidden',
  },
  messageAvatarImage: {
    width: '100%',
    height: '100%',
  },
  modernMessageContent: {
    maxWidth: '75%',
    borderRadius: borderRadius.xl,
  },
  modernMessageContentWithMedia: {
    maxWidth: '85%',
    paddingHorizontal: 0, // No horizontal padding - image fills width
    paddingVertical: 0, // No vertical padding
    overflow: 'hidden', // Ensure image respects border radius
  },
  imageContainer: {
    width: '100%',
    overflow: 'hidden',
  },
  textContainer: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
  },
  textContainerWithImage: {
    paddingTop: spacing[2],
    paddingBottom: spacing[2],
  },
  modernMessageContentMe: {
    backgroundColor: colors.neutral.black, // Black background
    paddingHorizontal: spacing[2], // Small padding
    paddingVertical: spacing[2], // Small padding
    borderBottomRightRadius: borderRadius.base,
  },
  modernMessageContentOther: {
    backgroundColor: colors.neutral.black, // Black background
    paddingHorizontal: spacing[2], // Small padding
    paddingVertical: spacing[2], // Small padding
    borderBottomLeftRadius: borderRadius.base,
    ...shadows.sm,
  },
  modernMessageText: {
    ...typography.styles.body,
    color: colors.neutral.white, // White text for black background
    fontSize: 15,
    lineHeight: 20,
  },
  modernMessageTextMe: {
    color: colors.neutral.white,
  },
  modernMessageTextWithMedia: {
    // Removed - using textContainerWithImage instead
  },
  modernMessageImage: {
    width: '100%',
    borderRadius: 0, // No border radius on image itself, handled by container
    backgroundColor: colors.neutral[200],
    alignSelf: 'stretch',
  },
  // Like Container
  likeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing[1],
    marginLeft: spacing[10],
    paddingVertical: spacing[1],
  },
  likeText: {
    ...typography.styles.caption,
    color: colors.neutral[400],
    fontSize: 11,
    marginLeft: spacing[1],
  },
  // Modern Input
  modernInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    backgroundColor: colors.neutral.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.neutral[100],
    ...shadows.md,
  },
  modernInputContainerLight: {
    backgroundColor: colors.neutral.white,
  },
  modernInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.neutral[50],
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    marginRight: spacing[2],
    maxHeight: 100,
    borderWidth: 1,
    borderColor: colors.neutral[100],
  },
  modernInput: {
    ...typography.styles.body,
    color: colors.neutral.black,
    fontSize: 15,
    flex: 1,
    paddingRight: spacing[2],
  },
  emojiButton: {
    padding: spacing[1],
  },
  modernSendButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    backgroundColor: colors.neutral.black, // Black background
    alignItems: 'center',
    justifyContent: 'center',
  },
  modernSendButtonDisabled: {
    opacity: 0.6,
  },
  syncingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[4],
    backgroundColor: colors.neutral[50],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.neutral[100],
  },
  syncingText: {
    ...typography.styles.caption,
    color: colors.neutral[400],
    fontSize: 11,
    marginLeft: spacing[2],
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[10],
  },
  emptyText: {
    ...typography.styles.body,
    color: colors.neutral[600],
    textAlign: 'center',
  },
  emptyTextLight: {
    color: colors.neutral[600],
  },
});