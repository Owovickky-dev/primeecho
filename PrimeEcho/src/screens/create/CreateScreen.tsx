/**
 * Create Screen - Post products, content, and go live
 * Content creation hub with multiple posting options
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  useColorScheme,
  Image,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'react-native-linear-gradient';
// @ts-ignore - react-native-vector-icons doesn't have types
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import * as Haptics from 'react-native-haptic-feedback';
import { useUserStore, userService } from '../../services';

/** Product from GET /user/products */
interface MyProduct {
  _id?: string;
  id?: string;
  name: string;
  description?: string;
  price?: number;
  originalPrice?: number;
  images?: string[];
  category?: string;
  tags?: string[];
  featured?: boolean;
  stock?: number;
  clickCount?: number;
  purchaseCount?: number;
  rating?: number;
  totalRatings?: number;
  averageRating?: number;
  reviewCount?: number;
}

interface CreateOption {
  id: string;
  title: string;
  description: string;
  icon: string;
  gradient: string[];
  type: 'product' | 'content' | 'live' | 'shoutout';
}

const createOptions: CreateOption[] = [
  {
    id: 'product',
    title: 'Post Product',
    description: 'Add a new product to your store',
    icon: 'cube-outline',
    gradient: colors.gradients.ocean,
    type: 'product',
  },
  {
    id: 'content',
    title: 'Create Content',
    description: 'Upload a video or photo',
    icon: 'videocam-outline',
    gradient: colors.gradients.brand,
    type: 'content',
  },
  {
    id: 'live',
    title: 'Go Live',
    description: 'Start a live shopping stream',
    icon: 'radio-outline',
    gradient: [colors.error[500], colors.error[600]],
    type: 'live',
  },
  {
    id: 'shoutout',
    title: 'Shoutout Request',
    description: 'Create a celebrity-style shoutout auction',
    icon: 'megaphone-outline',
    gradient: colors.gradients.brand,
    type: 'shoutout',
  },
];

/** Root stack navigator (two levels up: Create stack -> Tab -> Root stack). Use for screens that live in the root stack. */
function useRootNavigation() {
  const navigation = useNavigation();
  const root = navigation.getParent()?.getParent() ?? navigation;
  return root as ReturnType<typeof useNavigation>;
}

export const CreateScreen: React.FC = () => {
  const navigation = useNavigation();
  const rootNavigation = useRootNavigation();
  const colorScheme = useColorScheme();
  const isLightMode = colorScheme === 'light';
  const isDark = colorScheme === 'dark';
  const user = useUserStore((state) => state.user);
  const [selectedOption, setSelectedOption] = useState<CreateOption | null>(null);
  const [myProducts, setMyProducts] = useState<MyProduct[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;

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
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleOptionSelect = (option: CreateOption) => {
    Haptics.trigger('impactMedium');
    if (option.type === 'content') {
      (rootNavigation as any).navigate('CreateContent');
    } else if (option.type === 'live') {
      (rootNavigation as any).navigate('CreateLiveSession');
    } else if (option.type === 'shoutout') {
      (navigation as any).navigate('CreateShoutout');
    } else {
      setSelectedOption(option);
    }
  };

  const handleBack = () => {
    Haptics.trigger('impactLight');
    setSelectedOption(null);
  };

  const fetchMyProducts = useCallback(async () => {
    setIsLoadingProducts(true);
    try {
      const list = await userService.getMyProducts();
      setMyProducts(Array.isArray(list) ? list : []);
    } catch {
      setMyProducts([]);
    } finally {
      setIsLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    if (selectedOption && selectedOption.type === 'product') {
      fetchMyProducts();
    }
  }, [selectedOption, fetchMyProducts]);

  useFocusEffect(
    useCallback(() => {
      if (selectedOption?.type === 'product') {
        fetchMyProducts();
      }
    }, [selectedOption?.type, fetchMyProducts])
  );

  const handleOpenCreateProduct = () => {
    Haptics.trigger('impactMedium');
    (rootNavigation as any).navigate('CreateProduct');
  };

  const getUserName = () => {
    if (!user) return 'You';
    return user.fullName || [user.firstName, user.lastName].filter(Boolean).join(' ') || (user.email ? user.email.split('@')[0] : '') || 'You';
  };

  if (selectedOption && selectedOption.type === 'product') {
    return (
      <View style={[styles.container, { backgroundColor: isDark ? colors.dark.background : colors.light.background }]}>
        <LinearGradient
          colors={isDark
            ? ['#0A0A0A', '#1A1A2E', '#16213E']
            : ['#E6F0FF', '#FFFFFF', '#F5F0FF']}
          style={StyleSheet.absoluteFill}
        />
        <SafeAreaView style={styles.safeArea} edges={['top']}>
          {/* Modern Web3 Header */}
          <View style={[
            styles.web3Header,
            {
              backgroundColor: isDark
                ? 'rgba(255, 255, 255, 0.03)'
                : 'rgba(255, 255, 255, 0.7)',
              borderBottomColor: isDark
                ? 'rgba(155, 100, 255, 0.2)'
                : 'rgba(61, 107, 214, 0.1)',
            }
          ]}>
            <TouchableOpacity
              style={[
                styles.web3BackButton,
                {
                  backgroundColor: isDark
                    ? 'rgba(255, 255, 255, 0.08)'
                    : 'rgba(61, 107, 214, 0.1)',
                }
              ]}
              onPress={handleBack}
              activeOpacity={0.7}
            >
              <Icon
                name="chevron-back"
                size={22}
                color={isDark ? colors.neutral[300] : colors.neutral[800]}
              />
            </TouchableOpacity>
            <View style={styles.web3HeaderTitleContainer}>
              <Text style={[styles.web3HeaderTitle, { color: isDark ? colors.neutral.white : colors.neutral[900] }]}>
                My Products
              </Text>
              <View style={[styles.web3HeaderAccent, { backgroundColor: colors.accent.cyan }]} />
            </View>
            <TouchableOpacity
              style={[styles.web3PostButton, { borderColor: colors.accent.teal }]}
              onPress={handleOpenCreateProduct}
              activeOpacity={0.8}
            >
              <LinearGradient colors={['#1a1a1a', '#0a0a0a']} style={styles.web3PostButtonGradient}>
                <Icon name="add" size={22} color={colors.neutral.white} />
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {isLoadingProducts ? (
            <View style={styles.productsLoading}>
              <ActivityIndicator size="large" color={colors.accent.cyan} />
              <Text style={[styles.productsLoadingText, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>Loading products...</Text>
            </View>
          ) : (
            <ScrollView
              style={styles.productsScroll}
              contentContainerStyle={styles.productsScrollContent}
              showsVerticalScrollIndicator={false}
            >
              {myProducts.length === 0 ? (
                <View style={styles.productsEmpty}>
                  <View style={[styles.productsEmptyIconWrap, { backgroundColor: isDark ? 'rgba(0, 229, 255, 0.15)' : 'rgba(61, 107, 214, 0.1)' }]}>
                    <Icon name="cube-outline" size={48} color={colors.accent.cyan} />
                  </View>
                  <Text style={[styles.productsEmptyTitle, { color: isDark ? colors.neutral.white : colors.neutral[900] }]}>No products yet</Text>
                  <Text style={[styles.productsEmptySub, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>Create your first product to start selling</Text>
                  <TouchableOpacity
                    style={[styles.productsEmptyButton, { backgroundColor: colors.primary[500] }]}
                    onPress={handleOpenCreateProduct}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.productsEmptyButtonText}>Create Product</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.productsGrid}>
                  {myProducts.map((product) => {
                    const productId = product._id || product.id || '';
                    const priceVal = typeof product.price === 'number' ? product.price : Number(product.price);
                    const displayPrice = !Number.isNaN(priceVal) ? priceVal.toFixed(2) : '—';
                    const img = product.images && product.images[0];
                    const navProduct = {
                      id: productId,
                      name: product.name,
                      price: Number.isNaN(priceVal) ? 0 : priceVal,
                      image: img || '',
                      description: product.description,
                      category: product.category,
                      originalPrice: product.originalPrice,
                      featured: product.featured,
                      images: product.images,
                      tags: product.tags,
                      stock: product.stock,
                      clickCount: product.clickCount,
                      purchaseCount: product.purchaseCount,
                      rating: product.rating,
                      totalRatings: product.totalRatings,
                      averageRating: product.averageRating,
                      reviewCount: product.reviewCount,
                    };
                    return (
                      <TouchableOpacity
                        key={productId}
                        style={styles.productCardWrap}
                        activeOpacity={0.85}
                        onPress={() => {
                          Haptics.trigger('impactLight');
                          (rootNavigation as any).navigate('ProductDetail', { product: navProduct, isMyProduct: true });
                        }}
                      >
                        <View
                          style={[
                            styles.productCard,
                            {
                              backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.9)',
                              borderColor: isDark ? 'rgba(0, 229, 255, 0.2)' : 'rgba(61, 107, 214, 0.15)',
                            }
                          ]}
                        >
                          {img ? <Image source={{ uri: img }} style={styles.productCardImage} resizeMode="cover" /> : <View style={[styles.productCardImage, styles.productCardImagePlaceholder]}><Icon name="image-outline" size={32} color={colors.neutral[500]} /></View>}
                          <View style={styles.productCardBody}>
                            <Text style={[styles.productCardName, { color: isDark ? colors.neutral.white : colors.neutral[900] }]} numberOfLines={2}>{product.name}</Text>
                            <Text style={[styles.productCardPrice, { color: colors.accent.cyan }]}>${displayPrice}</Text>
                            {product.category ? <Text style={[styles.productCardCategory, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>{product.category}</Text> : null}
                          </View>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </ScrollView>
          )}

        </SafeAreaView>
      </View>
    );
  }

  if (selectedOption && selectedOption.type === 'live') {
    return (
      <LinearGradient
        colors={[colors.error[600], colors.error[700]]}
        style={styles.container}
      >
        <SafeAreaView style={styles.safeArea} edges={['top']}>
          <View style={styles.liveSetupContainer}>
            <TouchableOpacity
              style={styles.backButtonWhite}
              onPress={handleBack}
              activeOpacity={0.7}
            >
              <Icon name="chevron-back" size={24} color={colors.neutral.white} />
            </TouchableOpacity>

            <View style={styles.liveContent}>
              <Animated.View
                style={[
                  styles.liveIconContainer,
                  {
                    transform: [{ scale: scaleAnim }],
                  },
                ]}
              >
                <View style={styles.livePulse} />
                <LinearGradient
                  colors={[colors.error[500], colors.error[600]]}
                  style={styles.liveIconCircle}
                >
                  <Icon
                    name="videocam"
                    size={64}
                    color={colors.neutral.white}
                  />
                </LinearGradient>
              </Animated.View>

              <Text style={styles.liveTitle}>Go Live</Text>
              <Text style={styles.liveDescription}>
                Start streaming and connect with your audience in real-time
              </Text>

              <View style={styles.liveOptions}>
                <TouchableOpacity
                  style={styles.liveOptionCard}
                  activeOpacity={0.8}
                >
                  <Icon
                    name="image-outline"
                    size={32}
                    color={colors.neutral.white}
                  />
                  <Text style={styles.liveOptionText}>Choose Thumbnail</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.liveOptionCard}
                  activeOpacity={0.8}
                >
                  <Icon
                    name="pricetag-outline"
                    size={32}
                    color={colors.neutral.white}
                  />
                  <Text style={styles.liveOptionText}>Add Products</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.goLiveButton}
                onPress={() => Haptics.trigger('notificationSuccess')}
                activeOpacity={0.9}
              >
                <LinearGradient
                  colors={[colors.neutral.white, colors.neutral[100]]}
                  style={styles.goLiveButtonGradient}
                >
                  <View style={styles.goLiveDot} />
                  <Text style={styles.goLiveButtonText}>Start Live Stream</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      </LinearGradient>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: isDark ? colors.dark.background : colors.neutral[50] }]}>
      <LinearGradient
        colors={isDark
          ? ['#0A0A0A', '#1A1A2E', '#16213E']
          : ['#E6F0FF', '#FFFFFF', '#F5F0FF']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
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
          <View style={styles.headerTop}>
            <View>
              <Text style={[styles.headerTitle, { color: isDark ? colors.neutral.white : colors.neutral[900] }]}>
                Create
              </Text>
              <View style={[styles.headerAccent, { backgroundColor: colors.accent.cyan }]} />
            </View>
            <TouchableOpacity
              style={[
                styles.headerActionButton,
                {
                  backgroundColor: isDark
                    ? 'rgba(255, 255, 255, 0.1)'
                    : 'rgba(61, 107, 214, 0.1)',
                }
              ]}
              activeOpacity={0.7}
            >
              <Icon
                name="sparkles"
                size={20}
                color={isDark ? colors.accent.cyan : colors.primary[500]}
              />
            </TouchableOpacity>
          </View>
          <Text style={[styles.headerSubtitle, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
            Build your digital empire • Share your vision
          </Text>
        </Animated.View>

        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.optionsContainer}>
            {createOptions.map((option, index) => (
              <Animated.View
                key={option.id}
                style={[
                  {
                    opacity: fadeAnim,
                    transform: [
                      {
                        translateY: slideAnim,
                      },
                    ],
                  },
                  { marginBottom: index < createOptions.length - 1 ? spacing[5] : 0 }
                ]}
              >
                <TouchableOpacity
                  style={[
                    styles.optionCard,
                    option.type === 'shoutout' && (isDark ? styles.optionCardShoutoutDark : styles.optionCardShoutoutLight),
                    {
                      backgroundColor: isDark
                        ? 'rgba(255, 255, 255, 0.05)'
                        : 'rgba(255, 255, 255, 0.8)',
                      borderColor: isDark
                        ? 'rgba(155, 100, 255, 0.2)'
                        : 'rgba(61, 107, 214, 0.1)',
                    },
                    option.type === 'shoutout' && {
                      borderColor: isDark ? '#00D9FF' : '#00A8CC',
                    },
                  ]}
                  onPress={() => handleOptionSelect(option)}
                  activeOpacity={0.85}
                >
                  {/* Background overlay */}
                  {option.type === 'shoutout' ? (
                    <View style={[styles.optionGradientBg, isDark ? styles.shoutoutCardBgDark : styles.shoutoutCardBgLight]} />
                  ) : option.type === 'product' || option.type === 'content' ? (
                    <View style={[styles.optionGradientBg, { backgroundColor: '#000000' }]} />
                  ) : (
                    <LinearGradient
                      colors={[colors.error[600], colors.error[700], '#FF6B9D']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.optionGradientBg}
                    />
                  )}

                  {/* Content overlay */}
                  <View style={styles.optionContent}>
                    {/* Icon with glow effect */}
                    <View style={[
                      styles.optionIconContainer,
                      option.type === 'shoutout' && (isDark ? styles.shoutoutIconContainerDark : styles.shoutoutIconContainerLight),
                      {
                        backgroundColor: isDark
                          ? 'rgba(255, 255, 255, 0.15)'
                          : 'rgba(255, 255, 255, 0.4)',
                        shadowColor: option.type === 'product'
                          ? colors.accent.teal
                          : option.type === 'content'
                            ? colors.primary[500]
                            : option.type === 'shoutout'
                              ? colors.accent.cyan
                              : colors.error[500],
                      }
                    ]}>
                      <Icon
                        name={option.icon}
                        size={40}
                        color={option.type === 'shoutout' ? colors.accent.cyan : colors.neutral.white}
                      />
                    </View>

                    <View style={[
                      styles.optionTextContainer,
                      option.type === 'shoutout' && styles.shoutoutTextContainer,
                    ]}>
                      <View style={styles.optionTitleRow}>
                        <Text style={[
                          styles.optionTitle,
                          option.type === 'shoutout' && (isDark ? styles.shoutoutCardTitle : styles.shoutoutCardTitleLight),
                        ]}>
                          {option.title}
                        </Text>
                        {option.type !== 'shoutout' && (
                          <View style={[styles.newBadge, { backgroundColor: colors.accent.cyan }]}>
                            <Text style={styles.newBadgeText}>NEW</Text>
                          </View>
                        )}
                      </View>
                      <Text style={[
                        styles.optionDescription,
                        option.type === 'shoutout' && (isDark ? styles.shoutoutCardDescription : styles.shoutoutCardDescriptionLight),
                      ]}>
                        {option.description}
                      </Text>
                    </View>

                    {/* Arrow - smaller and lower on shoutout card so it doesn't cover description */}
                    <View style={[
                      styles.optionArrowContainer,
                      option.type === 'shoutout' && styles.shoutoutArrowContainer,
                    ]}>
                      {option.type === 'shoutout' ? (
                        <View style={[styles.optionArrowCircle, styles.shoutoutArrowCircle]}>
                          <Icon name="arrow-forward" size={20} color={colors.neutral.white} />
                        </View>
                      ) : (
                        <LinearGradient
                          colors={['rgba(155, 100, 255, 0.4)', 'rgba(0, 212, 170, 0.4)']}
                          style={styles.optionArrowCircle}
                        >
                          <Icon name="arrow-forward" size={18} color={colors.neutral.white} />
                        </LinearGradient>
                      )}
                    </View>

                    {/* Decorative particles - only for non-shoutout for cleaner shoutout card */}
                    {option.type !== 'shoutout' && (
                      <>
                        <View style={styles.particle1} />
                        <View style={styles.particle2} />
                        <View style={styles.particle3} />
                      </>
                    )}
                    {option.type === 'shoutout' && (
                      <View style={styles.shoutoutParticle} />
                    )}
                  </View>
                </TouchableOpacity>
              </Animated.View>
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    paddingHorizontal: spacing[5],
    paddingTop: spacing[4],
    paddingBottom: spacing[4],
    zIndex: 10,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing[2],
  },
  headerTitle: {
    ...typography.styles.h3,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginBottom: spacing[1],
  },
  headerAccent: {
    width: 60,
    height: 4,
    borderRadius: borderRadius.full,
    marginTop: spacing[1],
  },
  headerActionButton: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(155, 100, 255, 0.2)',
  },
  headerSubtitle: {
    ...typography.styles.body,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing[5],
    paddingBottom: spacing[10],
  },
  optionsContainer: {
    gap: spacing[5],
  },
  optionCard: {
    borderRadius: borderRadius['2xl'],
    overflow: 'hidden',
    borderWidth: 1.5,
    minHeight: 180,
    ...shadows.xl,
    elevation: 12,
  },
  optionCardShoutoutDark: {
    borderWidth: 2,
  },
  optionCardShoutoutLight: {
    borderWidth: 2,
  },
  shoutoutCardBgDark: {
    backgroundColor: '#0D2842',
  },
  shoutoutCardBgLight: {
    backgroundColor: '#B8E6F0',
  },
  shoutoutIconContainerDark: {
    borderColor: '#00D9FF',
  },
  shoutoutIconContainerLight: {
    borderColor: '#00A8CC',
  },
  shoutoutCardTitle: {
    color: colors.neutral.white,
  },
  shoutoutCardTitleLight: {
    color: '#0D2842',
  },
  shoutoutCardDescription: {
    color: 'rgba(255, 255, 255, 0.9)',
  },
  shoutoutCardDescriptionLight: {
    color: '#1E3A5F',
  },
  shoutoutTextContainer: {
    paddingRight: 44,
  },
  shoutoutArrowContainer: {
    bottom: spacing[2],
    right: spacing[4],
  },
  shoutoutArrowCircle: {
    width: 44,
    height: 44,
    backgroundColor: '#00D9FF',
    borderColor: 'rgba(255, 255, 255, 0.4)',
  },
  shoutoutParticle: {
    position: 'absolute',
    top: spacing[5],
    right: spacing[6],
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#00D9FF',
  },
  optionGradientBg: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.9,
  },
  optionContent: {
    padding: spacing[6],
    position: 'relative',
    minHeight: 180,
    justifyContent: 'space-between',
  },
  optionIconContainer: {
    width: 72,
    height: 72,
    borderRadius: borderRadius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[5],
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
  optionTextContainer: {
    flex: 1,
    marginBottom: spacing[4],
  },
  optionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    marginBottom: spacing[2],
  },
  optionTitle: {
    ...typography.styles.h4,
    color: colors.neutral.white,
    fontWeight: '800',
    letterSpacing: -0.3,
    flex: 1,
  },
  newBadge: {
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.sm,
  },
  newBadgeText: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    fontWeight: '800',
    fontSize: 10,
    letterSpacing: 0.5,
  },
  optionDescription: {
    ...typography.styles.body,
    color: colors.neutral.white,
    opacity: 0.85,
    lineHeight: 22,
  },
  optionArrowContainer: {
    position: 'absolute',
    bottom: spacing[5],
    right: spacing[5],
  },
  optionArrowCircle: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  // Decorative particles
  particle1: {
    position: 'absolute',
    top: spacing[4],
    right: spacing[8],
    width: 6,
    height: 6,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    shadowColor: colors.accent.cyan,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
  },
  particle2: {
    position: 'absolute',
    top: spacing[12],
    left: spacing[8],
    width: 4,
    height: 4,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(155, 100, 255, 0.6)',
    shadowColor: colors.secondary[500],
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 4,
  },
  particle3: {
    position: 'absolute',
    bottom: spacing[8],
    left: spacing[10],
    width: 5,
    height: 5,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(0, 212, 170, 0.5)',
    shadowColor: colors.accent.teal,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
  },
  quickActionsSection: {
    marginTop: spacing[4],
  },
  sectionTitle: {
    ...typography.styles.h6,
    color: colors.neutral.black,
    fontWeight: '700',
    marginBottom: spacing[4],
  },
  quickActions: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  quickActionCard: {
    flex: 1,
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.xl,
    padding: spacing[4],
    alignItems: 'center',
    ...shadows.md,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  quickActionIcon: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[2],
  },
  quickActionText: {
    ...typography.styles.bodySmall,
    color: colors.neutral[900],
    fontWeight: '600',
  },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[4],
    ...shadows.md,
  },
  backButton: {
    padding: spacing[2],

  },
  backButtonWhite: {
    padding: spacing[2],
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: borderRadius.full,
    marginBottom: spacing[4],
  },
  formHeaderTitle: {
    ...typography.styles.h5,
    color: colors.neutral.black,
    fontWeight: '700',
  },
  headerPlaceholder: {
    width: 40,
  },
  formContent: {
    flex: 1,
  },
  formScrollContent: {
    padding: spacing[4],
    paddingBottom: spacing[8],
  },
  imageUploadContainer: {
    marginBottom: spacing[6],
  },
  imageUpload: {
    width: '100%',
    height: 200,
    borderRadius: borderRadius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary[500],
    ...shadows.md,
  },
  imageUploadText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '600',
    marginTop: spacing[2],
  },
  imageUploadSubtext: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    opacity: 0.8,
    marginTop: spacing[1],
  },
  formSection: {
    marginBottom: spacing[5],
  },
  formLabel: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '600',
    marginBottom: spacing[2],
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: borderRadius.xl,
    paddingHorizontal: spacing[4],
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    ...shadows.sm,
  },
  input: {
    flex: 1,
    ...typography.styles.body,
    color: colors.neutral.white,
    paddingVertical: spacing[3],
  },
  postButton: {
    marginTop: spacing[4],
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    ...shadows.lg,
  },
  postButtonGradient: {
    paddingVertical: spacing[4],
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.neutral.black,
  },
  postButtonText: {
    ...typography.styles.button,
    color: colors.neutral.white,
    fontWeight: '700',
    fontSize: 18,
  },
  liveSetupContainer: {
    flex: 1,
    padding: spacing[4],
  },
  liveContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  liveIconContainer: {
    position: 'relative',
    marginBottom: spacing[6],
  },
  livePulse: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    top: -40,
    left: -40,
  },
  liveIconCircle: {
    width: 100,
    height: 100,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
  },
  liveTitle: {
    ...typography.styles.h3,
    color: colors.neutral.white,
    fontWeight: '800',
    marginBottom: spacing[2],
    textAlign: 'center',
  },
  liveDescription: {
    ...typography.styles.bodyLarge,
    color: colors.neutral.white,
    opacity: 0.9,
    textAlign: 'center',
    marginBottom: spacing[8],
    paddingHorizontal: spacing[4],
  },
  liveOptions: {
    flexDirection: 'row',
    gap: spacing[4],
    marginBottom: spacing[8],
    width: '100%',
  },
  liveOptionCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: borderRadius.xl,
    padding: spacing[4],
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  liveOptionText: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    fontWeight: '600',
    marginTop: spacing[2],
  },
  goLiveButton: {
    width: '100%',
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    ...shadows.xl,
  },
  goLiveButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[5],
    gap: spacing[3],
  },
  goLiveDot: {
    width: 16,
    height: 16,
    borderRadius: borderRadius.full,
    backgroundColor: colors.error[500],
  },
  goLiveButtonText: {
    ...typography.styles.h5,
    color: colors.neutral.black,
    fontWeight: '800',
  },
  // Web3-style header styles
  web3Header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
    borderBottomWidth: 1.5,
  },
  web3BackButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  web3HeaderTitleContainer: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: spacing[3],
  },
  web3HeaderTitle: {
    ...typography.styles.h5,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: spacing[1],
  },
  web3HeaderAccent: {
    width: 40,
    height: 3,
    borderRadius: borderRadius.full,
  },
  web3PostButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1.5,
  },
  web3PostButtonGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: borderRadius['2xl'],
    borderTopRightRadius: borderRadius['2xl'],
    maxHeight: '90%',
    paddingBottom: spacing[6],
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.1)',
  },
  modalTitle: {
    ...typography.styles.h5,
    fontWeight: '700',
  },
  modalBody: {
    paddingHorizontal: spacing[5],
    paddingTop: spacing[4],
  },
  formGroup: {
    marginBottom: spacing[5],
  },
  label: {
    ...typography.styles.bodySmall,
    fontWeight: '600',
    marginBottom: spacing[2],
  },
  modalInput: {
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    ...typography.styles.body,
    borderWidth: 1,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing[4],
    borderWidth: 1,
  },
  currencySymbol: {
    ...typography.styles.body,
    fontWeight: '600',
    marginRight: spacing[2],
  },
  priceInput: {
    flex: 1,
    ...typography.styles.body,
    paddingVertical: spacing[3],
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  categoryChip: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  categoryChipText: {
    ...typography.styles.bodySmall,
    fontWeight: '600',
  },
  modalFooter: {
    paddingHorizontal: spacing[5],
    paddingTop: spacing[4],
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
  },
  addButton: {
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
  },
  addButtonGradient: {
    paddingVertical: spacing[4],
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  uploadProgressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[4],
    borderRadius: borderRadius.lg,
    marginBottom: spacing[3],
  },
  uploadProgressText: {
    ...typography.styles.bodySmall,
    fontWeight: '600',
  },
  uploadInfoText: {
    ...typography.styles.caption,
    textAlign: 'center',
    marginTop: spacing[2],
    fontStyle: 'italic',
  },
  // Product list (Web3)
  productsLoading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[8],
    gap: spacing[3],
  },
  productsLoadingText: {
    ...typography.styles.body,
    fontWeight: '500',
  },
  productsScroll: { flex: 1 },
  productsScrollContent: {
    padding: spacing[5],
    paddingBottom: spacing[8],
  },
  productsEmpty: {
    alignItems: 'center',
    paddingVertical: spacing[10],
    paddingHorizontal: spacing[6],
  },
  productsEmptyIconWrap: {
    width: 96,
    height: 96,
    borderRadius: borderRadius['2xl'],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[5],
    borderWidth: 1,
    borderColor: 'rgba(0, 229, 255, 0.3)',
  },
  productsEmptyTitle: {
    ...typography.styles.h5,
    fontWeight: '700',
    marginBottom: spacing[2],
  },
  productsEmptySub: {
    ...typography.styles.body,
    textAlign: 'center',
    marginBottom: spacing[6],
  },
  productsEmptyButton: {
    paddingHorizontal: spacing[6],
    paddingVertical: spacing[4],
    borderRadius: borderRadius.xl,
  },
  productsEmptyButtonText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  productsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  productCardWrap: {
    width: '48%',
    marginBottom: spacing[4],
  },
  productCard: {
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    borderWidth: 1.5,
    flexDirection: 'column',
  },
  productCardImage: {
    width: '100%',
    height: 100,
  },
  productCardImagePlaceholder: {
    backgroundColor: colors.neutral[200],
    alignItems: 'center',
    justifyContent: 'center',
  },
  productCardBody: {
    padding: spacing[3],
  },
  productCardName: {
    ...typography.styles.body,
    fontWeight: '600',
    marginBottom: spacing[1],
  },
  productCardPrice: {
    ...typography.styles.body,
    fontWeight: '800',
    marginBottom: spacing[1],
  },
  productCardCategory: {
    ...typography.styles.caption,
  },
  // Web3 modal form
  modalContentWeb3: {
    maxHeight: '92%',
    borderTopLeftRadius: borderRadius['2xl'],
    borderTopRightRadius: borderRadius['2xl'],
    borderTopWidth: 2,
    borderTopColor: 'rgba(0, 229, 255, 0.4)',
  },
  web3ModalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  web3ModalAccent: {
    width: 4,
    height: 24,
    borderRadius: 2,
  },
  web3FormGroup: {
    marginBottom: spacing[4],
  },
  web3Label: {
    fontWeight: '700',
    marginBottom: spacing[2],
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontSize: 12,
  },
  web3Input: {
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    ...typography.styles.body,
    borderWidth: 1.5,
  },
  web3InputMultiline: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  web3Row: {
    flexDirection: 'row',
    gap: spacing[4],
  },
  web3TagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  web3TagAdd: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  web3TagList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
    marginTop: spacing[2],
  },
  web3TagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.full,
  },
  web3TagChipText: {
    ...typography.styles.caption,
    fontWeight: '600',
  },
  web3SwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  web3ImageUpload: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: borderRadius.xl,
    paddingVertical: spacing[6],
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
  },
  web3ImageUploadText: {
    ...typography.styles.body,
    fontWeight: '700',
  },
  web3ImageUploadSub: {
    ...typography.styles.caption,
  },
  web3ImageList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
    marginTop: spacing[3],
  },
  web3ImageThumbWrap: {
    position: 'relative',
    width: 72,
    height: 72,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  web3ImageThumb: {
    width: '100%',
    height: '100%',
  },
  web3ImageThumbRemove: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});