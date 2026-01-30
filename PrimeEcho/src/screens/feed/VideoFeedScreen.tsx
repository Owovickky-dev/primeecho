/**
 * Video Feed Screen
 * TikTok-style vertical scrolling video feed
 */

import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  FlatList,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  RefreshControl,
} from 'react-native';
import { useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Video from 'react-native-video';
import { LinearGradient } from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import * as Haptics from 'react-native-haptic-feedback';
import { useCartStore, userService } from '../../services';
import { paymentService } from '../../services/payment/PaymentService';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { CommentModal, ProductModal, VideoActionButtons, type Comment, type Product } from './components';

const { width, height } = Dimensions.get('window');

interface VideoItem {
  id: string;
  videoUrl: string;
  thumbnail: string;
  creator: {
    id: string;
    name: string;
    avatar?: string;
    verified: boolean;
    followers?: number;
    following?: number;
    sales?: number;
    posts?: number;
  };
  title: string;
  description?: string;
  likeCount: number;
  commentCount: number;
  shareCount: number;
  viewCount: number;
  isLiked: boolean;
  isSaved: boolean;
  products?: Product[];
  isLive?: boolean;
  viewerCount?: number;
}

// Product interface moved to components

// Mock data - Random video reels
const mockVideos: VideoItem[] = [
  {
    id: '1',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    thumbnail: 'https://picsum.photos/400/700?random=1',
    creator: {
      id: '1',
      name: 'StyleQueen',
      avatar: 'https://i.pravatar.cc/150?img=1',
      verified: true,
    },
    title: 'Summer Fashion Trends 2024',
    description: 'Check out these amazing summer looks! 🌞',
    likeCount: 15420,
    commentCount: 567,
    shareCount: 234,
    viewCount: 285000,
    isLiked: false,
    isSaved: false,
    isLive: true,
    viewerCount: 3421,
    products: [
      {
        id: '1',
        name: 'Floral Summer Dress',
        price: 89.99,
        image: 'https://picsum.photos/200/200?random=10',
        size: 'S-XL',
      },
    ],
  },
  {
    id: '2',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    thumbnail: 'https://picsum.photos/400/700?random=2',
    creator: {
      id: '2',
      name: 'TechGuru',
      avatar: 'https://i.pravatar.cc/150?img=12',
      verified: true,
    },
    title: 'Unboxing Latest Gadgets',
    description: 'The newest tech is here! 🚀',
    likeCount: 23150,
    commentCount: 892,
    shareCount: 456,
    viewCount: 450000,
    isLiked: false,
    isSaved: false,
    products: [
      {
        id: '2',
        name: 'Wireless Earbuds Pro',
        price: 199.99,
        image: 'https://picsum.photos/200/200?random=11',
      },
    ],
  },
  {
    id: '3',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    thumbnail: 'https://picsum.photos/400/700?random=3',
    creator: {
      id: '3',
      name: 'FitnessFreak',
      avatar: 'https://i.pravatar.cc/150?img=33',
      verified: false,
    },
    title: '10-Minute Morning Workout',
    description: 'Start your day right! 💪',
    likeCount: 8945,
    commentCount: 321,
    shareCount: 167,
    viewCount: 125000,
    isLiked: false,
    isSaved: true,
    products: [
      {
        id: '3',
        name: 'Yoga Mat Premium',
        price: 45.99,
        image: 'https://picsum.photos/200/200?random=12',
      },
    ],
  },
  {
    id: '4',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    thumbnail: 'https://picsum.photos/400/700?random=4',
    creator: {
      id: '4',
      name: 'BeautyByEmma',
      avatar: 'https://i.pravatar.cc/150?img=5',
      verified: true,
    },
    title: 'Glam Makeup Tutorial',
    description: 'Get ready with me! ✨',
    likeCount: 19234,
    commentCount: 678,
    shareCount: 389,
    viewCount: 320000,
    isLiked: true,
    isSaved: false,
    isLive: true,
    viewerCount: 5234,
    products: [
      {
        id: '4',
        name: 'Luxury Makeup Set',
        price: 129.99,
        image: 'https://picsum.photos/200/200?random=13',
      },
    ],
  },
  {
    id: '5',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    thumbnail: 'https://picsum.photos/400/700?random=5',
    creator: {
      id: '5',
      name: 'ChefMaster',
      avatar: 'https://i.pravatar.cc/150?img=68',
      verified: true,
    },
    title: 'Quick & Easy Recipes',
    description: '5-minute meals that taste amazing! 🍳',
    likeCount: 12567,
    commentCount: 445,
    shareCount: 289,
    viewCount: 198000,
    isLiked: false,
    isSaved: false,
    products: [
      {
        id: '5',
        name: 'Non-Stick Pan Set',
        price: 79.99,
        image: 'https://picsum.photos/200/200?random=14',
      },
    ],
  },
  {
    id: '6',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
    thumbnail: 'https://picsum.photos/400/700?random=6',
    creator: {
      id: '6',
      name: 'TravelWithSara',
      avatar: 'https://i.pravatar.cc/150?img=47',
      verified: true,
    },
    title: 'Bali Travel Vlog',
    description: 'Paradise found! 🌴',
    likeCount: 25890,
    commentCount: 1234,
    shareCount: 678,
    viewCount: 567000,
    isLiked: false,
    isSaved: true,
    products: [
      {
        id: '6',
        name: 'Travel Backpack Pro',
        price: 159.99,
        image: 'https://picsum.photos/200/200?random=15',
      },
    ],
  },
  {
    id: '7',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
    thumbnail: 'https://picsum.photos/400/700?random=7',
    creator: {
      id: '7',
      name: 'StreetStyleKing',
      avatar: 'https://i.pravatar.cc/150?img=15',
      verified: false,
    },
    title: 'Urban Fashion Haul',
    description: 'Fresh streetwear drops! 👟',
    likeCount: 17823,
    commentCount: 654,
    shareCount: 321,
    viewCount: 298000,
    isLiked: false,
    isSaved: false,
    products: [
      {
        id: '7',
        name: 'Limited Edition Sneakers',
        price: 249.99,
        image: 'https://picsum.photos/200/200?random=16',
      },
    ],
  },
  {
    id: '8',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
    thumbnail: 'https://picsum.photos/400/700?random=8',
    creator: {
      id: '8',
      name: 'HomeDecorPro',
      avatar: 'https://i.pravatar.cc/150?img=26',
      verified: true,
    },
    title: 'Room Makeover Ideas',
    description: 'Transform your space! 🏠',
    likeCount: 14567,
    commentCount: 498,
    shareCount: 267,
    viewCount: 234000,
    isLiked: true,
    isSaved: true,
    isLive: true,
    viewerCount: 2876,
    products: [
      {
        id: '8',
        name: 'LED Strip Lights',
        price: 34.99,
        image: 'https://picsum.photos/200/200?random=17',
      },
    ],
  },
  {
    id: '9',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackOnStreetAndDirt.mp4',
    thumbnail: 'https://picsum.photos/400/700?random=9',
    creator: {
      id: '9',
      name: 'AutoEnthusiast',
      avatar: 'https://i.pravatar.cc/150?img=52',
      verified: true,
    },
    title: 'Car Review: Latest SUV',
    description: 'This car is incredible! 🚗',
    likeCount: 21456,
    commentCount: 876,
    shareCount: 432,
    viewCount: 412000,
    isLiked: false,
    isSaved: false,
    products: [
      {
        id: '9',
        name: 'Car Phone Mount',
        price: 29.99,
        image: 'https://picsum.photos/200/200?random=18',
      },
    ],
  },
  {
    id: '10',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    thumbnail: 'https://picsum.photos/400/700?random=10',
    creator: {
      id: '10',
      name: 'PetLoverDaily',
      avatar: 'https://i.pravatar.cc/150?img=60',
      verified: false,
    },
    title: 'Cutest Pet Moments',
    description: 'You will melt! 🐕',
    likeCount: 31245,
    commentCount: 1456,
    shareCount: 892,
    viewCount: 678000,
    isLiked: false,
    isSaved: false,
    products: [
      {
        id: '10',
        name: 'Premium Pet Toy Set',
        price: 39.99,
        image: 'https://picsum.photos/200/200?random=19',
      },
    ],
  },
  {
    id: '11',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/VolkswagenGTIReview.mp4',
    thumbnail: 'https://picsum.photos/400/700?random=11',
    creator: {
      id: '11',
      name: 'WellnessJourney',
      avatar: 'https://i.pravatar.cc/150?img=20',
      verified: true,
    },
    title: 'Self-Care Sunday',
    description: 'Take care of yourself! 🧘‍♀️',
    likeCount: 16789,
    commentCount: 623,
    shareCount: 345,
    viewCount: 289000,
    isLiked: true,
    isSaved: true,
    products: [
      {
        id: '11',
        name: 'Aromatherapy Diffuser',
        price: 49.99,
        image: 'https://picsum.photos/200/200?random=20',
      },
    ],
  },
  {
    id: '12',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4',
    thumbnail: 'https://picsum.photos/400/700?random=12',
    creator: {
      id: '12',
      name: 'GamingLegend',
      avatar: 'https://i.pravatar.cc/150?img=70',
      verified: true,
    },
    title: 'Epic Gaming Setup',
    description: 'My dream gaming room! 🎮',
    likeCount: 28934,
    commentCount: 1123,
    shareCount: 567,
    viewCount: 523000,
    isLiked: false,
    isSaved: false,
    isLive: true,
    viewerCount: 4567,
    products: [
      {
        id: '12',
        name: 'RGB Gaming Keyboard',
        price: 149.99,
        image: 'https://picsum.photos/200/200?random=21',
      },
    ],
  },
];

export const VideoFeedScreen: React.FC = () => {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const [currentIndex, setCurrentIndex] = useState(0);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [isFocused, setIsFocused] = useState(true);
  const [isLoadingFeed, setIsLoadingFeed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);
  const [showProductModal, setShowProductModal] = useState(false);
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [buying, setBuying] = useState(false);
  const addCartItem = useCartStore((state) => state.addItem);
  const cartItemCount = useCartStore((state) => 
    state.items.reduce((total, item) => total + item.quantity, 0)
  );
  const flatListRef = useRef<FlatList>(null);
  const viewabilityConfig = useMemo(() => ({
    itemVisiblePercentThreshold: 50,
    minimumViewTime: 100,
    waitForInteraction: false,
  }), []);

  // Fetch feed from API (used on mount and on pull-to-refresh)
  const fetchFeed = useCallback(async (isRefresh?: boolean) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setIsLoadingFeed(true);
      }
      const feedData = await userService.getFeed();

      if (!Array.isArray(feedData)) {
        console.warn('Feed data is not an array:', feedData);
        setVideos([]);
        return;
      }

      const feedVideos: VideoItem[] = feedData.map((item: any) => {
        const creator = item.creator || item.user || item.host || {};
        let videoUrl = '';
        if (item.content) {
          if (Array.isArray(item.content)) {
            videoUrl = item.content[0] || '';
          } else {
            videoUrl = item.content;
          }
        }
        if (!videoUrl) {
          videoUrl = item.videoUrl || item.contentUrl || item.streamUrl || '';
        }

        const rawProducts = item.products ?? item.productIds ?? item.linkedProducts ?? [];
        const products: Product[] | undefined = Array.isArray(rawProducts)
          ? rawProducts
              .filter((p: any) => p != null)
              .map((p: any) =>
                typeof p === 'object' && (p._id ?? p.id ?? p.name ?? p.productName)
                  ? {
                      id: String(p._id ?? p.id ?? ''),
                      name: p.name ?? p.productName ?? p.title ?? 'Product',
                      price: Number(p.price ?? p.unitPrice) || 0,
                      image: p.image ?? p.productImage ?? p.thumbnail ?? p.images?.[0] ?? '',
                    }
                  : { id: String(p), name: 'Product', price: 0, image: '' }
              )
              .filter((p) => p.id || p.name)
          : undefined;
        const productsFiltered = products?.length ? products : undefined;

        const creatorName = creator.firstName && creator.lastName
          ? `${creator.firstName} ${creator.lastName}`
          : creator.username || creator.firstName || creator.name || 'Creator';

        return {
          id: item._id || item.id || '',
          videoUrl: videoUrl,
          thumbnail: item.thumbnail || item.image || '',
          creator: {
            id: creator._id || creator.id || '',
            name: creatorName,
            avatar: creator.avatar || creator.profilePicture || '',
            verified: creator.verified || false,
            followers: creator.followers || creator.followerCount || 0,
            following: creator.following || creator.followingCount || 0,
            sales: creator.sales || 0,
            posts: creator.posts || 0,
          },
          title: item.title || item.caption || '',
          description: item.description || item.caption || '',
          likeCount: item.likeCount || item.likes || 0,
          commentCount: item.commentCount || item.comments || 0,
          shareCount: item.shareCount || item.shares || 0,
          viewCount: item.viewCount || item.views || 0,
          isLiked: item.isLiked || false,
          isSaved: item.isSaved || false,
          products: productsFiltered,
          isLive: item.isLive || item.status === 'live' || false,
          viewerCount: item.viewerCount || item.viewers?.length || 0,
        };
      });

      const idsToResolve = Array.from(
        new Set(
          feedVideos.flatMap((v) =>
            (v.products ?? []).filter((p) => p.name === 'Product' && p.price === 0 && p.id).map((p) => p.id)
          )
        )
      );
      const productDetailsMap = new Map<string, { name: string; price: number; image: string }>();
      if (idsToResolve.length > 0) {
        const results = await Promise.all(idsToResolve.map((id) => userService.getProductById(id)));
        results.forEach((detail, i) => {
          if (detail) productDetailsMap.set(idsToResolve[i], detail);
        });
      }
      const feedVideosWithResolved = productDetailsMap.size
        ? feedVideos.map((video) => ({
            ...video,
            products: video.products?.map((p) => {
              if (p.name === 'Product' && p.price === 0 && p.id) {
                const resolved = productDetailsMap.get(p.id);
                if (resolved) return { ...p, name: resolved.name, price: resolved.price, image: resolved.image || p.image };
              }
              return p;
            }),
          }))
        : feedVideos;

      setVideos(feedVideosWithResolved);
    } catch (error) {
      console.error('Error fetching feed:', error);
      setVideos([]);
    } finally {
      setIsLoadingFeed(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchFeed();
  }, [fetchFeed]);

  const onRefresh = useCallback(() => {
    fetchFeed(true);
  }, [fetchFeed]);

  // Stop videos when screen loses focus
  useFocusEffect(
    React.useCallback(() => {
      setIsFocused(true);
      return () => {
        setIsFocused(false);
        // Videos will automatically pause because isActive will be false
      };
    }, [])
  );

  const onViewableItemsChanged = useCallback(({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      const index = viewableItems[0].index;
      if (index !== null && index !== currentIndex) {
        setCurrentIndex(index);
        const visibleVideo = videos[index];
        if (visibleVideo?.isLive && visibleVideo.products?.length) {
          setActiveProduct(visibleVideo.products[0]);
        } else {
          setActiveProduct(null);
        }
      }
    }
  }, [videos, currentIndex]);

  const handleLike = useCallback((videoId: string) => {
    Haptics.trigger('impactMedium');
    setVideos((prev) =>
      prev.map((video) =>
        video.id === videoId
          ? {
              ...video,
              isLiked: !video.isLiked,
              likeCount: video.isLiked
                ? video.likeCount - 1
                : video.likeCount + 1,
            }
          : video
      )
    );
  }, []);

  const handleSave = useCallback((videoId: string) => {
    Haptics.trigger('impactLight');
    setVideos((prev) =>
      prev.map((video) =>
        video.id === videoId ? { ...video, isSaved: !video.isSaved } : video
      )
    );
  }, []);

  const handleShare = useCallback((videoId: string) => {
    Haptics.trigger('impactLight');
    // Implement share functionality
  }, []);

  const handleComment = useCallback((videoId: string) => {
    Haptics.trigger('impactLight');
    setActiveVideoId(videoId);
    // Load comments for this video (mock data for now)
    const mockComments: Comment[] = [
      { id: '1', user: 'Sarah M.', message: 'Love this product! 🔥', time: '2m ago', avatar: 'https://i.pravatar.cc/150?img=1' },
      { id: '2', user: 'John D.', message: 'How much is shipping?', time: '5m ago', avatar: 'https://i.pravatar.cc/150?img=2' },
      { id: '3', user: 'Emma L.', message: 'Amazing quality!', time: '8m ago', avatar: 'https://i.pravatar.cc/150?img=3' },
      { id: '4', user: 'Mike T.', message: 'When will this be available?', time: '12m ago', avatar: 'https://i.pravatar.cc/150?img=4' },
      { id: '5', user: 'Lisa K.', message: 'Can I see it from another angle?', time: '15m ago', avatar: 'https://i.pravatar.cc/150?img=5' },
    ];
    setComments(mockComments);
    setShowCommentModal(true);
  }, []);

  const handleAddComment = useCallback((message: string) => {
    if (!activeVideoId) return;
    
    Haptics.trigger('impactLight');
    const newCommentObj: Comment = {
      id: `comment-${Date.now()}`,
      user: 'You', // In production, get from user store
      message,
      time: 'now',
      avatar: undefined,
    };
    
    setComments(prev => [newCommentObj, ...prev]);
    
    // Update video comment count
    setVideos(prev => prev.map(v => 
      v.id === activeVideoId 
        ? { ...v, commentCount: v.commentCount + 1 }
        : v
    ));
  }, [activeVideoId]);

  const handleProductPress = useCallback((product: Product) => {
    setActiveProduct(product);
    setShowProductModal(true);
    Haptics.trigger('impactLight');
  }, []);

  const handleAddToCart = useCallback(() => {
    if (!activeProduct) return;
    addCartItem({
      id: activeProduct.id,
      name: activeProduct.name,
      price: activeProduct.price,
      image: activeProduct.image,
      quantity: 1,
    });
    setShowProductModal(false);
    Haptics.trigger('notificationSuccess');
  }, [activeProduct, addCartItem]);

  const handleBuyNow = useCallback(async () => {
    if (!activeProduct) return;
    try {
      setBuying(true);
      const result = await paymentService.createQuickOrder(activeProduct.id);
      setShowProductModal(false);
      navigation.navigate('Checkout', { orderId: result.orderId });
      Haptics.trigger('notificationSuccess');
    } catch (error: any) {
      Haptics.trigger('notificationError');
      Alert.alert('Error', error?.message || 'Could not create order');
    } finally {
      setBuying(false);
    }
  }, [activeProduct, navigation]);

  const renderVideo = useCallback(({ item, index }: { item: VideoItem; index: number }) => {
    const isActive = index === currentIndex && isFocused;

    return (
      <View style={styles.videoContainer}>
        {/* Video Player */}
        <Video
          source={{ uri: item.videoUrl }}
          style={styles.video}
          resizeMode="cover"
          paused={!isActive}
          repeat
          muted={false}
          poster={item.thumbnail}
        />

        {/* Overlay Gradient */}
        <View style={styles.overlayGradient} />

        {/* Active Product Overlay */}
        {isActive && item.isLive && item.products && item.products.length > 0 && (
          <TouchableOpacity
            style={styles.productOverlay}
            activeOpacity={0.9}
            onPress={() => handleProductPress(item.products![0])}
          >
            <View style={styles.productOverlayImageWrapper}>
              {item.products[0].image ? (
                <Image
                  source={{ uri: item.products[0].image }}
                  style={styles.productOverlayImage}
                  resizeMode="cover"
                />
              ) : (
                <Icon name="cube-outline" size={28} color={colors.neutral.white} />
              )}
            </View>
            <View style={styles.productOverlayInfo}>
              <Text style={styles.productOverlayName} numberOfLines={1}>
                {item.products[0].name}
              </Text>
              <Text style={styles.productOverlayPrice}>${item.products[0].price}</Text>
            </View>
            <View style={[styles.productOverlayCta, !isDark && styles.productOverlayCtaLight]}>
              <Text style={styles.productOverlayCtaText}>View</Text>
            </View>
          </TouchableOpacity>
        )}

        {/* Top Bar */}
        <SafeAreaView style={styles.topBar} edges={['top']}>
          <View style={styles.topBarContent}>
            <View style={styles.topBarRight}>
              {item.isLive && (
                <View style={styles.liveBadge}>
                  <View style={styles.liveDot} />
                  <Text style={styles.liveText}>LIVE</Text>
                </View>
              )}
              {item.viewerCount && (
                <Text style={styles.viewerCount}>
                  {item.viewerCount.toLocaleString()} watching
                </Text>
              )}
              {/* Cart Icon with Badge */}
              <TouchableOpacity
                style={styles.cartIconButton}
                activeOpacity={0.7}
                onPress={() => {
                  Haptics.trigger('impactLight');
                  navigation.navigate('Cart');
                }}
              >
                <Icon name="cart-outline" size={26} color={colors.neutral.white} />
                {cartItemCount > 0 && (
                  <View style={styles.cartBadge}>
                    <Text style={styles.cartBadgeText}>
                      {cartItemCount > 99 ? '99+' : cartItemCount}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>

        {/* Right Action Buttons */}
        <View style={styles.rightActions}>
          <VideoActionButtons
            isLiked={item.isLiked}
            isSaved={item.isSaved}
            likeCount={item.likeCount}
            commentCount={item.commentCount}
            shareCount={item.shareCount}
            onLike={() => handleLike(item.id)}
            onComment={() => handleComment(item.id)}
            onShare={() => handleShare(item.id)}
            onSave={() => handleSave(item.id)}
          />
        </View>

        {/* Bottom Section */}
        <View style={styles.bottomSection}>
          {/* Creator Info - Moved Up */}
          <View style={styles.creatorInfo}>
            <TouchableOpacity
              style={styles.creatorAvatar}
              onPress={() =>
                navigation.navigate('CreatorDetail', {
                  creator: {
                    id: item.creator.id,
                    name: item.creator.name,
                    avatar: item.creator.avatar,
                    verified: item.creator.verified,
                    followers: item.creator.followers ?? 13000,
                    following: item.creator.following ?? 134,
                    sales: item.creator.sales ?? 842,
                    posts: item.creator.posts ?? 214,
                  },
                })
              }
            >
              <Icon name="person-circle" size={48} color={colors.primary[500]} />
            </TouchableOpacity>
            <View style={styles.creatorDetails}>
              <View style={styles.creatorNameRow}>
                <Text style={styles.creatorName}>{item.creator.name}</Text>
                {item.creator.verified && (
                  <Icon name="checkmark-circle" size={18} color={colors.info[500]} />
                )}
              </View>
              <Text style={styles.videoTitle}>{item.title}</Text>
            </View>
          </View>

          {/* Comments Preview */}
          <View style={styles.commentsPreview}>
            <View style={styles.commentItem}>
              <Text style={styles.commentAuthor}>Laura:</Text>
              <Text style={styles.commentText}>
                WOW!!!!! Such a cool live show 🧡
              </Text>
            </View>
          </View>

          {/* Products Section - Horizontal scroll, Web3 modern look */}
          {item.products && item.products.length > 0 && (
            <View style={styles.productsSection}>
              <View style={styles.productsSectionTitleRow}>
                <View style={styles.productsSectionTitleAccent} />
                <Text style={styles.productsSectionTitle}>
                  Products ({item.products.length})
                </Text>
              </View>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.productsScrollContent}
              >
                {item.products.map((product) => (
                  <TouchableOpacity
                    key={product.id}
                    activeOpacity={0.85}
                    onPress={() => {
                      Haptics.trigger('impactLight');
                      navigation.navigate('ProductDetail', {
                        product: {
                          id: product.id,
                          name: product.name,
                          price: product.price,
                          image: product.image,
                          isLive: item.isLive,
                        },
                      });
                    }}
                    style={styles.productCardTouchable}
                  >
                    <LinearGradient
                      colors={['rgba(0,229,255,0.5)', 'rgba(155,100,255,0.4)', 'rgba(0,229,255,0.3)']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.productCardGradient}
                    >
                      <View style={[styles.productCardInner, isDark && styles.productCardInnerDark]}>
                        <View style={styles.productCardImageWrap}>
                          {product.image ? (
                            <Image source={{ uri: product.image }} style={styles.productCardImageImg} />
                          ) : (
                            <View style={styles.productCardImagePlaceholder}>
                              <Icon name="cube-outline" size={28} color={colors.accent.cyan} />
                            </View>
                          )}
                        </View>
                        <View style={styles.productCardInfo}>
                          <Text
                            style={[styles.productCardName, isDark && styles.productCardNameDark]}
                            numberOfLines={2}
                          >
                            {product.name}
                          </Text>
                          <Text style={styles.productCardPrice}>${product.price.toFixed(2)}</Text>
                          {product.size && (
                            <Text style={[styles.productCardSize, isDark && styles.productCardSizeDark]}>
                              {product.size}
                            </Text>
                          )}
                        </View>
                        <View style={styles.productCardArrow}>
                          <Icon name="chevron-forward" size={18} color={colors.accent.cyan} />
                        </View>
                      </View>
                    </LinearGradient>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>
      </View>
    );
  }, [currentIndex, isFocused, isDark, navigation, cartItemCount, handleLike, handleComment, handleShare, handleSave, handleProductPress]);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: isDark ? colors.neutral.black : colors.light.background },
      ]}
    >
      {isLoadingFeed && videos.length === 0 ? (
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading feed...</Text>
        </View>
      ) : videos.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No videos in your feed</Text>
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={videos}
          renderItem={renderVideo}
          keyExtractor={(item) => item.id}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          snapToInterval={height}
          snapToAlignment="start"
          decelerationRate="fast"
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          getItemLayout={(data, index) => ({
            length: height,
            offset: height * index,
            index,
          })}
          removeClippedSubviews={true}
          maxToRenderPerBatch={2}
          updateCellsBatchingPeriod={100}
          initialNumToRender={1}
          windowSize={3}
          disableVirtualization={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.accent.cyan}
            />
          }
        />
      )}

      {/* Product Modal */}
      <ProductModal
        visible={showProductModal}
        onClose={() => setShowProductModal(false)}
        product={activeProduct}
        onAddToCart={handleAddToCart}
        onBuyNow={handleBuyNow}
        buying={buying}
      />

      {/* Comments Modal */}
      <CommentModal
        visible={showCommentModal}
        onClose={() => setShowCommentModal(false)}
        comments={comments}
        onAddComment={handleAddComment}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral.black,
  },
  videoContainer: {
    width,
    height,
    position: 'relative',
  },
  video: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.primary[500],
  },
  overlayGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 300,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  productOverlay: {
    position: 'absolute',
    bottom: 140,
    left: spacing[4],
    right: spacing[4],
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.75)',
    borderRadius: borderRadius.xl,
    padding: spacing[3],
    gap: spacing[3],
  },
  productOverlayImageWrapper: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.lg,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  productOverlayImage: {
    width: '100%',
    height: '100%',
  },
  productOverlayInfo: {
    flex: 1,
  },
  productOverlayName: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  productOverlayPrice: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    opacity: 0.9,
    marginTop: spacing[1],
  },
  productOverlayCta: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    backgroundColor: colors.primary[500],
    borderRadius: borderRadius.full,
  },
  productOverlayCtaLight: {
    backgroundColor: colors.light.buttonPrimary,
  },
  productOverlayCtaText: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  topBarContent: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.error[500],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.full,
    gap: spacing[1],
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: borderRadius.full,
    backgroundColor: colors.neutral.white,
  },
  liveText: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  viewerCount: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
  },
  cartIconButton: {
    padding: spacing[2],
    position: 'relative',
  },
  cartBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: colors.error[500],
    borderRadius: borderRadius.full,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadgeText: {
    ...typography.styles.caption,
    fontSize: 10,
    color: colors.neutral.white,
    fontWeight: '800',
  },
  productsSection: {
    marginTop: spacing[3],
  },
  productsSectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    marginBottom: spacing[3],
  },
  productsSectionTitleAccent: {
    width: 4,
    height: 20,
    borderRadius: 2,
    backgroundColor: colors.accent.cyan,
  },
  productsSectionTitle: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  productsScrollContent: {
    paddingRight: spacing[4],
  },
  productCardTouchable: {
    width: 200,
    minWidth: 200,
    marginRight: spacing[3],
  },
  productCardGradient: {
    borderRadius: 20,
    padding: 2,
    overflow: 'hidden',
    ...shadows.lg,
  },
  productCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3],
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.92)',
    overflow: 'hidden',
  },
  productCardInnerDark: {
    backgroundColor: 'rgba(10,10,20,0.85)',
  },
  productCardImageWrap: {
    width: 56,
    height: 56,
    borderRadius: 14,
    overflow: 'hidden',
    marginRight: spacing[3],
    backgroundColor: 'rgba(0,229,255,0.08)',
  },
  productCardImageImg: {
    width: '100%',
    height: '100%',
  },
  productCardImagePlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  productCardInfo: {
    flex: 1,
    minWidth: 0,
  },
  productCardName: {
    ...typography.styles.bodySmall,
    fontWeight: '700',
    color: colors.neutral[900],
    marginBottom: 4,
  },
  productCardNameDark: {
    color: colors.neutral.white,
  },
  productCardPrice: {
    ...typography.styles.body,
    color: colors.accent.cyan,
    fontWeight: '800',
    marginBottom: 2,
    letterSpacing: 0.3,
  },
  productCardSize: {
    ...typography.styles.caption,
    fontSize: 11,
    color: colors.neutral[600],
  },
  productCardSizeDark: {
    color: colors.neutral[400],
  },
  productCardArrow: {
    opacity: 0.9,
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  rightActions: {
    position: 'absolute',
    right: spacing[4],
    bottom: 200,
    alignItems: 'center',
    gap: spacing[4],
    zIndex: 10,
  },
  bottomSection: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing[4],
    paddingBottom: 100,
    zIndex: 10,
  },
  creatorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing[3],
  },
  creatorAvatar: {
    width: 48,
    height: 48,
    padding: 2,
    borderRadius: borderRadius.full,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[3],
  },
  creatorDetails: {
    flex: 1,
  },
  creatorNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
  },
  creatorName: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '600',
  },
  videoTitle: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    marginTop: spacing[1],
  },
  commentsPreview: {
    marginBottom: spacing[3],
    maxHeight: 100,
  },
  commentItem: {
    flexDirection: 'row',
    marginBottom: spacing[2],
  },
  commentAuthor: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    fontWeight: '600',
    marginRight: spacing[1],
  },
  commentText: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    flex: 1,
  },
  commentInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    marginBottom: spacing[3],
  },
  commentInputText: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    opacity: 0.7,
  },
  productBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: borderRadius.lg,
    padding: spacing[3],
    marginTop: spacing[3],
    ...shadows.lg,
  },
  productImageContainer: {
    width: 60,
    height: 60,
    borderRadius: borderRadius.base,
    backgroundColor: colors.neutral[100],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[3],
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    ...typography.styles.body,
    color: colors.neutral[900],
    fontWeight: '600',
    marginBottom: spacing[1],
  },
  productSize: {
    ...typography.styles.caption,
    color: colors.neutral[600],
    marginBottom: spacing[1],
  },
  productPrice: {
    ...typography.styles.h6,
    color: colors.primary[500],
    fontWeight: '700',
  },
  productIndicator: {
    width: 12,
    height: 12,
    borderRadius: borderRadius.full,
    backgroundColor: colors.error[500],
    marginLeft: spacing[2],
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[4],
  },
  modalContent: {
    width: '100%',
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.xl,
    padding: spacing[4],
    ...shadows.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[3],
  },
  modalTitle: {
    ...typography.styles.h6,
    color: colors.neutral.black,
    fontWeight: '800',
  },
  modalClose: {
    padding: spacing[1],
  },
  modalProductRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    marginBottom: spacing[4],
  },
  modalImageWrapper: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.neutral[100],
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  modalImage: {
    width: '100%',
    height: '100%',
  },
  modalInfo: {
    flex: 1,
    gap: spacing[1],
  },
  modalName: {
    ...typography.styles.body,
    color: colors.neutral.black,
    fontWeight: '700',
  },
  modalPrice: {
    ...typography.styles.h6,
    color: colors.primary[500],
    fontWeight: '800',
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  cartButton: {
    flex: 1,
    backgroundColor: colors.neutral[900],
    paddingVertical: spacing[3],
    borderRadius: borderRadius.full,
    alignItems: 'center',
  },
  cartButtonText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  buyNowButton: {
    flex: 1,
    backgroundColor: colors.primary[500],
    paddingVertical: spacing[3],
    borderRadius: borderRadius.full,
    alignItems: 'center',
  },
  buyNowButtonLight: {
    backgroundColor: colors.light.buttonPrimary,
  },
  buyNowButtonText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '800',
  },
  // Comments Modal Styles
  commentModalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  commentModalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  commentModalContent: {
    height: height * 0.7,
    borderTopLeftRadius: borderRadius['2xl'],
    borderTopRightRadius: borderRadius['2xl'],
    ...shadows.xl,
  },
  commentModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing[4],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.neutral[200],
  },
  commentModalTitle: {
    ...typography.styles.h5,
    fontWeight: '700',
  },
  commentModalClose: {
    padding: spacing[1],
  },
  commentsList: {
    flex: 1,
  },
  commentsListContent: {
    padding: spacing[4],
    paddingBottom: spacing[2],
  },
  commentRow: {
    flexDirection: 'row',
    marginBottom: spacing[4],
  },
  commentAvatar: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    marginRight: spacing[3],
  },
  commentAvatarPlaceholder: {
    backgroundColor: colors.neutral[200],
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentContent: {
    flex: 1,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing[1],
    gap: spacing[2],
  },
  commentUserName: {
    ...typography.styles.body,
    fontWeight: '700',
    fontSize: 14,
  },
  commentTime: {
    ...typography.styles.caption,
    fontSize: 11,
  },
  commentMessage: {
    ...typography.styles.body,
    fontSize: 14,
    lineHeight: 20,
  },
  noCommentsContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[10],
  },
  noCommentsText: {
    ...typography.styles.h6,
    marginTop: spacing[3],
    fontWeight: '600',
  },
  noCommentsSubtext: {
    ...typography.styles.bodySmall,
    marginTop: spacing[1],
  },
  commentInputContainer: {
    padding: spacing[4],
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingBottom: spacing[6],
  },
  commentInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    gap: spacing[2],
  },
  commentInputField: {
    flex: 1,
    ...typography.styles.body,
    fontSize: 14,
    maxHeight: 100,
    paddingVertical: spacing[1],
  },
  commentSendButton: {
    padding: spacing[2],
  },
  commentSendButtonDisabled: {
    opacity: 0.5,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[10],
  },
  loadingText: {
    ...typography.styles.body,
    color: colors.neutral[400],
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[10],
  },
  emptyText: {
    ...typography.styles.body,
    color: colors.neutral[400],
    textAlign: 'center',
  },
});