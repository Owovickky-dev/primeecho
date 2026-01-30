/**
 * User Profile Screen
 * Web3-inspired profile with solid header (no gradient) and simple commerce-focused layout.
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import type { RootStackParamList } from '../../navigation/AppNavigator';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import * as Haptics from 'react-native-haptic-feedback';
import { useUserStore } from '../../services';
import { userService } from '../../services/user/UserService';
import { orderService, type Order as ApiOrder } from '../../services';

type BuyerTab = 'Saved' | 'Orders' | 'Offers';
type SellerTab = 'Listings' | 'Sales' | 'Analytics' | 'Reviews';
type ProfileScreenNavigationProp = StackNavigationProp<RootStackParamList, 'MainTabs'>;

interface Order {
  id: string;
  title: string;
  seller: string;
  status: string;
  image: string;
  date: string;
}

interface Listing {
  id: string;
  title: string;
  price: number;
  status: 'Active' | 'Sold' | 'Draft';
  image: string;
  views: number;
}

interface Sale {
  id: string;
  title: string;
  buyer: string;
  amount: number;
  image: string;
  date: string;
}

const PLACEHOLDER_IMAGE = 'https://picsum.photos/200/200?random=product';

function formatOrderDate(value: string): string {
  if (!value || typeof value !== 'string') return 'N/A';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString();
}

/** Returns true if the value looks like an ID (Mongo ObjectId, UUID) rather than a display name */
function looksLikeId(value: unknown): boolean {
  if (typeof value !== 'string' || !value) return true;
  const s = value.trim();
  if (s.length === 24 && /^[a-fA-F0-9]{24}$/.test(s)) return true; // Mongo ObjectId
  if (s.length === 36 && /^[a-fA-F0-9-]{36}$/.test(s)) return true; // UUID
  return false;
}

function pickName(...candidates: (string | undefined | null)[]): string {
  for (const c of candidates) {
    const s = c != null ? String(c).trim() : '';
    if (s && !looksLikeId(s)) return s;
  }
  return '';
}

function mapApiOrderToCard(api: ApiOrder | Record<string, any>): Order {
  const anyApi = api as Record<string, any>;
  const id = anyApi.id ?? anyApi._id ?? anyApi.orderId ?? '';
  const items = anyApi.items ?? anyApi.orderItems ?? anyApi.products ?? [];
  const first = Array.isArray(items) ? items[0] : null;
  const productObj = first?.product ?? first;
  const title =
    pickName(
      first?.productName,
      first?.name,
      first?.title,
      productObj?.name,
      productObj?.productName,
      productObj?.title,
      anyApi.orderNumber,
      anyApi.title
    ) || 'Order';
  const sellerObj = first?.seller ?? anyApi.seller;
  const sellerName =
    typeof sellerObj === 'object' && sellerObj !== null
      ? pickName(
          sellerObj.name,
          sellerObj.shopName,
          sellerObj.firstName != null && sellerObj.lastName != null
            ? `${sellerObj.firstName} ${sellerObj.lastName}`.trim()
            : undefined,
          sellerObj.fullName,
          sellerObj.username
        )
      : pickName(first?.sellerName, first?.shopName, anyApi.sellerName, typeof sellerObj === 'string' ? sellerObj : undefined);
  const seller = sellerName || 'Seller';
  const image =
    (first && (first.productImage ?? first.image ?? first.thumbnail ?? (first.product && (first.product.image ?? first.product.thumbnail)))) ??
    anyApi.image ??
    anyApi.thumbnail ??
    PLACEHOLDER_IMAGE;
  const date = formatOrderDate(anyApi.orderDate ?? anyApi.createdAt ?? anyApi.updatedAt ?? anyApi.date ?? '');
  const raw = (anyApi.status ?? 'pending').toLowerCase();
  const statusMap: Record<string, string> = {
    pending: 'Pending',
    processing: 'Preparing',
    shipped: 'Shipped',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
    canceled: 'Cancelled',
    disputed: 'Disputed',
    rejected: 'Rejected',
    'no-answer': 'No answer',
  };
  const status = statusMap[raw] ?? (anyApi.status ?? 'Pending');
  return { id: String(id), title, seller, status, image, date };
}

const mockListings: Listing[] = [
  {
    id: '1',
    title: 'Orbit Sneakers',
    price: 189.0,
    status: 'Active',
    image: 'https://images.pexels.com/photos/2529148/pexels-photo-2529148.jpeg',
    views: 342,
  },
  {
    id: '2',
    title: 'Cyber Hoodie',
    price: 75.0,
    status: 'Active',
    image: 'https://images.pexels.com/photos/1183266/pexels-photo-1183266.jpeg',
    views: 128,
  },
];

const mockSales: Sale[] = [
  {
    id: '1',
    title: 'Neon Watch',
    buyer: 'john_d',
    amount: 120.0,
    image: 'https://images.pexels.com/photos/277390/pexels-photo-277390.jpeg',
    date: '2024-01-16',
  },
  {
    id: '2',
    title: 'Tech Backpack',
    buyer: 'sarah_m',
    amount: 95.0,
    image: 'https://images.pexels.com/photos/2905238/pexels-photo-2905238.jpeg',
    date: '2024-01-14',
  },
];

const buyerTabs: BuyerTab[] = ['Saved', 'Orders', 'Offers'];
const sellerTabs: SellerTab[] = ['Listings', 'Sales', 'Analytics', 'Reviews'];

export const UserProfileScreen: React.FC = () => {
  const user = useUserStore((state) => state.user);
  const setUser = useUserStore((state) => state.setUser);
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const navigation = useNavigation<ProfileScreenNavigationProp>();
  const [mode, setMode] = useState<'Buyer' | 'Seller'>('Buyer');
  const [activeBuyerTab, setActiveBuyerTab] = useState<BuyerTab>('Orders');
  const [activeSellerTab, setActiveSellerTab] = useState<SellerTab>('Listings');
  const [loading, setLoading] = useState(true);
  const [profileData, setProfileData] = useState<any>(null);
  const [profileOrders, setProfileOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [ordersRefreshing, setOrdersRefreshing] = useState(false);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchMyOrdersForProfile = useCallback(async () => {
    setOrdersLoading(true);
    setOrdersError(null);
    try {
      const list = await orderService.getMyOrders();
      setProfileOrders(list.map(mapApiOrderToCard));
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed to load orders';
      setOrdersError(msg);
      setProfileOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (activeBuyerTab === 'Orders') {
        fetchMyOrdersForProfile();
      }
    }, [activeBuyerTab, fetchMyOrdersForProfile])
  );

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const profile = await userService.getProfile();
      setProfileData(profile);
      // Update user store with fresh data
      if (profile) {
        setUser(profile as any);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenSettings = () => {
    Haptics.trigger('selection');
    navigation.navigate('Settings');
  };

  const handleModeChange = (next: 'Buyer' | 'Seller') => {
    setMode(next);
    Haptics.trigger('impactLight');
  };

  const handleBuyerTabChange = (tab: BuyerTab) => {
    setActiveBuyerTab(tab);
    Haptics.trigger('selection');
    if (tab === 'Orders') {
      fetchMyOrdersForProfile();
    }
  };

  const handleSellerTabChange = (tab: SellerTab) => {
    setActiveSellerTab(tab);
    Haptics.trigger('selection');
  };

  const onRefreshOrders = useCallback(async () => {
    setOrdersRefreshing(true);
    await fetchMyOrdersForProfile();
    setOrdersRefreshing(false);
  }, [fetchMyOrdersForProfile]);

  const openOrdersList = () => {
    Haptics.trigger('impactLight');
    (navigation as any).navigate('OrdersList');
  };

  const renderOrder = (order: Order) => (
    <TouchableOpacity
      key={order.id}
      style={[
        styles.orderCard,
        isDark
          ? { backgroundColor: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.08)' }
          : { backgroundColor: colors.neutral.white, borderColor: colors.neutral[200] },
      ]}
      onPress={openOrdersList}
      activeOpacity={0.7}
    >
      <View style={styles.orderImageWrapper}>
        <Image source={{ uri: order.image }} style={styles.orderImage} />
      </View>
      <View style={styles.orderInfo}>
        <Text
          style={[
            styles.orderTitle,
            isDark ? { color: colors.neutral.white } : { color: colors.neutral[900] },
          ]}
          numberOfLines={2}
        >
          {order.title}
        </Text>
        <View style={styles.orderMetaRow}>
          <Text
            style={[
              styles.orderSeller,
              isDark ? { color: colors.neutral[500] } : { color: colors.neutral[600] },
            ]}
          >
            {order.seller}
          </Text>
          <Text style={styles.orderStatus}>{order.status}</Text>
        </View>
        <Text
          style={[
            styles.orderDate,
            isDark ? { color: colors.neutral[600] } : { color: colors.neutral[500] },
          ]}
        >
          {order.date}
        </Text>
      </View>
      <View style={styles.orderAction}>
        <Icon
          name="chevron-forward"
          size={20}
          color={isDark ? colors.neutral[600] : colors.neutral[500]}
        />
      </View>
    </TouchableOpacity>
  );

  const renderListing = (listing: Listing) => (
    <View
      key={listing.id}
      style={[
        styles.orderCard,
        isDark
          ? { backgroundColor: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.08)' }
          : { backgroundColor: colors.neutral.white, borderColor: colors.neutral[200] },
      ]}
    >
      <View style={styles.orderImageWrapper}>
        <Image source={{ uri: listing.image }} style={styles.orderImage} />
      </View>
      <View style={styles.orderInfo}>
        <Text
          style={[
            styles.orderTitle,
            isDark ? { color: colors.neutral.white } : { color: colors.neutral[900] },
          ]}
          numberOfLines={2}
        >
          {listing.title}
        </Text>
        <View style={styles.orderMetaRow}>
          <Text
            style={[
              styles.orderSeller,
              isDark ? { color: colors.neutral[500] } : { color: colors.neutral[600] },
            ]}
          >
            ${listing.price.toFixed(2)}
          </Text>
          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor:
                  listing.status === 'Active'
                    ? 'rgba(16, 185, 129, 0.15)'
                    : listing.status === 'Sold'
                    ? 'rgba(239, 68, 68, 0.15)'
                    : 'rgba(156, 163, 175, 0.15)',
              },
            ]}
          >
            <Text
              style={[
                styles.statusBadgeText,
                {
                  color:
                    listing.status === 'Active'
                      ? '#10B981'
                      : listing.status === 'Sold'
                      ? '#EF4444'
                      : colors.neutral[500],
                },
              ]}
            >
              {listing.status}
            </Text>
          </View>
        </View>
        <Text
          style={[
            styles.orderDate,
            isDark ? { color: colors.neutral[600] } : { color: colors.neutral[500] },
          ]}
        >
          {listing.views} views
        </Text>
      </View>
      <TouchableOpacity style={styles.orderAction} activeOpacity={0.7}>
        <Icon
          name="chevron-forward"
          size={20}
          color={isDark ? colors.neutral[600] : colors.neutral[500]}
        />
      </TouchableOpacity>
    </View>
  );

  const renderSale = (sale: Sale) => (
    <View
      key={sale.id}
      style={[
        styles.orderCard,
        isDark
          ? { backgroundColor: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.08)' }
          : { backgroundColor: colors.neutral.white, borderColor: colors.neutral[200] },
      ]}
    >
      <View style={styles.orderImageWrapper}>
        <Image source={{ uri: sale.image }} style={styles.orderImage} />
      </View>
      <View style={styles.orderInfo}>
        <Text
          style={[
            styles.orderTitle,
            isDark ? { color: colors.neutral.white } : { color: colors.neutral[900] },
          ]}
          numberOfLines={2}
        >
          {sale.title}
        </Text>
        <View style={styles.orderMetaRow}>
          <Text
            style={[
              styles.orderSeller,
              isDark ? { color: colors.neutral[500] } : { color: colors.neutral[600] },
            ]}
          >
            Buyer: {sale.buyer}
          </Text>
          <Text
            style={[
              styles.orderStatus,
              { color: colors.success[500], fontWeight: '700' },
            ]}
          >
            ${sale.amount.toFixed(2)}
          </Text>
        </View>
        <Text
          style={[
            styles.orderDate,
            isDark ? { color: colors.neutral[600] } : { color: colors.neutral[500] },
          ]}
        >
          {sale.date}
        </Text>
      </View>
      <TouchableOpacity style={styles.orderAction} activeOpacity={0.7}>
        <Icon
          name="chevron-forward"
          size={20}
          color={isDark ? colors.neutral[600] : colors.neutral[500]}
        />
      </TouchableOpacity>
    </View>
  );

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: isDark ? '#0A0A0F' : '#F8FAFC' },
      ]}
    >
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Clean minimal header */}
        <View style={styles.header}>
          <Text
            style={[
              styles.headerTitle,
              isDark ? { color: colors.neutral.white } : { color: colors.neutral.black },
            ]}
          >
            Profile
          </Text>
          <TouchableOpacity
            style={styles.headerIcon}
            activeOpacity={0.7}
            onPress={handleOpenSettings}
          >
            <View
              style={[
                styles.iconButton,
                isDark
                  ? { backgroundColor: 'rgba(255,255,255,0.05)' }
                  : { backgroundColor: colors.neutral[100] },
              ]}
            >
              <Icon
                name="settings-outline"
                size={20}
                color={isDark ? colors.neutral.white : colors.neutral.black}
              />
            </View>
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentInner}
          showsVerticalScrollIndicator={false}
          refreshControl={
            mode === 'Buyer' && activeBuyerTab === 'Orders' ? (
              <RefreshControl
                refreshing={ordersRefreshing}
                onRefresh={onRefreshOrders}
                tintColor={isDark ? colors.neutral[400] : colors.primary[500]}
              />
            ) : undefined
          }
        >
          {/* Avatar & basic info */}
          <View style={styles.profileHeader}>
            <View style={styles.avatarRing}>
              <Image
                source={{
                  uri: user?.avatar || 'https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg',
                }}
                style={styles.avatar}
              />
            </View>
            {loading ? (
              <ActivityIndicator size="small" color={colors.primary[500]} />
            ) : (
              <>
                <Text
                  style={[
                    styles.nameText,
                    { color: isDark ? colors.neutral.white : colors.neutral.black },
                  ]}
                >
                  {profileData
                    ? `${profileData.firstName || ''} ${profileData.lastName || ''}`.trim() ||
                      profileData.fullName ||
                      profileData.email
                    : user
                    ? user.fullName ||
                      [user.firstName, user.lastName].filter(Boolean).join(' ') ||
                      user.email
                    : 'Your Name'}
                </Text>
                <Text style={styles.handleText}>
                  @{profileData?.username || user?.username || user?.email?.split('@')[0] || 'username'}
                </Text>
                {profileData?.verified && (
                  <View style={{ marginTop: spacing[1] }}>
                    <Icon name="checkmark-circle" size={16} color={colors.primary[500]} />
                  </View>
                )}
                <View style={styles.statsRow}>
                  <View style={styles.statItem}>
                    <Text
                      style={[
                        styles.statNumber,
                        { color: isDark ? colors.neutral.white : colors.neutral.black },
                      ]}
                    >
                      {profileData?.userStats?.totalSales?.toLocaleString() || 
                       profileData?.userStats?.totalRevenue?.toLocaleString() || 
                       '0'}
                    </Text>
                    <Text style={styles.statLabel}>Sales</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <TouchableOpacity
                    style={styles.statItem}
                    onPress={() => {
                      const userId = String(profileData?._id ?? profileData?.id ?? user?._id ?? user?.id ?? '');
                      if (userId) {
                        Haptics.trigger('impactLight');
                        (navigation as any).navigate('Followers', { userId, initialTab: 'followers' });
                      }
                    }}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.statNumber,
                        { color: isDark ? colors.neutral.white : colors.neutral.black },
                      ]}
                    >
                      {profileData?.followerCount?.toLocaleString() || user?.followerCount?.toLocaleString() || '0'}
                    </Text>
                    <Text style={styles.statLabel}>Followers</Text>
                  </TouchableOpacity>
                  <View style={styles.statDivider} />
                  <TouchableOpacity
                    style={styles.statItem}
                    onPress={() => {
                      const userId = String(profileData?._id ?? profileData?.id ?? user?._id ?? user?.id ?? '');
                      if (userId) {
                        Haptics.trigger('impactLight');
                        (navigation as any).navigate('Followers', { userId, initialTab: 'following' });
                      }
                    }}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.statNumber,
                        { color: isDark ? colors.neutral.white : colors.neutral.black },
                      ]}
                    >
                      {profileData?.followingCount?.toLocaleString() || user?.followingCount?.toLocaleString() || '0'}
                    </Text>
                    <Text style={styles.statLabel}>Following</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
            </View>

          {/* Mode switch */}
          <View style={styles.modeSwitch}>
            <TouchableOpacity
              style={[styles.modePill, mode === 'Buyer' && styles.modePillActive]}
              activeOpacity={0.8}
              onPress={() => handleModeChange('Buyer')}
            >
              <Text
                style={[styles.modeText, mode === 'Buyer' && styles.modeTextActive]}
              >
                Buyer
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modePill, mode === 'Seller' && styles.modePillActive]}
              activeOpacity={0.8}
              onPress={() => handleModeChange('Seller')}
            >
              <Text
                style={[styles.modeText, mode === 'Seller' && styles.modeTextActive]}
              >
                Seller
              </Text>
            </TouchableOpacity>
          </View>

          {/* Tabs - Dynamic based on mode */}
          <View style={styles.tabsRow}>
            {mode === 'Buyer'
              ? buyerTabs.map((tab) => (
                  <TouchableOpacity
                    key={tab}
                    style={styles.tabButton}
                    activeOpacity={0.8}
                    onPress={() => handleBuyerTabChange(tab)}
                  >
                    <Text
                      style={[
                        styles.tabText,
                        activeBuyerTab === tab && styles.tabTextActive,
                        isDark
                          ? activeBuyerTab !== tab && { color: colors.neutral[500] }
                          : activeBuyerTab !== tab && { color: colors.neutral[500] },
                      ]}
                    >
                      {tab}
                    </Text>
                    {activeBuyerTab === tab && <View style={styles.tabIndicator} />}
                  </TouchableOpacity>
                ))
              : sellerTabs.map((tab) => (
                  <TouchableOpacity
                    key={tab}
                    style={styles.tabButton}
                    activeOpacity={0.8}
                    onPress={() => handleSellerTabChange(tab)}
                  >
                    <Text
                      style={[
                        styles.tabText,
                        activeSellerTab === tab && styles.tabTextActive,
                        isDark
                          ? activeSellerTab !== tab && { color: colors.neutral[500] }
                          : activeSellerTab !== tab && { color: colors.neutral[500] },
                      ]}
                    >
                      {tab}
                    </Text>
                    {activeSellerTab === tab && <View style={styles.tabIndicator} />}
                  </TouchableOpacity>
                ))}
          </View>

          {/* Tab content - Dynamic based on mode and active tab */}
          <View style={styles.tabContent}>
            {mode === 'Buyer' ? (
              <>
                {activeBuyerTab === 'Orders' && (
                  <View style={styles.ordersSection}>
                    {ordersLoading && profileOrders.length === 0 ? (
                      <View style={styles.ordersLoading}>
                        <ActivityIndicator size="small" color={colors.primary[500]} />
                        <Text style={[styles.ordersLoadingText, isDark && { color: colors.neutral[400] }]}>
                          Loading orders...
                        </Text>
                      </View>
                    ) : ordersError && profileOrders.length === 0 ? (
                      <View style={styles.ordersEmpty}>
                        <Text style={[styles.emptySubtitle, isDark && { color: colors.neutral[500] }]}>
                          {ordersError}
                        </Text>
                        <TouchableOpacity
                          style={styles.retryOrdersButton}
                          onPress={fetchMyOrdersForProfile}
                          activeOpacity={0.7}
                        >
                          <Text style={styles.retryOrdersButtonText}>Retry</Text>
                        </TouchableOpacity>
                      </View>
                    ) : profileOrders.length === 0 ? (
                      <View style={styles.emptyState}>
                        <View style={styles.emptyIcon}>
                          <Icon
                            name="cart-outline"
                            size={32}
                            color={isDark ? colors.neutral.white : colors.primary[500]}
                          />
                        </View>
                        <Text
                          style={[
                            styles.emptyTitle,
                            isDark ? { color: colors.neutral.white } : { color: colors.neutral.black },
                          ]}
                        >
                          No orders yet
                        </Text>
                        <Text
                          style={[
                            styles.emptySubtitle,
                            isDark ? { color: colors.neutral[500] } : { color: colors.neutral[600] },
                          ]}
                        >
                          Your orders will appear here.
                        </Text>
                      </View>
                    ) : (
                      profileOrders.map(renderOrder)
                    )}
                  </View>
                )}
                {activeBuyerTab === 'Saved' && (
                  <View style={styles.emptyState}>
                    <View style={styles.emptyIcon}>
                      <Icon
                        name="heart-outline"
                        size={32}
                        color={isDark ? colors.neutral.white : colors.primary[500]}
                      />
                    </View>
                    <Text
                      style={[
                        styles.emptyTitle,
                        isDark ? { color: colors.neutral.white } : { color: colors.neutral.black },
                      ]}
                    >
                      No saved items
                    </Text>
                    <Text
                      style={[
                        styles.emptySubtitle,
                        isDark ? { color: colors.neutral[500] } : { color: colors.neutral[600] },
                      ]}
                    >
                      Save items you love for later.
                    </Text>
                  </View>
                )}
                {activeBuyerTab === 'Offers' && (
                  <View style={styles.emptyState}>
                    <View style={styles.emptyIcon}>
                      <Icon
                        name="pricetag-outline"
                        size={32}
                        color={isDark ? colors.neutral.white : colors.primary[500]}
                      />
                    </View>
                    <Text
                      style={[
                        styles.emptyTitle,
                        isDark ? { color: colors.neutral.white } : { color: colors.neutral.black },
                      ]}
                    >
                      No offers yet
                    </Text>
                    <Text
                      style={[
                        styles.emptySubtitle,
                        isDark ? { color: colors.neutral[500] } : { color: colors.neutral[600] },
                      ]}
                    >
                      Make offers on items you're interested in.
                    </Text>
                  </View>
                )}
              </>
            ) : (
              <>
                {activeSellerTab === 'Listings' && (
                  <View style={styles.ordersSection}>
                    {mockListings.map(renderListing)}
                  </View>
                )}
                {activeSellerTab === 'Sales' && (
                  <View style={styles.ordersSection}>
                    {mockSales.map(renderSale)}
                  </View>
                )}
                {activeSellerTab === 'Analytics' && (
                  <TouchableOpacity
                    style={styles.emptyState}
                    onPress={() => navigation.navigate('Analytics')}
                    activeOpacity={0.7}
                  >
                    <View style={styles.emptyIcon}>
                      <Icon
                        name="stats-chart"
                        size={32}
                        color={isDark ? colors.neutral.white : colors.primary[500]}
                      />
                    </View>
                    <Text
                      style={[
                        styles.emptyTitle,
                        isDark ? { color: colors.neutral.white } : { color: colors.neutral.black },
                      ]}
                    >
                      View your analytics
                    </Text>
                    <Text
                      style={[
                        styles.emptySubtitle,
                        isDark ? { color: colors.neutral[500] } : { color: colors.neutral[600] },
                      ]}
                    >
                      Track your sales, views, and performance.
                    </Text>
                  </TouchableOpacity>
                )}
                {activeSellerTab === 'Reviews' && (
                  <View style={styles.emptyState}>
                    <View style={styles.emptyIcon}>
                      <Icon
                        name="star-outline"
                        size={32}
                        color={isDark ? colors.neutral.white : colors.primary[500]}
                      />
                    </View>
                    <Text
                      style={[
                        styles.emptyTitle,
                        isDark ? { color: colors.neutral.white } : { color: colors.neutral.black },
                      ]}
                    >
                      No reviews yet
                    </Text>
                    <Text
                      style={[
                        styles.emptySubtitle,
                        isDark ? { color: colors.neutral[500] } : { color: colors.neutral[600] },
                      ]}
                    >
                      Start selling to receive reviews from buyers.
                    </Text>
                  </View>
                )}
              </>
            )}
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
  content: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    marginBottom: spacing[3],
  },
  headerIcon: {},
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...typography.styles.h4,
    fontWeight: '700',
  },
  contentInner: {
    paddingHorizontal: spacing[3],
    paddingBottom: spacing[8],
  },
  profileHeader: {
    alignItems: 'center',
    marginTop: spacing[2],
    marginBottom: spacing[4],
  },
  avatarRing: {
    width: 110,
    height: 110,
    borderRadius: borderRadius.full,
    padding: 3,
    backgroundColor: colors.primary[500],
    marginBottom: spacing[2],
  },
  avatar: {
    width: '100%',
    height: '100%',
    borderRadius: borderRadius.full,
  },
  nameText: {
    ...typography.styles.h4,
    color: colors.neutral.white,
    fontWeight: '800',
    marginBottom: spacing[1],
    textAlign: 'center',
  },
  handleText: {
    ...typography.styles.bodySmall,
    color: colors.neutral[400],
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    marginTop: spacing[3],
    alignItems: 'center',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    ...typography.styles.h6,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  statLabel: {
    ...typography.styles.bodySmall,
    color: colors.neutral[400],
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  modeSwitch: {
    flexDirection: 'row',
    borderRadius: borderRadius.full,
    padding: 4,
    marginHorizontal: spacing[4],
    marginBottom: spacing[3],
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  modePill: {
    flex: 1,
    paddingVertical: spacing[2],
    borderRadius: borderRadius.full,
    alignItems: 'center',
  },
  modePillActive: {
    backgroundColor: colors.primary[500],
  },
  modeText: {
    ...typography.styles.bodySmall,
    color: colors.neutral[400],
    fontWeight: '600',
  },
  modeTextActive: {
    color: colors.neutral.white,
  },
  tabsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: spacing[4],
    marginBottom: spacing[3],
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing[2],
  },
  tabText: {
    ...typography.styles.bodySmall,
    color: colors.neutral[500],
    fontWeight: '500',
  },
  tabTextActive: {
    color: colors.primary[500],
    fontWeight: '700',
  },
  tabIndicator: {
    marginTop: 4,
    width: 24,
    height: 3,
    borderRadius: 999,
    backgroundColor: colors.primary[500],
  },
  tabContent: {
    marginTop: spacing[2],
  },
  ordersSection: {},
  ordersLoading: {
    paddingVertical: spacing[8],
    alignItems: 'center',
    gap: spacing[2],
  },
  ordersLoadingText: {
    ...typography.styles.bodySmall,
    color: colors.neutral[600],
  },
  ordersEmpty: {
    paddingVertical: spacing[6],
    alignItems: 'center',
  },
  retryOrdersButton: {
    marginTop: spacing[3],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    backgroundColor: colors.primary[500],
    borderRadius: borderRadius.md,
  },
  retryOrdersButtonText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '600',
  },
  orderCard: {
    flexDirection: 'row',
    borderRadius: borderRadius.xl,
    padding: spacing[3],
    alignItems: 'center',
    marginHorizontal: spacing[4],
    marginBottom: spacing[2],
    borderWidth: 1,
  },
  orderImageWrapper: {
    width: 70,
    height: 70,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    marginRight: spacing[3],
  },
  orderImage: {
    width: '100%',
    height: '100%',
  },
  orderInfo: {
    flex: 1,
  },
  orderTitle: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '600',
    marginBottom: spacing[1],
  },
  orderMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing[1],
  },
  orderSeller: {
    ...typography.styles.bodySmall,
    color: colors.neutral[400],
  },
  orderStatus: {
    ...typography.styles.bodySmall,
    color: colors.success[500],
    fontWeight: '600',
  },
  orderDate: {
    ...typography.styles.caption,
    color: colors.neutral[500],
  },
  orderAction: {
    paddingLeft: spacing[2],
  },
  emptyState: {
    alignItems: 'center',
    marginTop: spacing[6],
    marginHorizontal: spacing[4],
  },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[3],
  },
  emptyTitle: {
    ...typography.styles.h6,
    color: colors.neutral.white,
    fontWeight: '700',
    marginBottom: spacing[1],
  },
  emptySubtitle: {
    ...typography.styles.body,
    color: colors.neutral[400],
    textAlign: 'center',
  },
  statusBadge: {
    paddingHorizontal: spacing[2],
    paddingVertical: 4,
    borderRadius: borderRadius.md,
  },
  statusBadgeText: {
    ...typography.styles.caption,
    fontWeight: '700',
    fontSize: 11,
  },
});


