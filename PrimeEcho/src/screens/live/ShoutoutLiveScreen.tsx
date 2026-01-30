/**
 * Shoutout Live Screen
 * Viewer-side screen for bidding on shoutout auctions during a live session.
 * Integrated with WebRTC for video and Socket.IO for real-time bidding.
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { RTCView, mediaDevices } from 'react-native-webrtc';
import { io, Socket } from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors, typography, spacing, borderRadius } from '../../theme';
import type { RootStackParamList } from '../../navigation/AppNavigator';
import { API_CONFIG } from '../../config/api';
import * as Haptics from 'react-native-haptic-feedback';
import { useUserStore } from '../../services';

type ShoutoutLiveRoute = RouteProp<RootStackParamList, 'ShoutoutLive'>;

interface ShoutoutAuction {
  id: string;
  title: string;
  description: string;
  currentBid: number;
  currency: string;
  slotsLeft: number;
  productId?: string;
}

export const ShoutoutLiveScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<ShoutoutLiveRoute>();
  const { streamId, hostName = 'Host', hostAvatar } = route.params || {};
  const user = useUserStore((state) => state.user);

  const [auctions, setAuctions] = useState<ShoutoutAuction[]>([]);
  const [remoteStream, setRemoteStream] = useState<any>(null);
  const [isConnecting, setIsConnecting] = useState(true);
  const [viewerCount, setViewerCount] = useState(0);
  const socketRef = useRef<Socket | null>(null);
  const peerConnectionRef = useRef<any>(null);

  // Initialize WebRTC and Socket connection
  useEffect(() => {
    let mounted = true;

    const initializeConnection = async () => {
      try {
        // Get auth token
        const token = await AsyncStorage.getItem('@TradeWave:authToken');
        if (!token) {
          Alert.alert('Error', 'Authentication required');
          navigation.goBack();
          return;
        }

        // Connect to socket
        const baseUrl = API_CONFIG.BASE_URL.replace('/v1', '');
        const socket = io(baseUrl, {
          transports: ['websocket'],
          auth: { token },
        });

        socketRef.current = socket;

        socket.on('connect', () => {
          console.log('✅ Socket connected to shoutout stream');
          if (streamId) {
            socket.emit('join-room', streamId);
            socket.emit('live:viewer-joined', { streamId });
          }
        });

        socket.on('disconnect', () => {
          console.log('❌ Socket disconnected');
        });

        socket.on('connect_error', (error) => {
          console.error('Socket connection error:', error);
          if (mounted) {
            Alert.alert('Connection Error', 'Failed to connect to live stream');
          }
        });

        // Listen for new bids
        socket.on('live:new-bid', (data: { productId: string; userId: string; amount: number }) => {
          console.log('💰 New bid received:', data);
          if (mounted) {
            setAuctions((prev) =>
              prev.map((a) =>
                a.productId === data.productId
                  ? { ...a, currentBid: data.amount }
                  : a
              )
            );
            Haptics.trigger('impactMedium');
          }
        });

        // Listen for product added
        socket.on('live:product-added', (data: { product: any }) => {
          console.log('📦 Product added to stream:', data);
          if (mounted && data.product) {
            const newAuction: ShoutoutAuction = {
              id: data.product._id?.toString() || `auction-${Date.now()}`,
              title: data.product.name || 'Shoutout',
              description: data.product.description || '',
              currentBid: data.product.currentBid || data.product.startingPrice || 0,
              currency: 'USD',
              slotsLeft: data.product.slotsLeft || 5,
              productId: data.product._id?.toString(),
            };
            setAuctions((prev) => [...prev, newAuction]);
          }
        });

        // Listen for viewer count updates
        socket.on('live:viewer-joined', (data: { userId: string }) => {
          if (mounted) {
            setViewerCount((prev) => prev + 1);
          }
        });

        socket.on('live:viewer-left', (data: { userId: string }) => {
          if (mounted) {
            setViewerCount((prev) => Math.max(0, prev - 1));
          }
        });

        // Initialize WebRTC for receiving video (viewer side)
        // For now, we'll use a placeholder. In production, you'd set up peer connection
        // to receive the host's stream via WebRTC or use HLS/RTMP playback URL
        setIsConnecting(false);

        // TODO: Set up RTCPeerConnection to receive host stream
        // This would involve:
        // 1. Creating RTCPeerConnection
        // 2. Receiving offer from host via socket
        // 3. Creating answer and sending back
        // 4. Handling ICE candidates
        // 5. Setting remote stream when received

      } catch (error) {
        console.error('Error initializing connection:', error);
        if (mounted) {
          Alert.alert('Error', 'Failed to initialize live stream');
          setIsConnecting(false);
        }
      }
    };

    initializeConnection();

    return () => {
      mounted = false;
      if (socketRef.current) {
        if (streamId) {
          socketRef.current.emit('live:viewer-left', { streamId });
          socketRef.current.emit('leave-room', streamId);
        }
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      if (remoteStream) {
        remoteStream.getTracks().forEach((track: any) => track.stop());
        setRemoteStream(null);
      }
    };
  }, [streamId, navigation]);

  const handlePlaceBid = async (auctionId: string, increment: number = 10) => {
    const auction = auctions.find((a) => a.id === auctionId);
    if (!auction) return;

    const newBid = auction.currentBid + increment;

    try {
      // Emit bid via socket
      if (socketRef.current && streamId && auction.productId) {
        socketRef.current.emit('live:new-bid', {
          streamId,
          productId: auction.productId,
          amount: newBid,
        });

        // Optimistically update UI
        setAuctions((prev) =>
          prev.map((a) =>
            a.id === auctionId ? { ...a, currentBid: newBid } : a
          )
        );

        Haptics.trigger('notificationSuccess');
      } else {
        Alert.alert('Error', 'Unable to place bid. Please check your connection.');
      }
    } catch (error) {
      console.error('Error placing bid:', error);
      Alert.alert('Error', 'Failed to place bid');
    }
  };

  return (
    <LinearGradient
      colors={['#050816', '#061428', '#020617']}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <Icon name="chevron-back" size={22} color={colors.neutral.white} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Shoutout Live</Text>
            <Text style={styles.headerSubTitle}>Bid for a personal shoutout</Text>
          </View>
          <View style={styles.viewerCountBadge}>
            <Icon name="people-outline" size={14} color={colors.accent.cyan} />
            <Text style={styles.viewerCountText}>{viewerCount}</Text>
          </View>
        </View>

        {/* Host pill */}
        <View style={styles.hostRow}>
          <View style={styles.hostAvatar}>
            {hostAvatar ? (
              <View style={styles.hostAvatarImagePlaceholder} />
            ) : (
              <Icon name="person" size={26} color={colors.neutral.white} />
            )}
          </View>
          <View style={styles.hostTextWrap}>
            <Text style={styles.hostName}>{hostName}</Text>
            <Text style={styles.hostTag}>Live • Shoutout auction</Text>
          </View>
        </View>

        {/* Live video container with WebRTC */}
        <View style={styles.videoContainer}>
          {isConnecting ? (
            <View style={styles.videoInner}>
              <ActivityIndicator size="large" color={colors.accent.cyan} />
              <Text style={styles.videoHint}>Connecting to live stream...</Text>
            </View>
          ) : remoteStream ? (
            <RTCView
              streamURL={remoteStream.toURL()}
              style={styles.rtcView}
              objectFit="cover"
            />
          ) : (
            <LinearGradient
              colors={['rgba(15,23,42,0.9)', 'rgba(2,6,23,0.9)']}
              style={styles.videoInner}
            >
              <View style={styles.liveBadge}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>LIVE</Text>
              </View>
              <Icon name="videocam-outline" size={48} color={colors.neutral[500]} />
              <Text style={styles.videoHint}>
                Waiting for host stream...
              </Text>
            </LinearGradient>
          )}
        </View>

        {/* Auctions list */}
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {auctions.length === 0 ? (
            <View style={styles.emptyState}>
              <Icon name="megaphone-outline" size={48} color={colors.neutral[500]} />
              <Text style={styles.emptyText}>No shoutout auctions yet</Text>
              <Text style={styles.emptySubtext}>
                The host will add shoutout options soon
              </Text>
            </View>
          ) : (
            auctions.map((auction) => (
              <View key={auction.id} style={styles.card}>
                <View style={styles.cardHeaderRow}>
                  <Text style={styles.cardTitle}>{auction.title}</Text>
                  <View style={styles.slotPill}>
                    <Icon
                      name="time-outline"
                      size={14}
                      color={colors.accent.cyan}
                    />
                    <Text style={styles.slotText}>{auction.slotsLeft} slots</Text>
                  </View>
                </View>

                <Text style={styles.cardDescription}>{auction.description}</Text>

                <View style={styles.bidRow}>
                  <View>
                    <Text style={styles.currentBidLabel}>Current bid</Text>
                    <Text style={styles.currentBidValue}>
                      {auction.currency} {auction.currentBid.toFixed(0)}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.bidButton}
                    activeOpacity={0.85}
                    onPress={() => handlePlaceBid(auction.id, 10)}
                  >
                    <LinearGradient
                      colors={[colors.accent.cyan, colors.accent.teal]}
                      style={styles.bidButtonGradient}
                    >
                      <Icon
                        name="sparkles-outline"
                        size={18}
                        color={colors.neutral.black}
                      />
                      <Text style={styles.bidButtonText}>Bid +10</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: spacing[4],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing[1],
    marginBottom: spacing[4],
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  headerCenter: {
    alignItems: 'center',
    flex: 1,
  },
  headerTitle: {
    ...typography.styles.h5,
    color: colors.neutral.white,
    fontWeight: '800',
  },
  headerSubTitle: {
    ...typography.styles.caption,
    color: colors.neutral[400],
  },
  viewerCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(0,229,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(0,229,255,0.3)',
    gap: 4,
  },
  viewerCountText: {
    ...typography.styles.caption,
    color: colors.accent.cyan,
    fontWeight: '600',
  },
  hostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[3],
    borderRadius: borderRadius.xl,
    backgroundColor: 'rgba(15,23,42,0.85)',
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.3)',
    marginBottom: spacing[4],
  },
  hostAvatar: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15,118,110,0.6)',
    marginRight: spacing[3],
  },
  hostAvatarImagePlaceholder: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.full,
    backgroundColor: colors.neutral[700],
  },
  hostTextWrap: {
    flex: 1,
  },
  hostName: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  hostTag: {
    ...typography.styles.caption,
    color: colors.neutral[400],
  },
  videoContainer: {
    width: '100%',
    aspectRatio: 9 / 16,
    borderRadius: borderRadius['3xl'],
    overflow: 'hidden',
    marginBottom: spacing[4],
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.4)',
    backgroundColor: 'rgba(15,23,42,0.9)',
  },
  videoInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rtcView: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  liveBadge: {
    position: 'absolute',
    top: spacing[3],
    left: spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(239,68,68,0.9)',
    zIndex: 10,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.neutral.white,
    marginRight: 4,
  },
  liveText: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  videoHint: {
    ...typography.styles.caption,
    color: colors.neutral[400],
    textAlign: 'center',
    paddingHorizontal: spacing[6],
    marginTop: spacing[2],
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing[6],
    gap: spacing[3],
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[8],
  },
  emptyText: {
    ...typography.styles.bodyLarge,
    color: colors.neutral.white,
    fontWeight: '600',
    marginTop: spacing[3],
  },
  emptySubtext: {
    ...typography.styles.bodySmall,
    color: colors.neutral[400],
    marginTop: spacing[1],
    textAlign: 'center',
  },
  card: {
    borderRadius: borderRadius['2xl'],
    padding: spacing[4],
    backgroundColor: 'rgba(15,23,42,0.95)',
    borderWidth: 1,
    borderColor: 'rgba(148,163,184,0.4)',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing[2],
  },
  cardTitle: {
    ...typography.styles.bodyLarge,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  slotPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(15,23,42,0.9)',
    borderWidth: 1,
    borderColor: 'rgba(56,189,248,0.4)',
  },
  slotText: {
    ...typography.styles.caption,
    color: colors.accent.cyan,
    marginLeft: 4,
  },
  cardDescription: {
    ...typography.styles.bodySmall,
    color: colors.neutral[300],
    marginBottom: spacing[3],
  },
  bidRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  currentBidLabel: {
    ...typography.styles.caption,
    color: colors.neutral[400],
  },
  currentBidValue: {
    ...typography.styles.h6,
    color: colors.accent.cyan,
    fontWeight: '800',
  },
  bidButton: {
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  bidButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    gap: spacing[1],
  },
  bidButtonText: {
    ...typography.styles.bodySmall,
    color: colors.neutral.black,
    fontWeight: '700',
  },
});
