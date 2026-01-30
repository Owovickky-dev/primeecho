/**
 * Explore Screen - Web3-style Pinterest / live shopping grid
 */
import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  Animated,
  Dimensions,
  FlatList,
} from 'react-native';
import { useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import MasonryList from '@react-native-seoul/masonry-list';
import Video from 'react-native-video';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import * as Haptics from 'react-native-haptic-feedback';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { streamService, userService, type LiveStream } from '../../services';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - spacing[7]) / 2;

interface ProductItem {
  id: string;
  name: string;
  brand: string;
  price: number;
  image: string;
  videoUrl?: string; // For live streaming videos
  isLive: boolean;
  viewers?: number;
  category: 'fashion' | 'tech' | 'beauty' | 'home' | 'food';
  isPremium?: boolean;
  isUnlocked?: boolean;
  seller?: {
    id: string;
    name: string;
    avatar?: string;
    verified?: boolean;
    rating?: number;
    ratingCount?: number;
  };
  nextLiveDate?: string;
  products?: Array<{
    id: string;
    name: string;
    image: string;
    price: number;
  }>;
}

const categories = [
  { id: 'all', name: 'All', icon: 'grid-outline' },
  { id: 'live', name: 'Live Only', icon: 'radio-outline' },
  { id: 'fashion', name: 'Fashion', icon: 'shirt-outline' },
  { id: 'tech', name: 'Tech', icon: 'hardware-chip-outline' },
  { id: 'beauty', name: 'Beauty', icon: 'sparkles-outline' },
  { id: 'home', name: 'Home', icon: 'home-outline' },
  { id: 'food', name: 'Food', icon: 'restaurant-outline' },
];



export const ExploreScreen: React.FC = () => {
  const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [items, setItems] = useState<ProductItem[]>([]);
  const [currentVideoIndex, setCurrentVideoIndex] = useState<number | null>(null);
  const [isLoadingStreams, setIsLoadingStreams] = useState(false);
  const [followInProgress, setFollowInProgress] = useState<Set<string>>(new Set());
  const [followedIds, setFollowedIds] = useState<Set<string>>(new Set());
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Fetch livestreams for Explore; when "Live Only" selected fetch live streams, else fetch all
  useEffect(() => {
    const fetchLivestreams = async () => {
      try {
        setIsLoadingStreams(true);
        const streams =
          selectedCategory === 'live'
            ? await streamService.getLiveStreams()
            : await streamService.getMyStreams();
        const toStr = (v: any): string =>
          v == null ? '' : typeof v === 'string' ? v : typeof v === 'object' && v?.toString ? String(v) : String(v);
        const toNum = (v: any): number => (typeof v === 'number' && !Number.isNaN(v) ? v : Array.isArray(v) ? v.length : 0);

        const streamItems: ProductItem[] = streams.map((stream: LiveStream) => {
          let category: 'fashion' | 'tech' | 'beauty' | 'home' | 'food' = 'fashion';
          if (stream.tags && stream.tags.length > 0) {
            const tagsLower = stream.tags.map(t => (typeof t === 'string' ? t : '').toLowerCase());
            if (tagsLower.some(t => ['tech', 'technology', 'electronics'].includes(t))) {
              category = 'tech';
            } else if (tagsLower.some(t => ['beauty', 'skincare', 'makeup'].includes(t))) {
              category = 'beauty';
            } else if (tagsLower.some(t => ['home', 'furniture', 'decoration'].includes(t))) {
              category = 'home';
            } else if (tagsLower.some(t => ['food', 'cooking', 'recipe'].includes(t))) {
              category = 'food';
            }
          }

          let nextLiveDate: string | undefined;
          if (stream.scheduledAt) {
            try {
              const date = new Date(stream.scheduledAt);
              nextLiveDate = date.toLocaleDateString('en-US', {
                day: 'numeric',
                month: 'long',
                hour: '2-digit',
                minute: '2-digit',
              }).toUpperCase();
            } catch (e) {}
          }

          const rawHost = stream.host;
          const hostObj = typeof rawHost === 'object' && rawHost !== null ? rawHost : stream.hostProfile;
          const hostId = toStr(
            (typeof rawHost === 'object' && rawHost !== null && (rawHost as any)._id) ||
            (typeof rawHost === 'object' && rawHost !== null && (rawHost as any).id) ||
            (typeof rawHost === 'string' && rawHost) ||
            stream.creatorId ||
            hostObj?._id ||
            hostObj?.id ||
            ''
          );
          const hostName =
            toStr(stream.hostName ?? stream.creatorName) ||
            (hostObj && [hostObj.firstName, hostObj.lastName].filter(Boolean).join(' ')) ||
            toStr(hostObj?.username ?? stream.hostUsername ?? stream.creatorUsername) ||
            '';
          const hostAvatarRaw = stream.hostAvatar ?? stream.creatorAvatar ?? hostObj?.avatar;
          const hostAvatar = typeof hostAvatarRaw === 'string' ? hostAvatarRaw : undefined;

          const streamId = toStr(stream.id ?? stream.streamId ?? stream._id) || `stream-${Date.now()}`;
          const streamTitle = toStr(stream.title);
          const thumbnail = toStr(stream.thumbnail);
          const streamUrl = stream.status === 'live' ? toStr(stream.streamUrl) || undefined : undefined;
          const viewerCount = typeof stream.viewerCount === 'number' ? stream.viewerCount : toNum(stream.viewers);

          return {
            id: streamId,
            name: streamTitle || 'Live',
            brand: hostName || hostId || 'Unknown Creator',
            price: 0,
            image: thumbnail || 'https://via.placeholder.com/400',
            videoUrl: streamUrl,
            isLive: stream.status === 'live',
            viewers: viewerCount,
            category,
            isPremium: false,
            seller: {
              id: hostId,
              name: hostName || hostId || 'Creator',
              avatar: hostAvatar,
              verified: false,
            },
            nextLiveDate,
          };
        });
        setItems(streamItems);
      } catch (error) {
        console.error('Error fetching livestreams from API:', error);
        setItems([]);
      } finally {
        setIsLoadingStreams(false);
      }
    };

    fetchLivestreams();
  }, [selectedCategory]);

  const handleCategorySelect = (categoryId: string) => {
    Haptics.trigger('impactLight');
    setSelectedCategory(categoryId);
  };

  const filteredItems = items.filter((item) => {
    // Handle "Live Only" filter
    if (selectedCategory === 'live') {
      if (!item.isLive) return false;
    } else if (selectedCategory !== 'all') {
      // Regular category filter
      if (item.category !== selectedCategory) return false;
    }
    
    const q = searchQuery.trim().toLowerCase();
    const nameStr = typeof item.name === 'string' ? item.name : '';
    const brandStr = typeof item.brand === 'string' ? item.brand : '';
    const matchSearch =
      q.length === 0 ||
      nameStr.toLowerCase().includes(q) ||
      brandStr.toLowerCase().includes(q);
    return matchSearch;
  });

  const handleLoadMore = () => {
    // Load more streams from API if pagination is implemented
    // For now, this is a placeholder for future pagination support
    // TODO: Implement pagination when API supports it
  };

  // Viewability config for video playback
  const viewabilityConfig = useMemo(() => ({
    itemVisiblePercentThreshold: 50,
    minimumViewTime: 300,
    waitForInteraction: false,
  }), []);

  // Handle viewable items changed for video playback
  const onViewableItemsChanged = useCallback(({ viewableItems }: any) => {
    if (selectedCategory === 'live') {
      if (viewableItems.length > 0) {
        const visibleItem = viewableItems[0];
        if (visibleItem.item && visibleItem.item.isLive && visibleItem.item.videoUrl) {
          const index = visibleItem.index;
          setCurrentVideoIndex(index);
        } else {
          setCurrentVideoIndex(null);
        }
      } else {
        // No items visible, pause all videos
        setCurrentVideoIndex(null);
      }
    }
  }, [selectedCategory]);

  // Reset video index when category changes
  useEffect(() => {
    setCurrentVideoIndex(null);
  }, [selectedCategory]);

  const handleFollowCreator = async (sellerId: string, e?: any) => {
    if (e) e.stopPropagation();
    if (!sellerId || followInProgress.has(sellerId)) return;
    Haptics.trigger('impactLight');
    setFollowInProgress((prev) => new Set(prev).add(sellerId));
    try {
      const isCurrentlyFollowing = followedIds.has(sellerId);
      if (isCurrentlyFollowing) {
        await userService.unfollowUser(sellerId);
        setFollowedIds((prev) => {
          const next = new Set(prev);
          next.delete(sellerId);
          return next;
        });
      } else {
        await userService.followUser(sellerId);
        setFollowedIds((prev) => new Set(prev).add(sellerId));
      }
    } catch (err) {
      console.error('Follow error:', err);
    } finally {
      setFollowInProgress((prev) => {
        const next = new Set(prev);
        next.delete(sellerId);
        return next;
      });
    }
  };

  const handleViewCreatorProfile = (item: ProductItem, e?: any) => {
    if (e) e.stopPropagation();
    if (!item.seller?.id) return;
    Haptics.trigger('impactLight');
    navigation.navigate('CreatorDetail', {
      creator: {
        id: item.seller.id,
        name: item.seller.name || 'Creator',
        avatar: item.seller.avatar,
      },
    });
  };

  const handlePressItem = (item: ProductItem) => {
    // Handle premium content - navigate to detail screen
    if (item.isPremium) {
      Haptics.trigger('impactMedium');
      navigation.navigate('PremiumContentDetail', {
        contentId: item.id,
      });
      return;
    }

    if (item.isLive) {
      navigation.navigate('LivePlayer', {
        streamId: item.id,
        videoUrl: item.videoUrl,
        product: {
          id: item.id,
          name: item.name,
          price: item.price,
          image: item.image,
          description: item.brand,
          isLive: item.isLive,
        },
        hostId: item.seller?.id,
        hostName: item.seller?.name,
        hostAvatar: item.seller?.avatar,
      });
      return;
    }

    navigation.navigate('ProductDetail', {
      product: {
        id: item.id,
        name: item.name,
        price: item.price,
        image: item.image,
        description: item.brand,
        isLive: item.isLive,
      },
    });
  };

  const renderCard = ({ item, i }: { item: ProductItem; i: number }) => {
    const isTall = i % 3 === 0;
    const isLiveOnlyMode = selectedCategory === 'live';

    // Special rendering for live items when in "Live Only" mode
    if (item.isLive && isLiveOnlyMode) {
      // Use the index passed from FlatList
      const isVideoActive = currentVideoIndex === i && !!item.videoUrl;
      
      return (
        <View style={styles.liveCardContainer}>
          <TouchableOpacity
            style={styles.liveCard}
            activeOpacity={1}
            onPress={() => handlePressItem(item)}
          >
            {/* Full Screen Video/Image Background */}
            {item.videoUrl ? (
              <Video
                source={{ uri: item.videoUrl }}
                style={styles.liveCardImage}
                resizeMode="cover"
                paused={!isVideoActive}
                repeat
                muted={false}
                poster={item.image}
                ignoreSilentSwitch="ignore"
              />
            ) : (
              <Image source={{ uri: item.image }} style={styles.liveCardImage} />
            )}
            <View style={styles.liveCardOverlay} />
            
            {/* Seller Info Overlay - Tappable to view profile */}
            {item.seller && (
              <TouchableOpacity
                style={styles.liveSellerOverlay}
                activeOpacity={1}
                onPress={(e) => handleViewCreatorProfile(item, e)}
              >
                <View style={styles.sellerProfileContainer}>
                  <View style={styles.sellerProfileIcon}>
                    <View style={styles.sellerProfileIconInner}>
                      {item.seller.avatar && typeof item.seller.avatar === 'string' ? (
                        <Image source={{ uri: item.seller.avatar }} style={styles.sellerProfileImage} />
                      ) : (
                        <Icon name="diamond-outline" size={24} color={colors.neutral.white} />
                      )}
                    </View>
                  </View>
                  <View style={styles.sellerInfoOverlay}>
                    <View style={styles.sellerNameRowOverlay}>
                      <Text style={styles.sellerNameOverlay}>{typeof item.seller.name === 'string' ? item.seller.name : 'Creator'}</Text>
                      {item.seller.verified && (
                        <Icon
                          name="checkmark-circle"
                          size={14}
                          color={colors.neutral.white}
                          style={styles.verifiedIconOverlay}
                        />
                      )}
                    </View>
                    {item.seller.rating && (
                      <View style={styles.sellerRatingRowOverlay}>
                        <Icon name="star" size={12} color={colors.warning[500]} />
                        <Text style={styles.sellerRatingOverlay}>
                          {item.seller.rating.toFixed(1)} ({item.seller.ratingCount?.toLocaleString()})
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            )}

            {/* Next Live Date - Above Buttons */}
            {typeof item.nextLiveDate === 'string' && item.nextLiveDate && (
              <View style={styles.nextLiveOverlay}>
                <Text style={styles.nextLiveTextOverlay}>NEXT LIVE • {item.nextLiveDate}</Text>
              </View>
            )}

            {/* Action Buttons - Bottom */}
            <View style={styles.liveCardActionsOverlay}>
              {item.seller?.id && (
                <TouchableOpacity
                  style={styles.followButtonOverlay}
                  activeOpacity={0.8}
                  onPress={(e) => handleFollowCreator(item.seller!.id, e)}
                  disabled={followInProgress.has(item.seller.id)}
                >
                  <Text style={styles.followButtonText}>
                    {followInProgress.has(item.seller.id)
                      ? '...'
                      : followedIds.has(item.seller.id)
                        ? 'Following'
                        : 'Follow'}
                  </Text>
                </TouchableOpacity>
              )}
              {item.seller?.id && (
                <TouchableOpacity
                  style={styles.viewStoreButtonOverlay}
                  activeOpacity={0.8}
                  onPress={(e) => handleViewCreatorProfile(item, e)}
                >
                  <Text style={styles.viewStoreButtonText}>View Store</Text>
                </TouchableOpacity>
              )}
            </View>
          </TouchableOpacity>
        </View>
      );
    }

    // Regular card rendering for non-live or when not in live-only mode
    return (
      <TouchableOpacity
        style={[
          styles.productCard,
          isDark
            ? {
                backgroundColor: 'rgba(255,255,255,0.05)',
                borderColor: 'rgba(255,255,255,0.08)',
              }
            : {
                backgroundColor: colors.neutral.white,
                borderColor: colors.neutral[200],
              },
        ]}
        activeOpacity={0.92}
        onPress={() => handlePressItem(item)}
      >
        <View
          style={[
            styles.productImageWrapper,
            isTall && styles.productImageWrapperTall,
            item.isLive && styles.productImageLiveBorder,
          ]}
        >
          <Image source={{ uri: item.image }} style={styles.productImage} />
          <View style={styles.imageOverlay} />
          {item.isLive && (
            <View style={styles.liveBadgeCard}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>LIVE</Text>
              {typeof item.viewers === 'number' && (
                <Text style={styles.liveViewers}>{item.viewers.toLocaleString()} watching</Text>
              )}
            </View>
          )}
          {item.isPremium && !item.isUnlocked && (
            <View style={styles.premiumBadgeCard}>
              <Icon name="lock-closed" size={14} color={colors.neutral.white} />
              <Text style={styles.premiumText}>PREMIUM</Text>
              <Text style={styles.premiumPrice}>${item.price.toFixed(2)}</Text>
            </View>
          )}
          {item.isPremium && item.isUnlocked && (
            <View style={styles.unlockedBadgeCard}>
              <Icon name="checkmark-circle" size={14} color={colors.success[500]} />
              <Text style={styles.unlockedText}>UNLOCKED</Text>
            </View>
          )}
        </View>
        <View style={styles.productInfo}>
          <View style={styles.productTitleRow}>
            <Text
              style={[
                styles.productName,
                !isDark && { color: colors.neutral.black },
              ]}
              numberOfLines={1}
            >
              {typeof item.name === 'string' ? item.name : ''}
            </Text>
            <Icon
              name="checkmark-circle"
              size={14}
              color={colors.success[500]}
              style={styles.verifiedIcon}
            />
          </View>
          <Text
            style={[
              styles.productSubtitle,
              !isDark && { color: colors.neutral[600] },
            ]}
            numberOfLines={2}
          >
            {item.isLive
              ? 'Live creator drop focused on simplicity & usability.'
              : 'Curated drop with a focus on clean design and everyday utility.'}
          </Text>

          <View style={styles.cardFooterRow}>
            <View style={styles.cardStatRow}>
              <Icon name="eye-outline" size={14} color={colors.neutral[400]} />
              <Text
                style={[
                  styles.cardStatText,
                  !isDark && { color: colors.neutral[500] },
                ]}
              >
                {(typeof item.viewers === 'number' ? item.viewers : 312).toLocaleString()}
              </Text>
            </View>
            <View style={styles.cardStatRow}>
              <Icon name="bag-outline" size={14} color={colors.neutral[400]} />
              <Text
                style={[
                  styles.cardStatText,
                  !isDark && { color: colors.neutral[500] },
                ]}
              >
                48
              </Text>
            </View>
            <View style={{ flex: 1 }} />
            <View
              style={[
                styles.cardCta,
                isDark
                  ? { backgroundColor: colors.neutral.white }
                  : { backgroundColor: colors.neutral.black },
              ]}
            >
              <Text
                style={[
                  styles.cardCtaText,
                  isDark
                    ? { color: colors.neutral.black }
                    : { color: colors.neutral.white },
                ]}
              >
                {item.isPremium && !item.isUnlocked ? 'Unlock' : item.isLive ? 'Join' : 'View'}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: isDark ? colors.neutral.black : colors.neutral.white }]}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <Animated.View
          style={[
            styles.header,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={styles.headerContent}>
            <View>
              <Text style={[styles.eyebrow, { color: isDark ? colors.neutral[500] : colors.neutral[500] }]}>
                Live commerce
              </Text>
              <Text
                style={[
                  styles.headerTitle,
                  { color: isDark ? colors.neutral.white : colors.neutral.black },
                ]}
              >
                Explore drops
              </Text>
            </View>
            <View style={styles.headerActions}>
              <TouchableOpacity style={styles.filterButton} activeOpacity={0.8}>
                <Icon name="sparkles-outline" size={20} color={isDark ? colors.neutral.white : colors.neutral.black} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.cartButton, { backgroundColor: isDark ? colors.primary[500] : colors.light.buttonPrimary }]}
                activeOpacity={0.85}
                onPress={() => navigation.navigate('Cart')}
              >
                <Icon name="cart-outline" size={18} color={colors.neutral.white} />
            </TouchableOpacity>
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoriesContainer}
          >
            {categories.map((category) => (
              <TouchableOpacity
                key={category.id}
                style={[
                  styles.categoryChip,
                  {
                    backgroundColor: selectedCategory === category.id
                      ? (isDark ? colors.primary[500] : colors.light.buttonPrimary)
                      : (isDark ? 'rgba(255,255,255,0.05)' : colors.neutral[100]),
                    borderColor: selectedCategory === category.id
                      ? (isDark ? colors.primary[500] : colors.light.buttonPrimary)
                      : (isDark ? colors.neutral[200] : colors.light.border),
                  },
                ]}
                onPress={() => handleCategorySelect(category.id)}
                activeOpacity={0.8}
                  >
                    <Icon
                      name={category.icon}
                  size={16}
                  color={selectedCategory === category.id 
                    ? colors.neutral.white 
                    : (isDark ? colors.neutral[400] : colors.neutral[600])}
                      style={styles.categoryIcon}
                    />
                <Text
                  style={[
                    selectedCategory === category.id ? styles.categoryTextActive : styles.categoryText,
                    { color: selectedCategory === category.id 
                      ? colors.neutral.white 
                      : (isDark ? colors.neutral[400] : colors.neutral[600]) }
                  ]}
                >
                  {category.name}
                    </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Search bar */}
          <View style={[
            styles.searchContainer,
            { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : colors.neutral[100] }
          ]}>
            <Icon
              name="search-outline"
              size={18}
              color={isDark ? colors.neutral[400] : colors.neutral[500]}
              style={styles.searchIcon}
            />
            <TextInput
              placeholder="Search products, brands…"
              placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[500]}
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={[
                styles.searchInput,
                { color: isDark ? colors.neutral.white : colors.neutral.black },
              ]}
            />
          </View>
        </Animated.View>

        {selectedCategory === 'live' ? (
          <FlatList
            ref={flatListRef}
            data={filteredItems}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.scrollContent, styles.liveScrollContent]}
            onViewableItemsChanged={onViewableItemsChanged}
            viewabilityConfig={viewabilityConfig}
            ListHeaderComponent={
              <View style={styles.sectionHeader}>
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: isDark ? colors.neutral.white : colors.neutral.black },
                  ]}
                >
                  Live Now
                </Text>
                <Text
                  style={[
                    styles.subTitle,
                    { color: isDark ? colors.neutral[500] : colors.neutral[600] },
                  ]}
                >
                  Tap to join live sessions
                </Text>
              </View>
            }
            renderItem={({ item, index }) => {
              // Adjust index to account for header (if needed)
              return renderCard({ item, i: index });
            }}
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.3}
            removeClippedSubviews={true}
            maxToRenderPerBatch={3}
            windowSize={5}
            initialNumToRender={2}
          />
        ) : (
          <MasonryList
            data={filteredItems as ProductItem[]}
            keyExtractor={(item: ProductItem) => item.id}
            numColumns={2}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.3}
            ListHeaderComponent={
              <>
                <View style={styles.sectionHeader}>
                  <Text
                    style={[
                      styles.sectionTitle,
                      { color: isDark ? colors.neutral.white : colors.neutral.black },
                    ]}
                  >
                    Live & trending
                  </Text>
                  <Text
                    style={[
                      styles.subTitle,
                      { color: isDark ? colors.neutral[500] : colors.neutral[600] },
                    ]}
                  >
                    Tap live cards to join, others to view product
                  </Text>
                </View>
              </>
            }
            renderItem={({ item, i }) => renderCard({ item: item as ProductItem, i })}
          />
        )}
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral.black,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    paddingTop: spacing[3],
    paddingBottom: spacing[2],
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    marginBottom: spacing[4],
  },
  headerTitle: {
    ...typography.styles.h4,
    color: colors.neutral.white,
    fontWeight: '800',
  },
  eyebrow: {
    ...typography.styles.caption,
    color: colors.neutral[500],
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  filterButton: {
    padding: spacing[2],
  },
  cartButton: {
    padding: spacing[2],
    backgroundColor: colors.primary[500],
    borderRadius: borderRadius.full,
  },
  categoriesContainer: {
    paddingHorizontal: spacing[4],
    gap: spacing[2],
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing[4],
    marginTop: spacing[3],
    marginBottom: spacing[4],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  searchIcon: {
    marginRight: spacing[2],
  },
  searchInput: {
    flex: 1,
    ...typography.styles.bodySmall,
  },
  categoryItem: {
    marginRight: spacing[2],
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    ...shadows.sm,
  },
  categoryChipActive: {
    backgroundColor: colors.primary[500],
    borderColor: colors.primary[500],
  },
  categoryIcon: {
    marginRight: spacing[2],
  },
  categoryText: {
    ...typography.styles.bodySmall,
    color: colors.neutral[400],
    fontWeight: '600',
  },
  categoryTextActive: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing[10],
    paddingHorizontal: spacing[3],
  },
  liveScrollContent: {
    paddingHorizontal: spacing[4],
  },
  heroCard: {
    marginHorizontal: spacing[4],
    marginBottom: spacing[5],
    borderRadius: borderRadius['2xl'],
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    ...shadows.lg,
  },
  heroGlow: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(120,150,255,0.15)',
  },
  heroContent: {
    padding: spacing[5],
    gap: spacing[2],
  },
  heroEyebrow: {
    ...typography.styles.caption,
    color: colors.neutral[400],
    letterSpacing: 1,
  },
  heroTitle: {
    ...typography.styles.h4,
    color: colors.neutral.white,
    fontWeight: '900',
  },
  heroSubtitle: {
    ...typography.styles.body,
    color: colors.neutral[300],
  },
  heroActions: {
    flexDirection: 'row',
    gap: spacing[2],
    marginTop: spacing[2],
  },
  heroButtonPrimary: {
    flex: 1,
    backgroundColor: colors.primary[500],
    paddingVertical: spacing[3],
    borderRadius: borderRadius.full,
    alignItems: 'center',
  },
  heroButtonPrimaryText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '800',
  },
  heroButtonGhost: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
    paddingVertical: spacing[3],
    borderRadius: borderRadius.full,
    alignItems: 'center',
  },
  heroButtonGhostText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  sectionHeader: {
    paddingHorizontal: spacing[4],
    marginBottom: spacing[3],
    flexDirection: 'column',
    gap: spacing[1],
  },
  sectionTitle: {
    ...typography.styles.h6,
    color: colors.neutral.white,
    fontWeight: '800',
  },
  subTitle: {
    ...typography.styles.bodySmall,
    color: colors.neutral[500],
  },
  productCard: {
    width: CARD_WIDTH,
    borderRadius: borderRadius['2xl'],
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    ...shadows.md,
    overflow: 'hidden',
    marginBottom: spacing[3],
  },
  productImageWrapper: {
    height: 210,
    backgroundColor: colors.neutral[100],
  },
  productImageWrapperTall: {
    height: 260,
  },
  productImageLiveBorder: {
    borderWidth: 2,
    borderColor: colors.primary[500],
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  liveBadgeCard: {
    position: 'absolute',
    top: spacing[2],
    left: spacing[2],
    backgroundColor: colors.error[500],
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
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
  liveViewers: {
    ...typography.styles.caption,
    color: colors.neutral.white,
  },
  productInfo: {
    padding: spacing[3],
    gap: spacing[2],
  },
  productName: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  productTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  verifiedIcon: {
    marginLeft: spacing[1],
  },
  productSubtitle: {
    ...typography.styles.bodySmall,
    color: colors.neutral[400],
    marginTop: 2,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.full,
  },
  pillText: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  cardFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing[2],
  },
  cardStatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    marginRight: spacing[2],
  },
  cardStatText: {
    ...typography.styles.caption,
    color: colors.neutral[400],
  },
  cardCta: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.full,
    backgroundColor: colors.neutral.white,
  },
  cardCtaText: {
    ...typography.styles.caption,
    color: colors.neutral.black,
    fontWeight: '700',
  },
  premiumBadgeCard: {
    position: 'absolute',
    top: spacing[2],
    right: spacing[2],
    backgroundColor: colors.warning[500],
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
  },
  premiumText: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  premiumPrice: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    fontWeight: '800',
  },
  unlockedBadgeCard: {
    position: 'absolute',
    top: spacing[2],
    right: spacing[2],
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
  },
  unlockedText: {
    ...typography.styles.caption,
    color: colors.success[500],
    fontWeight: '700',
  },
  // Live Card Styles (for Live Only mode) - Matching exact design
  liveCardContainer: {
    width: '100%',
    marginBottom: spacing[4],
    borderRadius: borderRadius['2xl'],
    overflow: 'hidden',
  },
  liveCard: {
    width: '100%',
    height: Dimensions.get('window').height * 0.7,
    minHeight: 600,
    position: 'relative',
    borderRadius: borderRadius['2xl'],
    overflow: 'hidden',
  },
  liveCardImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  liveCardOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  // Seller Info Overlay - Top Left
  liveSellerOverlay: {
    position: 'absolute',
    top: spacing[4],
    left: spacing[4],
    zIndex: 10,
  },
  sellerProfileContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  sellerProfileIcon: {
    width: 50,
    height: 50,
    borderRadius: borderRadius.full,
    borderWidth: 3,
    borderColor: colors.neutral.white,
    backgroundColor: '#DC2626',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sellerProfileIconInner: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sellerProfileImage: {
    width: '100%',
    height: '100%',
  },
  sellerInfoOverlay: {
    flexDirection: 'column',
    gap: spacing[1],
  },
  sellerNameRowOverlay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
  },
  sellerNameOverlay: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '700',
    fontSize: 15,
  },
  verifiedIconOverlay: {
    marginLeft: spacing[1],
  },
  sellerRatingRowOverlay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
  },
  sellerRatingOverlay: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    fontSize: 12,
  },
  // Next Live Overlay - Above Buttons
  nextLiveOverlay: {
    position: 'absolute',
    bottom: 80,
    left: spacing[4],
    right: spacing[4],
    zIndex: 10,
  },
  nextLiveTextOverlay: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '700',
    fontSize: 14,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  // Action Buttons - Bottom
  liveCardActionsOverlay: {
    position: 'absolute',
    bottom: spacing[4],
    left: spacing[4],
    right: spacing[4],
    flexDirection: 'row',
    gap: spacing[3],
    zIndex: 10,
  },
  followButtonOverlay: {
    flex: 1,
    backgroundColor: colors.neutral.white,
    paddingVertical: spacing[3],
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
  },
  followButtonText: {
    ...typography.styles.body,
    color: colors.neutral.black,
    fontWeight: '700',
    fontSize: 15,
  },
  viewStoreButtonOverlay: {
    flex: 1,
    backgroundColor: colors.neutral.black,
    paddingVertical: spacing[3],
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    ...shadows.md,
  },
  viewStoreButtonText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '700',
    fontSize: 15,
  },
});


