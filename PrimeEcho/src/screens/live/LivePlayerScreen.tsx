/**
 * LivePlayerScreen
 * Fullscreen live session UI with Web3 swag - animated comments, futuristic bid section
 * Comments fade in/out automatically, max 3-4 visible at a time
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  TouchableOpacity,
  Animated,
  TextInput,
  Keyboard,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import Video from 'react-native-video';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { colors, spacing, borderRadius, typography, shadows } from '../../theme';
import * as Haptics from 'react-native-haptic-feedback';
import { streamService, userService, useUserStore, type LiveStream } from '../../services';

type LivePlayerRouteProp = RouteProp<RootStackParamList, 'LivePlayer'>;
type LivePlayerNavProp = StackNavigationProp<RootStackParamList, 'LivePlayer'>;

interface LiveBid {
  id: string;
  user: string;
  amount: number;
  timestamp: number;
}

interface ChatMessage {
  id: string;
  user: string;
  text: string;
  animation: Animated.Value;
}

const initialMessages = [
  { id: '1', user: 'Kayla', text: 'This is fire! 🔥' },
  { id: '2', user: 'Felicia', text: "When's the drop? 👀" },
  { id: '3', user: 'Patrick', text: "Let's gooo 🚀" },
];

export const LivePlayerScreen: React.FC = () => {
  const navigation = useNavigation<LivePlayerNavProp>();
  const route = useRoute<LivePlayerRouteProp>();
  const colorScheme = useColorScheme();
  const isLightMode = colorScheme === 'light';
  const currentUser = useUserStore((s) => s.user);
  const { product, streamId, videoUrl, hostId: paramHostId, hostName: paramHostName, hostAvatar: paramHostAvatar } = route.params;
  const [activeProduct, setActiveProduct] = useState(route.params.product || null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followInProgress, setFollowInProgress] = useState(false);
  const [highestBid, setHighestBid] = useState<number>(
    route.params.product ? route.params.product.price : 99,
  );
  const [bids, setBids] = useState<LiveBid[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>(
    initialMessages.map((msg) => ({
      ...msg,
      animation: new Animated.Value(0),
    }))
  );
  const [commentText, setCommentText] = useState('');
  const [isVideoPaused, setIsVideoPaused] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [streamData, setStreamData] = useState<LiveStream | null>(null);
  const [isLoadingStream, setIsLoadingStream] = useState(false);
  const productAnim = useRef(new Animated.Value(0)).current;
  const bidGlowAnim = useRef(new Animated.Value(0)).current;
  const MAX_MESSAGES = 4;

  // Fetch stream details from API when screen loads
  useEffect(() => {
    const fetchStreamDetails = async () => {
      if (!streamId) return;
      
      try {
        setIsLoadingStream(true);
        // API call: GET /v1/stream/:streamId with Bearer token (handled by apiService)
        const stream = await streamService.getStreamById(streamId);
        setStreamData(stream);
        
        // Update active product if stream has product info
        if (stream.products && stream.products.length > 0) {
          const firstProduct = stream.products[0];
          if (firstProduct) {
            setActiveProduct({
              id: firstProduct.productId || '',
              name: firstProduct.name || 'Product',
              price: firstProduct.currentBid || firstProduct.price || 0,
              image: firstProduct.image || product?.image || '',
              description: '',
              isLive: stream.status === 'live',
            });
            setHighestBid(firstProduct.currentBid || firstProduct.price || 0);
          }
        }
        
        // Load comments from API if available
        if (stream.comments && stream.comments.length > 0) {
          const apiComments: ChatMessage[] = stream.comments.map((comment, index) => ({
            id: `comment-${index}`,
            user: comment.username || 'User',
            text: comment.message || '',
            animation: new Animated.Value(0),
          }));
          setMessages(apiComments);
        }
      } catch (error) {
        console.error('Error fetching stream details:', error);
        // Continue with params data if API fails
      } finally {
        setIsLoadingStream(false);
      }
    };

    fetchStreamDetails();
  }, [streamId]);

  // Use streamUrl from API if available, otherwise use videoUrl from params or fallback
  const liveVideoUrl = streamData?.streamUrl || videoUrl;

  // Host/creator = user who is streaming (for Follow and View Store)
  const hp = streamData?.hostProfile;
  const hostId =
    paramHostId ??
    streamData?.host ??
    streamData?.creatorId ??
    hp?._id ??
    hp?.id ??
    '';
  const hostName =
    paramHostName ??
    streamData?.hostName ??
    streamData?.creatorName ??
    (hp ? [hp.firstName, hp.lastName].filter(Boolean).join(' ') || hp.username || '' : '') ??
    streamData?.hostUsername ??
    streamData?.creatorUsername ??
    'Creator';
  const hostAvatar =
    paramHostAvatar ??
    streamData?.hostAvatar ??
    streamData?.creatorAvatar ??
    hp?.avatar;
  const canFollowOrViewStore = Boolean(hostId) && currentUser?._id !== hostId;

  // Stream title (name of the stream, not the user)
  const streamTitle = streamData?.title || 'Live Stream';

  // Auto-play video when screen loads
  useEffect(() => {
    if (liveVideoUrl) {
      setIsVideoPaused(false);
    }
  }, [liveVideoUrl]);

  // Pulsing bid button glow animation
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(bidGlowAnim, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: true,
        }),
        Animated.timing(bidGlowAnim, {
          toValue: 0,
          duration: 1200,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [bidGlowAnim]);

  // Animate messages: fade in from bottom, cycle out oldest
  useEffect(() => {
    messages.forEach((msg, index) => {
      Animated.timing(msg.animation, {
        toValue: 1,
        duration: 400,
        delay: index * 100,
        useNativeDriver: true,
      }).start();
    });

    // Auto-remove oldest message after 6 seconds if we have max messages
    if (messages.length >= MAX_MESSAGES) {
      const timeout = setTimeout(() => {
        const oldestMsg = messages[0];
        Animated.timing(oldestMsg.animation, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }).start(() => {
          setMessages((prev) => prev.slice(1));
        });
      }, 6000);
      return () => clearTimeout(timeout);
    }
  }, [messages]);

  // Animate product pill in/out when activeProduct changes
  useEffect(() => {
    if (!activeProduct) {
      return;
    }

    productAnim.setValue(0);
    Animated.timing(productAnim, {
      toValue: 1,
      duration: 280,
      useNativeDriver: true,
    }).start(() => {
      const timeout = setTimeout(() => {
        Animated.timing(productAnim, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }).start(() => {
          setActiveProduct(null);
        });
      }, 4500);
      return () => clearTimeout(timeout);
    });
  }, [activeProduct, productAnim]);

  const handleViewProduct = () => {
    if (!activeProduct) return;
    navigation.navigate('ProductDetail', {
      product: {
        id: activeProduct.id,
        name: activeProduct.name,
        price: activeProduct.price,
        image: activeProduct.image,
        description: activeProduct.description,
        isLive: true,
      },
    });
  };

  const handleFollow = async () => {
    if (!hostId || followInProgress) return;
    Haptics.trigger('impactLight');
    setFollowInProgress(true);
    try {
      if (isFollowing) {
        await userService.unfollowUser(hostId);
        setIsFollowing(false);
      } else {
        await userService.followUser(hostId);
        setIsFollowing(true);
      }
    } catch (err) {
      console.error('Follow/unfollow error:', err);
    } finally {
      setFollowInProgress(false);
    }
  };

  const handleViewStore = () => {
    if (!hostId) return;
    Haptics.trigger('impactLight');
    navigation.navigate('CreatorDetail', {
      creator: {
        id: hostId,
        name: hostName,
        avatar: hostAvatar,
      },
    });
  };

  // Simple highest-bid algorithm:
  // - Enforce minimum increment
  // - Ignore bids that are not higher than current highest
  // - Append to local feed so others see the top bidder in real time
  const MIN_INCREMENT = 1;

  const handlePlaceBid = (increment = MIN_INCREMENT) => {
    Haptics.trigger('impactMedium');
    const nextAmount = highestBid + increment;
    const bid: LiveBid = {
      id: `${Date.now()}`,
      user: 'You',
      amount: nextAmount,
      timestamp: Date.now(),
    };

    setHighestBid(nextAmount);
    setBids((prev) => [bid, ...prev].slice(0, 20));

    // In a real implementation, this bid would be sent to the backend / websocket:
    // liveSocket.emit('place_bid', bid)
  };

  const handleSendComment = async () => {
    if (!commentText.trim() || !streamId) return;
    
    const commentTextValue = commentText.trim();
    Haptics.trigger('selection');
    
    // Optimistically add comment to UI
    const newMsg: ChatMessage = {
      id: `${Date.now()}`,
      user: 'You',
      text: commentTextValue,
      animation: new Animated.Value(0),
    };

    setMessages((prev) => {
      const updated = [...prev, newMsg];
      return updated.slice(-MAX_MESSAGES);
    });
    
    setCommentText('');
    Keyboard.dismiss();

    // Send comment to API
    try {
      await streamService.addComment(streamId, commentTextValue);
    } catch (error) {
      console.error('Error sending comment:', error);
      // Remove optimistic comment on error
      setMessages((prev) => prev.filter(msg => msg.id !== newMsg.id));
    }
  };

  return (
    <View style={styles.container}>
      {isLightMode && (
        <View style={[StyleSheet.absoluteFill, styles.lightModeOverlay]} pointerEvents="none" />
      )}
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.background}>
          {/* Live Video Stream */}
          {liveVideoUrl && !videoError ? (
            <Video
              source={{ uri: liveVideoUrl }}
              style={styles.videoBackground}
              resizeMode="cover"
              paused={isVideoPaused}
              repeat
              muted={false}
              poster={product?.image || 'https://picsum.photos/600/1000?blur=2'}
              ignoreSilentSwitch="ignore"
              playInBackground={false}
              playWhenInactive={false}
              onError={(error) => {
                console.error('Video error:', error);
                setVideoError(true);
              }}
              onLoad={() => {
                setIsVideoPaused(false);
              }}
            />
          ) : (
            <ImageBackground
              source={{ uri: product?.image || 'https://picsum.photos/600/1000?blur=2' }}
              style={styles.videoBackground}
            />
          )}
          {/* Dark overlay for better text visibility */}
          <View style={styles.videoOverlay} />
          {/* Top bar */}
          <View style={styles.topBar}>
            <TouchableOpacity
              style={styles.topIcon}
              onPress={() => navigation.goBack()}
              activeOpacity={0.8}
            >
              <Icon name="chevron-down" size={22} color={colors.neutral.white} />
            </TouchableOpacity>

            <View style={styles.creatorRow}>
              <View style={styles.avatarCircle}>
                <Icon name="person" size={18} color={colors.neutral.white} />
              </View>
              <View>
                <Text style={styles.creatorName}>
                  {streamTitle}
                </Text>
                <View style={styles.liveRow}>
                  <View style={styles.livePill}>
                    <View style={styles.liveDot} />
                    <Text style={styles.livePillText}>LIVE</Text>
                  </View>
                  <Text style={styles.viewerText}>
                    {streamData?.viewers 
                      ? streamData.viewers.length > 1000 
                        ? `${(streamData.viewers.length / 1000).toFixed(1)}k`
                        : streamData.viewers.length.toString()
                      : '0'}
                  </Text>
                </View>
              </View>
            </View>

            <TouchableOpacity style={styles.topIcon} activeOpacity={0.8}>
              <Icon name="ellipsis-horizontal" size={20} color={colors.neutral.white} />
            </TouchableOpacity>
          </View>

          {/* Follow & View Store */}
          {canFollowOrViewStore && (
            <View style={styles.liveActionRow}>
              <TouchableOpacity
                style={[styles.liveActionPill, isFollowing && styles.liveActionPillFollowing]}
                onPress={handleFollow}
                activeOpacity={0.85}
                disabled={followInProgress}
              >
                {followInProgress ? (
                  <Text style={styles.liveActionPillText}>...</Text>
                ) : (
                  <Text style={styles.liveActionPillText}>{isFollowing ? 'Following' : 'Follow'}</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.liveActionPill}
                onPress={handleViewStore}
                activeOpacity={0.85}
              >
                <Icon name="storefront-outline" size={16} color={colors.neutral.white} />
                <Text style={styles.liveActionPillText}>View Store</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Bottom overlay: chat + product pill */}
          <View style={styles.bottomOverlay}>
            {activeProduct && (
              <Animated.View
                style={{
                  opacity: productAnim,
                  transform: [
                    {
                      translateY: productAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [20, 0],
                      }),
                    },
                  ],
                }}
              >
                <TouchableOpacity
                  style={styles.productPill}
                  activeOpacity={0.9}
                  onPress={handleViewProduct}
                >
                  <ImageBackground
                    source={{ uri: activeProduct.image }}
                    style={styles.productThumb}
                    imageStyle={{ borderRadius: borderRadius.lg }}
                  />
                  <View style={styles.productInfo}>
                    <Text style={styles.productName} numberOfLines={1}>
                      {activeProduct.name}
                    </Text>
                    <Text style={styles.productPrice}>${activeProduct.price}</Text>
                  </View>
                  <View style={[styles.productCta, isLightMode && styles.productCtaLight]}>
                    <Text style={styles.productCtaText}>View</Text>
                  </View>
                </TouchableOpacity>
              </Animated.View>
            )}

            {/* Animated Web3 Chat Messages */}
            <View style={styles.chatContainer}>
              {messages.map((msg, index) => (
                <Animated.View
                  key={msg.id}
                  style={[
                    styles.chatBubbleWrapper,
                    {
                      opacity: msg.animation,
                      transform: [
                        {
                          translateY: msg.animation.interpolate({
                            inputRange: [0, 1],
                            outputRange: [30, 0],
                          }),
                        },
                        {
                          scale: msg.animation.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0.85, 1],
                          }),
                        },
                      ],
                    },
                  ]}
                >
                  <View style={styles.chatBubble}>
                    <View style={styles.chatBubbleInner}>
                      <Text style={styles.chatUser}>{msg.user}</Text>
                      <Text style={styles.chatText}>{msg.text}</Text>
                    </View>
                    <View style={styles.chatGlow} />
                  </View>
                </Animated.View>
              ))}
            </View>

            {/* Swagicious Web3 Bid Bar */}
            <View style={styles.bidBarContainer}>
              <View style={styles.bidBar}>
                {/* Animated glow effect */}
                <Animated.View
                  style={[
                    styles.bidBarGlow,
                    {
                      opacity: bidGlowAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.3, 0.8],
                      }),
                    },
                  ]}
                />
                
                <View style={styles.bidInfo}>
                  <Text style={styles.bidLabel}>💎 HIGHEST BID</Text>
                  <View style={styles.bidValueRow}>
                    <View style={styles.bidValueInner}>
                      <Icon name="flash" size={18} color={colors.neutral.white} />
                      <Text style={styles.bidValue}>${highestBid.toFixed(2)}</Text>
                    </View>
                  </View>
                </View>
                
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => handlePlaceBid()}
                >
                  <View style={styles.bidButton}>
                    <View style={styles.bidButtonInner}>
                      <Icon name="rocket" size={16} color={colors.neutral.white} />
                      <Text style={styles.bidButtonText}>PLACE BID</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              </View>
            </View>

            {/* Web3 Comment Input */}
            <View style={styles.inputRow}>
              <View style={styles.inputGradient}>
                <View style={styles.inputWrapper}>
                  <TextInput
                    style={styles.input}
                    placeholder="Drop a comment... 💬"
                    placeholderTextColor={colors.neutral[400]}
                    value={commentText}
                    onChangeText={setCommentText}
                    onSubmitEditing={handleSendComment}
                    returnKeyType="send"
                  />
                  {commentText.length > 0 && (
                    <TouchableOpacity
                      style={styles.sendButton}
                      activeOpacity={0.8}
                      onPress={handleSendComment}
                    >
                      <View style={styles.sendGradient}>
                        <Icon name="send" size={16} color={colors.neutral.white} />
                      </View>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
              
              <TouchableOpacity style={styles.reactionButton} activeOpacity={0.8}>
                <View style={styles.reactionGradient}>
                  <Icon name="heart" size={20} color="#FF1493" />
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral.black,
  },
  lightModeOverlay: {
    backgroundColor: '#5C4033',
  },
  safeArea: {
    flex: 1,
  },
  background: {
    flex: 1,
    justifyContent: 'space-between',
    position: 'relative',
  },
  videoBackground: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  videoOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[3],
    paddingTop: spacing[2],
  },
  topIcon: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  creatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[1],
  },
  creatorName: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  liveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    marginTop: 2,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.error[500],
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: borderRadius.full,
    gap: spacing[1],
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.neutral.white,
  },
  livePillText: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    fontWeight: '700',
    fontSize: 10,
  },
  viewerText: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    opacity: 0.9,
  },
  liveActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingHorizontal: spacing[3],
    paddingTop: spacing[2],
    gap: spacing[2],
  },
  liveActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  liveActionPillFollowing: {
    backgroundColor: 'rgba(55, 65, 81, 0.8)',
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  liveActionPillText: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  bottomOverlay: {
    paddingHorizontal: spacing[3],
    paddingBottom: spacing[4],
  },
  productPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: borderRadius['2xl'],
    padding: spacing[2],
    marginBottom: spacing[2],
    ...shadows.md,
  },
  productThumb: {
    width: 52,
    height: 52,
    borderRadius: borderRadius.lg,
    marginRight: spacing[2],
    overflow: 'hidden',
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    fontWeight: '600',
  },
  productPrice: {
    ...typography.styles.bodySmall,
    color: colors.primary[400],
    fontWeight: '700',
    marginTop: 2,
  },
  productCta: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary[500],
  },
  productCtaLight: {
    backgroundColor: colors.light.buttonPrimary,
  },
  productCtaText: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  // Web3 Chat Styles
  chatContainer: {
    maxHeight: 220,
    gap: spacing[2],
    marginBottom: spacing[2],
  },
  chatBubbleWrapper: {
    alignSelf: 'flex-start',
    maxWidth: '80%',
  },
  chatBubble: {
    borderRadius: borderRadius['2xl'],
    padding: 2,
    overflow: 'hidden',
    backgroundColor: 'rgba(59, 130, 246, 0.25)',
  },
  chatBubbleInner: {
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: borderRadius['2xl'],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    backdropFilter: 'blur(10px)',
  },
  chatGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: borderRadius['2xl'],
    opacity: 0.3,
  },
  chatUser: {
    ...typography.styles.caption,
    color: '#60A5FA',
    fontWeight: '800',
    textShadowColor: 'rgba(59, 130, 246, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 8,
    marginBottom: 2,
  },
  chatText: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    fontWeight: '500',
  },
  // Swagicious Bid Bar Styles
  bidBarContainer: {
    marginTop: spacing[3],
    marginBottom: spacing[2],
  },
  bidBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderRadius: borderRadius['3xl'],
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.3)',
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    overflow: 'hidden',
    ...shadows.lg,
  },
  bidBarGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
    borderRadius: borderRadius['3xl'],
  },
  bidInfo: {
    flexDirection: 'column',
    gap: spacing[1],
    zIndex: 1,
  },
  bidLabel: {
    ...typography.styles.caption,
    color: '#A78BFA',
    fontWeight: '800',
    letterSpacing: 1,
    textShadowColor: 'rgba(147, 51, 234, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  bidValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bidValueGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    paddingHorizontal: spacing[2],
    paddingVertical: 4,
    borderRadius: borderRadius.lg,
  },
  bidValueInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    paddingHorizontal: spacing[2],
    paddingVertical: 4,
    borderRadius: borderRadius.lg,
    backgroundColor: '#FFA500',
  },
  bidValue: {
    ...typography.styles.h6,
    color: colors.neutral.white,
    fontWeight: '900',
    textShadowColor: 'rgba(255, 215, 0, 0.5)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 12,
  },
  bidButton: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: borderRadius['2xl'],
    backgroundColor: '#8B5CF6',
    ...shadows.lg,
    zIndex: 1,
  },
  bidButtonInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
  },
  bidButtonText: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    fontWeight: '900',
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  // Web3 Input Styles
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing[2],
    gap: spacing[2],
  },
  inputGradient: {
    flex: 1,
    borderRadius: borderRadius['2xl'],
    padding: 2,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.3)',
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: borderRadius['2xl'],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
  },
  input: {
    flex: 1,
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '500',
  },
  sendButton: {
    marginLeft: spacing[2],
  },
  sendGradient: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3B82F6',
  },
  reactionButton: {
    width: 46,
    height: 46,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  reactionGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(236, 72, 153, 0.4)',
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(236, 72, 153, 0.3)',
  },
});


