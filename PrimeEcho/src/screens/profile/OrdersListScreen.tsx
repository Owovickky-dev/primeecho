/**
 * Order Management Screen
 * Comprehensive order management with status updates, filtering, and search
 */

import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  useColorScheme,
  Alert,
  Modal,
  ActivityIndicator,
  RefreshControl,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { orderService, type Order as ApiOrder } from '../../services';

type OrdersListScreenNavigationProp = StackNavigationProp<RootStackParamList, 'OrdersList'>;

interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail?: string;
  customerAvatar?: string;
  items: Array<{
    id: string;
    name: string;
    quantity: number;
    price: number;
    productImage?: string;
  }>;
  totalPrice: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'disputed';
  orderDate: string;
  deliveryDays?: number;
  shippingAddress?: string;
  paymentMethod?: string;
}

/** Raw API order shape: items[].product { name, images[] }, priceAtPurchase, shippingAddress { fullName }, totalAmount, dispute */
function normalizeOrder(o: ApiOrder & {
  _id?: string;
  totalAmount?: number;
  items?: Array<{
    _id?: string;
    productId?: string;
    product?: { name?: string; images?: string[] };
    name?: string;
    productName?: string;
    quantity?: number;
    price?: number;
    priceAtPurchase?: number;
  }>;
  shippingAddress?: string | ShippingAddressObj;
  billingAddress?: string | ShippingAddressObj;
  dispute?: { isDisputed?: boolean };
}): Order {
  const id = (o as { _id?: string })._id || o.id || '';
  const orderDate = o.orderDate || o.createdAt || '';
  const totalPrice = (o as { totalAmount?: number }).totalAmount != null
    ? (o as { totalAmount?: number }).totalAmount
    : o.totalPrice != null ? o.totalPrice : (o.total != null ? o.total : 0);
  const rawItems = o.items || [];
  const items = rawItems.map((it, i) => {
    const prod = (it as { product?: { name?: string; images?: string[]; image?: string; thumbnail?: string } }).product;
    const name = prod && typeof prod === 'object' && prod.name != null
      ? prod.name
      : (it as { name?: string }).name != null
        ? (it as { name?: string }).name
        : (it as { productName?: string }).productName != null
          ? (it as { productName?: string }).productName
          : 'Item';
    const price = typeof (it as { priceAtPurchase?: number }).priceAtPurchase === 'number'
      ? (it as { priceAtPurchase?: number }).priceAtPurchase
      : typeof it.price === 'number' ? it.price : 0;
    const productImage =
      (prod && Array.isArray(prod.images) && prod.images.length > 0 ? prod.images[0] : undefined) ??
      (prod && typeof prod === 'object' ? (prod as { image?: string }).image ?? (prod as { thumbnail?: string }).thumbnail : undefined) ??
      (it as { productImage?: string }).productImage ??
      (it as { image?: string }).image ??
      (it as { thumbnail?: string }).thumbnail;
    return {
      id: (it as { _id?: string })._id || (it as { id?: string }).id || it.productId || String(i),
      name: typeof name === 'string' ? name : 'Item',
      quantity: it.quantity || 0,
      price: Number(price) || 0,
      productImage,
    };
  });
  let rawStatus = (o.status || 'pending').toLowerCase();
  if ((o as { dispute?: { isDisputed?: boolean } }).dispute && (o as { dispute?: { isDisputed?: boolean } }).dispute.isDisputed) {
    rawStatus = 'disputed';
  }
  if (rawStatus === 'completed') rawStatus = 'delivered';
  const validStatus: Order['status'][] = ['pending', 'processing', 'shipped', 'delivered', 'cancelled', 'disputed'];
  const statusSafe = validStatus.includes(rawStatus as Order['status']) ? (rawStatus as Order['status']) : 'pending';

  const shipAddr = o.shippingAddress;
  const customerName = shipAddr != null && typeof shipAddr === 'object' && (shipAddr.fullName != null || shipAddr.fullname != null)
    ? (shipAddr.fullName != null ? shipAddr.fullName : shipAddr.fullname)
    : (o.customerName != null ? o.customerName : 'My order');

  return {
    id,
    orderNumber: o.orderNumber || `ORD-${id.slice(-6).toUpperCase()}`,
    customerName: customerName,
    customerEmail: o.customerEmail,
    items,
    totalPrice: Number(totalPrice) || 0,
    status: statusSafe,
    orderDate,
    deliveryDays: o.deliveryDays,
    shippingAddress: formatShippingAddress(shipAddr),
    paymentMethod: typeof o.paymentMethod === 'string' ? o.paymentMethod : (o.paymentMethod != null ? String(o.paymentMethod) : undefined),
  };
}

const statusOptions: Order['status'][] = ['pending', 'processing', 'shipped', 'delivered', 'cancelled', 'disputed'];

const RESOLUTION_OPTIONS: string[] = ['received', 'replacement', 'refund'];

const WEB3 = {
  bg: '#0A0A0A',
  surface: 'rgba(255, 255, 255, 0.04)',
  border: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.12)',
  accent: colors.accent.cyan,
  text: '#FFFFFF',
  textSecondary: 'rgba(255, 255, 255, 0.65)',
  glow: 'rgba(0, 229, 255, 0.15)',
};

function formatOrderDate(value: string): string {
  if (!value || typeof value !== 'string') return 'N/A';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString();
}

type ShippingAddressObj = {
  fullname?: string;
  fullName?: string;
  phone?: string;
  street?: string;
  city?: string;
  state?: string;
  country?: string;
  postalCode?: string;
};

function formatShippingAddress(addr: string | ShippingAddressObj | undefined): string {
  if (addr == null) return '';
  if (typeof addr === 'string') return addr;
  if (typeof addr !== 'object') return String(addr);
  const a = addr as ShippingAddressObj;
  const parts = [
    a.street,
    a.city,
    a.state,
    a.postalCode,
    a.country,
    a.fullName != null ? a.fullName : a.fullname,
    a.phone,
  ].filter(Boolean);
  return parts.join(', ');
}

export const OrdersListScreen: React.FC = () => {
  const navigation = useNavigation<OrdersListScreenNavigationProp>();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | Order['status']>('all');
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [deliveryDaysInput, setDeliveryDaysInput] = useState<string>('');
  const [statusChangeModal, setStatusChangeModal] = useState<{ visible: boolean; orderId: string | null }>({
    visible: false,
    orderId: null,
  });
  const [selectedNewStatus, setSelectedNewStatus] = useState<Order['status'] | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [disputeModal, setDisputeModal] = useState<{ visible: boolean; orderId: string | null }>({
    visible: false,
    orderId: null,
  });
  const [disputeReason, setDisputeReason] = useState('');
  const [disputingId, setDisputingId] = useState<string | null>(null);
  const [confirmDeliveryModal, setConfirmDeliveryModal] = useState<{ visible: boolean; orderId: string | null }>({
    visible: false,
    orderId: null,
  });
  const [selectedResolution, setSelectedResolution] = useState<string>('received');
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  const fetchMyOrders = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const list = await orderService.getMyOrders();
      setOrders(list.map(normalizeOrder));
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Failed to load orders';
      setError(message);
      setOrders([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchMyOrders();
    }, [fetchMyOrders])
  );

  // Filter and search orders
  const filteredOrders = useMemo(() => {
    let filtered = orders;

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter((order) => order.status === statusFilter);
    }

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (order) =>
          order.orderNumber.toLowerCase().includes(query) ||
          order.customerName.toLowerCase().includes(query) ||
          (order.customerEmail && order.customerEmail.toLowerCase().includes(query))
      );
    }

    // Sort by date (newest first)
    return filtered.sort((a, b) => {
      const tA = new Date(a.orderDate).getTime();
      const tB = new Date(b.orderDate).getTime();
      return (Number.isNaN(tB) ? 0 : tB) - (Number.isNaN(tA) ? 0 : tA);
    });
  }, [orders, statusFilter, searchQuery]);

  // Calculate statistics
  const stats = useMemo(() => {
    const total = orders.length;
    const pending = orders.filter((o) => o.status === 'pending').length;
    const processing = orders.filter((o) => o.status === 'processing').length;
    const shipped = orders.filter((o) => o.status === 'shipped').length;
    const delivered = orders.filter((o) => o.status === 'delivered').length;
    const totalRevenue = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + (Number(o.totalPrice) || 0), 0);

    return { total, pending, processing, shipped, delivered, totalRevenue };
  }, [orders]);

  const getStatusColor = (status: Order['status']) => {
    switch (status) {
      case 'pending':
        return colors.warning[500];
      case 'processing':
        return colors.primary[500];
      case 'shipped':
        return colors.info[500];
      case 'delivered':
        return colors.success[500];
      case 'cancelled':
        return colors.error[500];
      case 'disputed':
        return colors.warning[600];
      default:
        return colors.neutral[500];
    }
  };

  const getStatusIcon = (status: Order['status']) => {
    switch (status) {
      case 'pending':
        return 'time-outline';
      case 'processing':
        return 'hourglass-outline';
      case 'shipped':
        return 'car-outline';
      case 'delivered':
        return 'checkmark-circle-outline';
      case 'cancelled':
        return 'close-circle-outline';
      case 'disputed':
        return 'alert-circle-outline';
      default:
        return 'ellipse-outline';
    }
  };

  const handleSetDeliveryDays = (orderId: string) => {
    const days = parseInt(deliveryDaysInput, 10);
    if (isNaN(days) || days < 1) {
      Alert.alert('Invalid Input', 'Please enter a valid number of days (minimum 1)');
      return;
    }

    setOrders((prevOrders) =>
      prevOrders.map((order) =>
        order.id === orderId ? { ...order, deliveryDays: days } : order
      )
    );
    setEditingOrderId(null);
    setDeliveryDaysInput('');
    Alert.alert('Success', `Delivery days set to ${days} days`);
  };

  const handleStatusChange = () => {
    if (!statusChangeModal.orderId || !selectedNewStatus) return;

    setOrders((prevOrders) =>
      prevOrders.map((order) =>
        order.id === statusChangeModal.orderId ? { ...order, status: selectedNewStatus } : order
      )
    );
    setStatusChangeModal({ visible: false, orderId: null });
    setSelectedNewStatus(null);
    Alert.alert('Success', `Order status updated to ${selectedNewStatus}`);
  };

  const openStatusChangeModal = (orderId: string, currentStatus: Order['status']) => {
    setStatusChangeModal({ visible: true, orderId });
    setSelectedNewStatus(currentStatus);
  };

  const startEditing = (order: Order) => {
    setEditingOrderId(order.id);
    setDeliveryDaysInput(order.deliveryDays != null ? String(order.deliveryDays) : '');
  };

  const cancelEditing = () => {
    setEditingOrderId(null);
    setDeliveryDaysInput('');
  };

  const handleCancelOrder = (orderId: string) => {
    Alert.alert('Cancel Order', 'Are you sure you want to cancel this order?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes, Cancel',
        style: 'destructive',
        onPress: async () => {
          setCancellingId(orderId);
          try {
            await orderService.cancelOrder(orderId);
            setOrders((prevOrders) =>
              prevOrders.map((order) =>
                order.id === orderId ? { ...order, status: 'cancelled' } : order
              )
            );
            Alert.alert('Success', 'Order has been cancelled');
          } catch (error: unknown) {
            const message = error instanceof Error ? error.message : 'Failed to cancel order';
            Alert.alert('Error', message);
          } finally {
            setCancellingId(null);
          }
        },
      },
    ]);
  };

  const openDisputeModal = (orderId: string) => {
    setDisputeModal({ visible: true, orderId });
    setDisputeReason('');
  };

  const closeDisputeModal = () => {
    setDisputeModal({ visible: false, orderId: null });
    setDisputeReason('');
  };

  const handleSubmitDispute = async () => {
    const orderId = disputeModal.orderId;
    if (!orderId || !disputeReason.trim()) {
      Alert.alert('Required', 'Please enter a reason for the dispute.');
      return;
    }
    setDisputingId(orderId);
    try {
      await orderService.disputeOrder(orderId, disputeReason.trim());
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'disputed' as const } : o))
      );
      closeDisputeModal();
      Alert.alert('Submitted', 'Your dispute has been submitted. We will review it shortly.');
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Failed to submit dispute';
      Alert.alert('Error', message);
    } finally {
      setDisputingId(null);
    }
  };

  const openConfirmDeliveryModal = (orderId: string) => {
    setConfirmDeliveryModal({ visible: true, orderId });
    setSelectedResolution('received');
  };

  const closeConfirmDeliveryModal = () => {
    setConfirmDeliveryModal({ visible: false, orderId: null });
    setSelectedResolution('');
  };

  const handleConfirmDelivery = async () => {
    const orderId = confirmDeliveryModal.orderId;
    if (!orderId || !selectedResolution.trim()) {
      Alert.alert('Required', 'Please select a resolution.');
      return;
    }
    setConfirmingId(orderId);
    try {
      await orderService.confirmDelivery(orderId, selectedResolution.trim());
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'delivered' as const } : o))
      );
      closeConfirmDeliveryModal();
      Alert.alert('Done', 'Delivery confirmed.');
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Failed to confirm delivery';
      Alert.alert('Error', message);
    } finally {
      setConfirmingId(null);
    }
  };

  return (
    <View style={[styles.container, styles.web3Container]}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <Icon name="chevron-back" size={24} color={WEB3.text} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, styles.web3HeaderTitle]}>Order Management</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => fetchMyOrders(true)} tintColor={WEB3.accent} />
          }
        >
          {loading && !refreshing ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={WEB3.accent} />
              <Text style={[styles.loadingText, styles.web3TextSecondary]}>Loading your orders...</Text>
            </View>
          ) : error ? (
            <View style={styles.errorContainer}>
              <Icon name="alert-circle-outline" size={48} color={colors.error[500]} />
              <Text style={[styles.errorText, styles.web3TextSecondary]}>{error}</Text>
              <TouchableOpacity style={[styles.retryButton, styles.web3RetryButton]} onPress={() => fetchMyOrders()} activeOpacity={0.7}>
                <Text style={styles.retryButtonText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
          {/* Statistics Cards */}
          <View style={styles.statsContainer}>
            <View style={[styles.statCard, styles.web3StatCard]}>
              <Text style={[styles.statValue, styles.web3StatValue]}>{stats.total}</Text>
              <Text style={[styles.statLabel, styles.web3StatLabel]}>Total Orders</Text>
            </View>
            <View style={[styles.statCard, styles.web3StatCard]}>
              <Text style={[styles.statValue, styles.web3StatValue]}>${(Number(stats.totalRevenue) || 0).toFixed(2)}</Text>
              <Text style={[styles.statLabel, styles.web3StatLabel]}>Revenue</Text>
            </View>
            <View style={[styles.statCard, styles.web3StatCard]}>
              <Text style={[styles.statValue, styles.web3StatValue]}>{stats.pending}</Text>
              <Text style={[styles.statLabel, styles.web3StatLabel]}>Pending</Text>
            </View>
          </View>

          {/* Search Bar */}
          <View style={[styles.searchContainer, styles.web3SearchContainer]}>
            <Icon name="search-outline" size={20} color={WEB3.textSecondary} />
            <TextInput
              style={[styles.searchInput, styles.web3SearchInput]}
              placeholder="Search by order number, customer name..."
              placeholderTextColor={WEB3.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} activeOpacity={0.7}>
                <Icon name="close-circle" size={20} color={WEB3.textSecondary} />
              </TouchableOpacity>
            )}
          </View>

          {/* Status Filter Tabs */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterContainer}>
            {(['all', ...statusOptions] as const).map((status) => (
              <TouchableOpacity
                key={status}
                style={[
                  styles.filterButton,
                  styles.web3FilterButton,
                  statusFilter === status && styles.web3FilterButtonActive,
                ]}
                onPress={() => setStatusFilter(status)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.filterButtonText,
                    styles.web3FilterButtonText,
                    statusFilter === status && styles.web3FilterButtonTextActive,
                  ]}
                >
                  {status === 'all' ? 'All' : status.charAt(0).toUpperCase() + status.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Orders List */}
          {filteredOrders.length === 0 ? (
            <View style={styles.emptyState}>
              <Icon name="cart-outline" size={64} color={WEB3.textSecondary} />
              <Text style={[styles.emptyStateText, styles.web3TextSecondary]}>
                {searchQuery || statusFilter !== 'all' ? 'No orders found' : 'No orders yet'}
              </Text>
            </View>
          ) : (
            filteredOrders.map((order) => (
              <View key={order.id} style={[styles.orderCard, styles.web3OrderCard]}>
                {/* Order Header */}
                <View style={styles.orderHeader}>
                  <View style={styles.orderHeaderLeft}>
                    <Text style={[styles.orderNumber, styles.web3OrderNumber]}>
                      {order.orderNumber}
                    </Text>
                    <TouchableOpacity
                      style={[
                        styles.statusBadge,
                        { backgroundColor: `${getStatusColor(order.status)}20` },
                      ]}
                      onPress={() => openStatusChangeModal(order.id, order.status)}
                      activeOpacity={0.7}
                    >
                      <Icon
                        name={getStatusIcon(order.status)}
                        size={14}
                        color={getStatusColor(order.status)}
                      />
                      <Text
                        style={[
                          styles.statusText,
                          { color: getStatusColor(order.status) },
                        ]}
                      >
                        {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                      </Text>
                      <Icon name="chevron-down" size={12} color={getStatusColor(order.status)} />
                    </TouchableOpacity>
                  </View>
                  <Text style={[styles.orderDate, styles.web3OrderDate]}>
                    {formatOrderDate(order.orderDate)}
                  </Text>
                </View>

                {/* Customer Info */}
                <View style={styles.customerInfo}>
                  <Icon name="person-outline" size={16} color={WEB3.textSecondary} />
                  <View style={styles.customerDetails}>
                    <Text style={[styles.customerName, styles.web3CustomerName]}>
                      {order.customerName}
                    </Text>
                    {order.customerEmail ? (
                      <Text style={[styles.customerEmail, styles.web3TextSecondary]}>
                        {order.customerEmail}
                      </Text>
                    ) : null}
                  </View>
                </View>

                {/* Order Items */}
                <View style={[styles.itemsContainer, styles.web3ItemsContainer]}>
                  {order.items.map((item) => (
                    <View key={item.id} style={styles.orderItem}>
                      <View style={styles.orderItemThumbWrap}>
                        {item.productImage ? (
                          <Image source={{ uri: item.productImage }} style={styles.orderItemThumb} />
                        ) : (
                          <View style={[styles.orderItemThumbPlaceholder, styles.web3ItemThumbPlaceholder]}>
                            <Icon name="cube-outline" size={20} color={WEB3.textSecondary} />
                          </View>
                        )}
                      </View>
                      <View style={styles.orderItemLeft}>
                        <Text style={[styles.itemName, styles.web3ItemName]}>
                          {item.name}
                        </Text>
                        <Text style={[styles.itemQuantity, styles.web3TextSecondary]}>
                          Qty: {item.quantity} × ${item.price.toFixed(2)}
                        </Text>
                      </View>
                      <Text style={[styles.itemPrice, styles.web3ItemPrice]}>
                        ${(item.price * item.quantity).toFixed(2)}
                      </Text>
                    </View>
                  ))}
                </View>

                {/* Order Details */}
                {(order.shippingAddress || order.paymentMethod) ? (
                  <View style={[styles.orderDetailsContainer, styles.web3DetailsBorder]}>
                    {order.shippingAddress ? (
                      <View style={styles.detailRow}>
                        <Icon name="location-outline" size={14} color={WEB3.textSecondary} />
                        <Text style={[styles.detailText, styles.web3DetailText]} numberOfLines={1}>
                          {order.shippingAddress}
                        </Text>
                      </View>
                    ) : null}
                    {order.paymentMethod ? (
                      <View style={styles.detailRow}>
                        <Icon name="card-outline" size={14} color={WEB3.textSecondary} />
                        <Text style={[styles.detailText, styles.web3DetailText]}>
                          {order.paymentMethod}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}

                {/* Total Price */}
                <View style={[styles.totalContainer, styles.web3DetailsBorder]}>
                  <Text style={[styles.totalLabel, styles.web3TotalLabel]}>Total:</Text>
                  <Text style={[styles.totalPrice, styles.web3TotalPrice]}>
                    ${(Number(order.totalPrice) || 0).toFixed(2)}
                  </Text>
                </View>

                {/* Delivery Days Section */}
                <View style={[styles.deliverySection, styles.web3DetailsBorder]}>
                  {editingOrderId === order.id ? (
                    <View style={styles.deliveryInputContainer}>
                      <TextInput
                        style={[styles.deliveryInput, styles.web3DeliveryInput]}
                        value={deliveryDaysInput}
                        onChangeText={setDeliveryDaysInput}
                        placeholder="Enter days"
                        placeholderTextColor={WEB3.textSecondary}
                        keyboardType="numeric"
                        autoFocus
                      />
                      <TouchableOpacity
                        style={[styles.actionButton, { backgroundColor: colors.success[500] }]}
                        onPress={() => handleSetDeliveryDays(order.id)}
                        activeOpacity={0.7}
                      >
                        <Icon name="checkmark" size={18} color={colors.neutral.white} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.actionButton, { backgroundColor: colors.error[500] }]}
                        onPress={cancelEditing}
                        activeOpacity={0.7}
                      >
                        <Icon name="close" size={18} color={colors.neutral.white} />
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View style={styles.deliveryDisplayContainer}>
                      <View style={styles.deliveryInfo}>
                        <Icon name="time-outline" size={18} color={WEB3.accent} />
                        <Text style={[styles.deliveryLabel, styles.web3DeliveryLabel]}>
                          Delivery Days:
                        </Text>
                        <Text style={[styles.deliveryValue, styles.web3DeliveryValue]}>
                          {order.deliveryDays ? `${order.deliveryDays} days` : 'Not set'}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={[styles.editButton, styles.web3EditButton]}
                        onPress={() => startEditing(order)}
                        activeOpacity={0.7}
                      >
                        <Icon name="create-outline" size={18} color={WEB3.accent} />
                        <Text style={[styles.editButtonText, { color: WEB3.accent }]}>
                          {order.deliveryDays ? 'Edit' : 'Set'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>

                {/* Action Buttons */}
                <View style={styles.actionsContainer}>
                  {order.status !== 'cancelled' && order.status !== 'delivered' && order.status !== 'disputed' && (
                    <TouchableOpacity
                      style={[
                        styles.actionButtonLarge,
                        { backgroundColor: `${colors.error[500]}15` },
                        cancellingId === order.id && styles.actionButtonDisabled,
                      ]}
                      onPress={() => handleCancelOrder(order.id)}
                      activeOpacity={0.7}
                      disabled={cancellingId === order.id}
                    >
                      <Icon name="close-circle-outline" size={18} color={colors.error[500]} />
                      <Text style={[styles.actionButtonText, { color: colors.error[500] }]}>
                        {cancellingId === order.id ? 'Cancelling...' : 'Cancel Order'}
                      </Text>
                    </TouchableOpacity>
                  )}
                  {order.status !== 'cancelled' && order.status !== 'disputed' && (
                    <TouchableOpacity
                      style={[
                        styles.actionButtonLarge,
                        styles.actionButtonSecondary,
                        { backgroundColor: `${colors.warning[500]}15` },
                        disputingId === order.id && styles.actionButtonDisabled,
                      ]}
                      onPress={() => openDisputeModal(order.id)}
                      activeOpacity={0.7}
                      disabled={disputingId === order.id}
                    >
                      <Icon name="alert-circle-outline" size={18} color={colors.warning[600]} />
                      <Text style={[styles.actionButtonText, { color: colors.warning[600] }]}>
                        {disputingId === order.id ? 'Submitting...' : 'Dispute'}
                      </Text>
                    </TouchableOpacity>
                  )}
                  {(order.status === 'shipped' || order.status === 'delivered') && (
                    <TouchableOpacity
                      style={[
                        styles.actionButtonLarge,
                        styles.actionButtonSecondary,
                        { backgroundColor: `${colors.success[500]}15` },
                        confirmingId === order.id && styles.actionButtonDisabled,
                      ]}
                      onPress={() => openConfirmDeliveryModal(order.id)}
                      activeOpacity={0.7}
                      disabled={confirmingId === order.id}
                    >
                      <Icon name="checkmark-done-outline" size={18} color={colors.success[600]} />
                      <Text style={[styles.actionButtonText, { color: colors.success[600] }]}>
                        {confirmingId === order.id ? 'Confirming...' : 'Confirm delivery'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))
          )}
            </>
          )}
        </ScrollView>
      </SafeAreaView>

      {/* Status Change Modal */}
      <Modal
        visible={statusChangeModal.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setStatusChangeModal({ visible: false, orderId: null })}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, styles.web3ModalContent]}>
            <Text style={[styles.modalTitle, styles.web3ModalTitle]}>Change Order Status</Text>
            <ScrollView style={styles.statusOptionsContainer}>
              {statusOptions.map((status) => (
                <TouchableOpacity
                  key={status}
                  style={[
                    styles.statusOption,
                    styles.web3StatusOption,
                    selectedNewStatus === status && styles.web3StatusOptionSelected,
                  ]}
                  onPress={() => setSelectedNewStatus(status)}
                  activeOpacity={0.7}
                >
                  <View style={styles.statusOptionLeft}>
                    <View
                      style={[
                        styles.statusOptionIcon,
                        { backgroundColor: `${getStatusColor(status)}20` },
                      ]}
                    >
                      <Icon name={getStatusIcon(status)} size={20} color={getStatusColor(status)} />
                    </View>
                    <Text style={[styles.statusOptionText, styles.web3StatusOptionText]}>
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </Text>
                  </View>
                  {selectedNewStatus === status ? (
                    <Icon name="checkmark-circle" size={24} color={WEB3.accent} />
                  ) : null}
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.web3ModalButtonCancel]}
                onPress={() => setStatusChangeModal({ visible: false, orderId: null })}
                activeOpacity={0.7}
              >
                <Text style={[styles.modalButtonText, styles.web3ModalButtonText]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.web3ModalButtonConfirm]}
                onPress={handleStatusChange}
                activeOpacity={0.7}
                disabled={!selectedNewStatus}
              >
                <Text style={styles.modalButtonTextConfirm}>Update Status</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Dispute Order Modal */}
      <Modal
        visible={disputeModal.visible}
        transparent
        animationType="fade"
        onRequestClose={closeDisputeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, styles.web3ModalContent]}>
            <Text style={[styles.modalTitle, styles.web3ModalTitle]}>Dispute Order</Text>
            <Text style={[styles.modalSubtitle, styles.web3ModalSubtitle]}>
              Please describe the reason for your dispute (e.g. item not received, wrong item, damaged).
            </Text>
            <TextInput
              style={[styles.disputeInput, styles.web3DisputeInput]}
              placeholder="e.g. I didn't get the package"
              placeholderTextColor={WEB3.textSecondary}
              value={disputeReason}
              onChangeText={setDisputeReason}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              editable={!disputingId}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.web3ModalButtonCancel]}
                onPress={closeDisputeModal}
                activeOpacity={0.7}
                disabled={!!disputingId}
              >
                <Text style={[styles.modalButtonText, styles.web3ModalButtonText]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.web3ModalButtonConfirm, disputingId ? styles.actionButtonDisabled : null]}
                onPress={handleSubmitDispute}
                activeOpacity={0.7}
                disabled={!!disputingId || !disputeReason.trim()}
              >
                <Text style={styles.modalButtonTextConfirm}>
                  {disputingId ? 'Submitting...' : 'Submit Dispute'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Confirm Delivery Modal */}
      <Modal
        visible={confirmDeliveryModal.visible}
        transparent
        animationType="fade"
        onRequestClose={closeConfirmDeliveryModal}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, styles.web3ModalContent]}>
            <Text style={[styles.modalTitle, styles.web3ModalTitle]}>Confirm delivery</Text>
            <Text style={[styles.modalSubtitle, styles.web3ModalSubtitle]}>
              How would you like to resolve this order?
            </Text>
            <View style={styles.resolutionOptions}>
              {RESOLUTION_OPTIONS.map((opt) => (
                <TouchableOpacity
                  key={opt}
                  style={[
                    styles.resolutionOption,
                    styles.web3ResolutionOption,
                    selectedResolution === opt ? styles.web3ResolutionOptionSelected : null,
                  ]}
                  onPress={() => setSelectedResolution(opt)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.resolutionOptionText, styles.web3ResolutionOptionText]}>
                    {opt.charAt(0).toUpperCase() + opt.slice(1)}
                  </Text>
                  {selectedResolution === opt ? (
                    <Icon name="checkmark-circle" size={22} color={WEB3.accent} />
                  ) : null}
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.web3ModalButtonCancel]}
                onPress={closeConfirmDeliveryModal}
                activeOpacity={0.7}
                disabled={!!confirmingId}
              >
                <Text style={[styles.modalButtonText, styles.web3ModalButtonText]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.web3ModalButtonConfirm, confirmingId ? styles.actionButtonDisabled : null]}
                onPress={handleConfirmDelivery}
                activeOpacity={0.7}
                disabled={!!confirmingId}
              >
                <Text style={styles.modalButtonTextConfirm}>
                  {confirmingId ? 'Confirming...' : 'Confirm'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.light.background,
  },
  containerDark: {
    backgroundColor: colors.dark.background,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[4],
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...typography.styles.h5,
    color: colors.neutral.black,
    fontWeight: '700',
  },
  headerTitleDark: {
    color: colors.neutral.white,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing[4],
    paddingBottom: spacing[8],
  },
  statsContainer: {
    flexDirection: 'row',
    gap: spacing[3],
    marginBottom: spacing[4],
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.xl,
    padding: spacing[3],
    alignItems: 'center',
    ...shadows.sm,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  statCardDark: {
    backgroundColor: colors.dark.surface,
    borderColor: colors.dark.border,
  },
  statValue: {
    ...typography.styles.h5,
    color: colors.primary[500],
    fontWeight: '800',
    marginBottom: spacing[1],
  },
  statValueDark: {
    color: colors.primary[400],
  },
  statLabel: {
    ...typography.styles.bodySmall,
    color: colors.neutral[600],
    fontSize: 11,
  },
  statLabelDark: {
    color: colors.dark.textSecondary,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    marginBottom: spacing[4],
    borderWidth: 1,
    borderColor: colors.neutral[200],
    gap: spacing[2],
  },
  searchContainerDark: {
    backgroundColor: colors.dark.surface,
    borderColor: colors.dark.border,
  },
  searchInput: {
    flex: 1,
    ...typography.styles.body,
    color: colors.neutral.black,
    padding: 0,
  },
  searchInputDark: {
    color: colors.neutral.white,
  },
  filterContainer: {
    marginBottom: spacing[4],
  },
  filterButton: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.lg,
    backgroundColor: colors.neutral.white,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    marginRight: spacing[2],
  },
  filterButtonDark: {
    backgroundColor: colors.dark.surface,
    borderColor: colors.dark.border,
  },
  filterButtonActive: {
    backgroundColor: colors.primary[500],
    borderColor: colors.primary[500],
  },
  filterButtonText: {
    ...typography.styles.bodySmall,
    color: colors.neutral[600],
    fontWeight: '600',
  },
  filterButtonTextDark: {
    color: colors.dark.textSecondary,
  },
  filterButtonTextActive: {
    color: colors.neutral.white,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[12],
  },
  emptyStateText: {
    ...typography.styles.body,
    color: colors.neutral[600],
    marginTop: spacing[4],
  },
  emptyStateTextDark: {
    color: colors.dark.textSecondary,
  },
  loadingContainer: {
    flex: 1,
    paddingVertical: spacing[12],
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    ...typography.styles.body,
    color: colors.neutral[600],
    marginTop: spacing[3],
  },
  loadingTextDark: {
    color: colors.dark.textSecondary,
  },
  errorContainer: {
    flex: 1,
    paddingVertical: spacing[12],
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    ...typography.styles.body,
    color: colors.neutral[700],
    marginTop: spacing[3],
    textAlign: 'center',
  },
  errorTextDark: {
    color: colors.dark.textSecondary,
  },
  retryButton: {
    marginTop: spacing[4],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    backgroundColor: colors.primary[500],
    borderRadius: borderRadius.md,
  },
  retryButtonText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '600',
  },
  orderCard: {
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.xl,
    padding: spacing[4],
    marginBottom: spacing[4],
    ...shadows.sm,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  orderCardDark: {
    backgroundColor: colors.dark.surface,
    borderColor: colors.dark.border,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[3],
  },
  orderHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    flex: 1,
  },
  orderNumber: {
    ...typography.styles.h6,
    color: colors.neutral.black,
    fontWeight: '700',
  },
  orderNumberDark: {
    color: colors.neutral.white,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.md,
  },
  statusText: {
    ...typography.styles.bodySmall,
    fontWeight: '600',
    fontSize: 11,
  },
  orderDate: {
    ...typography.styles.bodySmall,
    color: colors.neutral[600],
  },
  orderDateDark: {
    color: colors.dark.textSecondary,
  },
  customerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    marginBottom: spacing[3],
  },
  customerDetails: {
    flex: 1,
  },
  customerName: {
    ...typography.styles.body,
    color: colors.neutral[700],
    fontWeight: '600',
  },
  customerNameDark: {
    color: colors.dark.textSecondary,
  },
  customerEmail: {
    ...typography.styles.bodySmall,
    color: colors.neutral[600],
    marginTop: spacing[1],
  },
  customerEmailDark: {
    color: colors.dark.textSecondary,
  },
  itemsContainer: {
    marginBottom: spacing[3],
    paddingTop: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.neutral[100],
  },
  orderItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[2],
  },
  orderItemThumbWrap: {
    marginRight: spacing[3],
  },
  orderItemThumb: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.neutral[100],
  },
  orderItemThumbPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.neutral[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderItemLeft: {
    flex: 1,
  },
  itemName: {
    ...typography.styles.body,
    color: colors.neutral.black,
    fontWeight: '600',
    marginBottom: spacing[1],
  },
  itemNameDark: {
    color: colors.neutral.white,
  },
  itemQuantity: {
    ...typography.styles.bodySmall,
    color: colors.neutral[600],
  },
  itemQuantityDark: {
    color: colors.dark.textSecondary,
  },
  itemPrice: {
    ...typography.styles.body,
    color: colors.neutral.black,
    fontWeight: '700',
  },
  itemPriceDark: {
    color: colors.neutral.white,
  },
  orderDetailsContainer: {
    marginBottom: spacing[3],
    paddingTop: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.neutral[100],
    gap: spacing[2],
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  detailText: {
    ...typography.styles.bodySmall,
    color: colors.neutral[600],
    flex: 1,
  },
  detailTextDark: {
    color: colors.dark.textSecondary,
  },
  totalContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing[3],
    marginTop: spacing[2],
    borderTopWidth: 1,
    borderTopColor: colors.neutral[100],
  },
  totalLabel: {
    ...typography.styles.h6,
    color: colors.neutral.black,
    fontWeight: '700',
  },
  totalLabelDark: {
    color: colors.neutral.white,
  },
  totalPrice: {
    ...typography.styles.h5,
    color: colors.success[500],
    fontWeight: '800',
  },
  totalPriceDark: {
    color: colors.success[500],
  },
  deliverySection: {
    marginTop: spacing[3],
    paddingTop: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.neutral[100],
  },
  deliveryDisplayContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  deliveryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    flex: 1,
  },
  deliveryLabel: {
    ...typography.styles.body,
    color: colors.neutral.black,
    fontWeight: '600',
  },
  deliveryLabelDark: {
    color: colors.neutral.white,
  },
  deliveryValue: {
    ...typography.styles.body,
    color: colors.primary[500],
    fontWeight: '700',
  },
  deliveryValueDark: {
    color: colors.primary[400],
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.md,
    backgroundColor: `${colors.primary[500]}15`,
  },
  editButtonText: {
    ...typography.styles.bodySmall,
    fontWeight: '600',
  },
  deliveryInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  deliveryInput: {
    flex: 1,
    ...typography.styles.body,
    color: colors.neutral.black,
    backgroundColor: colors.neutral[50],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  deliveryInputDark: {
    color: colors.neutral.white,
    backgroundColor: colors.dark.surface,
    borderColor: colors.dark.border,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: spacing[3],
    paddingTop: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.neutral[100],
    gap: spacing[2],
  },
  actionButtonLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[4],
    borderRadius: borderRadius.md,
  },
  actionButtonSecondary: {},
  actionButtonText: {
    ...typography.styles.bodySmall,
    fontWeight: '600',
  },
  actionButtonDisabled: {
    opacity: 0.6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing[4],
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.xl,
    padding: spacing[4],
    ...shadows.lg,
  },
  modalContentDark: {
    backgroundColor: colors.dark.surface,
  },
  modalTitle: {
    ...typography.styles.h5,
    color: colors.neutral.black,
    fontWeight: '700',
    marginBottom: spacing[4],
  },
  modalTitleDark: {
    color: colors.neutral.white,
  },
  modalSubtitle: {
    ...typography.styles.bodySmall,
    color: colors.neutral[600],
    marginBottom: spacing[3],
  },
  modalSubtitleDark: {
    color: colors.dark.textSecondary,
  },
  disputeInput: {
    ...typography.styles.body,
    color: colors.neutral.black,
    backgroundColor: colors.neutral[50],
    borderWidth: 1,
    borderColor: colors.neutral[200],
    borderRadius: borderRadius.md,
    padding: spacing[3],
    minHeight: 100,
    marginBottom: spacing[4],
  },
  disputeInputDark: {
    color: colors.neutral.white,
    backgroundColor: colors.dark.surface,
    borderColor: colors.dark.border,
  },
  resolutionOptions: {
    marginBottom: spacing[4],
  },
  resolutionOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing[3],
    borderRadius: borderRadius.md,
    marginBottom: spacing[2],
    backgroundColor: colors.neutral[50],
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  resolutionOptionDark: {
    backgroundColor: colors.dark.surface,
    borderColor: colors.dark.border,
  },
  resolutionOptionSelected: {
    backgroundColor: `${colors.primary[500]}15`,
    borderColor: colors.primary[500],
  },
  resolutionOptionText: {
    ...typography.styles.body,
    color: colors.neutral.black,
    fontWeight: '600',
  },
  resolutionOptionTextDark: {
    color: colors.neutral.white,
  },
  statusOptionsContainer: {
    maxHeight: 300,
    marginBottom: spacing[4],
  },
  statusOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing[3],
    borderRadius: borderRadius.md,
    marginBottom: spacing[2],
    backgroundColor: colors.neutral[50],
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  statusOptionDark: {
    backgroundColor: colors.dark.surface,
    borderColor: colors.dark.border,
  },
  statusOptionSelected: {
    backgroundColor: `${colors.primary[500]}15`,
    borderColor: colors.primary[500],
  },
  statusOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    flex: 1,
  },
  statusOptionIcon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusOptionText: {
    ...typography.styles.body,
    color: colors.neutral.black,
    fontWeight: '600',
  },
  statusOptionTextDark: {
    color: colors.neutral.white,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  modalButton: {
    flex: 1,
    paddingVertical: spacing[3],
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalButtonCancel: {
    backgroundColor: colors.neutral[100],
  },
  modalButtonCancelDark: {
    backgroundColor: colors.dark.surface,
  },
  modalButtonConfirm: {
    backgroundColor: colors.primary[500],
  },
  modalButtonText: {
    ...typography.styles.body,
    color: colors.neutral.black,
    fontWeight: '600',
  },
  modalButtonTextDark: {
    color: colors.neutral.white,
  },
  modalButtonTextConfirm: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '600',
  },
  // Web3 theme – dark base, glass cards, cyan accents
  web3Container: {
    backgroundColor: WEB3.bg,
  },
  web3HeaderTitle: {
    color: WEB3.text,
  },
  web3TextSecondary: {
    color: WEB3.textSecondary,
  },
  web3RetryButton: {
    backgroundColor: WEB3.accent,
  },
  web3StatCard: {
    backgroundColor: WEB3.surface,
    borderColor: WEB3.border,
    borderWidth: 1,
  },
  web3StatValue: {
    color: WEB3.accent,
  },
  web3StatLabel: {
    color: WEB3.textSecondary,
  },
  web3SearchContainer: {
    backgroundColor: WEB3.surface,
    borderColor: WEB3.border,
    borderWidth: 1,
  },
  web3SearchInput: {
    color: WEB3.text,
  },
  web3FilterButton: {
    backgroundColor: WEB3.surface,
    borderColor: WEB3.border,
    borderWidth: 1,
  },
  web3FilterButtonActive: {
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    borderColor: WEB3.accent,
  },
  web3FilterButtonText: {
    color: WEB3.textSecondary,
  },
  web3FilterButtonTextActive: {
    color: WEB3.accent,
  },
  web3OrderCard: {
    backgroundColor: WEB3.surface,
    borderColor: WEB3.border,
    borderWidth: 1,
    borderLeftWidth: 3,
    borderLeftColor: WEB3.accent,
    shadowColor: WEB3.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 2,
  },
  web3OrderNumber: {
    color: WEB3.text,
  },
  web3OrderDate: {
    color: WEB3.textSecondary,
  },
  web3CustomerName: {
    color: WEB3.text,
  },
  web3ItemsContainer: {
    borderTopColor: WEB3.border,
  },
  web3ItemThumbPlaceholder: {
    backgroundColor: WEB3.surface,
  },
  web3ItemName: {
    color: WEB3.text,
  },
  web3ItemPrice: {
    color: WEB3.accent,
  },
  web3DetailsBorder: {
    borderTopColor: WEB3.border,
  },
  web3DetailText: {
    color: WEB3.textSecondary,
  },
  web3TotalLabel: {
    color: WEB3.text,
  },
  web3TotalPrice: {
    color: WEB3.accent,
  },
  web3DeliveryLabel: {
    color: WEB3.text,
  },
  web3DeliveryValue: {
    color: WEB3.accent,
  },
  web3EditButton: {
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
  },
  web3DeliveryInput: {
    color: WEB3.text,
    backgroundColor: WEB3.surface,
    borderColor: WEB3.border,
  },
  web3ModalContent: {
    backgroundColor: colors.dark.surface,
    borderWidth: 1,
    borderColor: WEB3.borderStrong,
  },
  web3ModalTitle: {
    color: WEB3.text,
  },
  web3ModalSubtitle: {
    color: WEB3.textSecondary,
  },
  web3StatusOption: {
    backgroundColor: WEB3.surface,
    borderColor: WEB3.border,
  },
  web3StatusOptionSelected: {
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    borderColor: WEB3.accent,
  },
  web3StatusOptionText: {
    color: WEB3.text,
  },
  web3ModalButtonCancel: {
    backgroundColor: WEB3.surface,
    borderWidth: 1,
    borderColor: WEB3.border,
  },
  web3ModalButtonText: {
    color: WEB3.text,
  },
  web3ModalButtonConfirm: {
    backgroundColor: WEB3.accent,
  },
  web3DisputeInput: {
    color: WEB3.text,
    backgroundColor: WEB3.surface,
    borderColor: WEB3.border,
  },
  web3ResolutionOption: {
    backgroundColor: WEB3.surface,
    borderColor: WEB3.border,
  },
  web3ResolutionOptionSelected: {
    backgroundColor: 'rgba(0, 229, 255, 0.12)',
    borderColor: WEB3.accent,
  },
  web3ResolutionOptionText: {
    color: WEB3.text,
  },
});
