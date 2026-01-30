/**
 * Cart Screen - simple cart list with checkout CTA
 */
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, Image, TouchableOpacity, Alert, useColorScheme, ActivityIndicator } from 'react-native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import * as Haptics from 'react-native-haptic-feedback';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { getButtonBackgroundColor } from '../../theme/colors';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCartStore, cartService, type ApiCartItem } from '../../services';

type CartNav = StackNavigationProp<RootStackParamList>;

export const CartScreen: React.FC = () => {
  const navigation = useNavigation<CartNav>();
  const [apiCart, setApiCart] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const colorScheme = useColorScheme();
  const isLightMode = colorScheme === 'light';

  // Fetch cart from API
  const fetchCart = async () => {
    try {
      setIsLoading(true);
      const cart = await cartService.getCart();
      // Normalize: support { items, total } or { data: { items, total } } or array
      const raw = cart as any;
      if (raw && (Array.isArray(raw.items) || Array.isArray(raw.data?.items))) {
        setApiCart({
          items: raw.items ?? raw.data?.items ?? [],
          total: typeof (raw.total ?? raw.data?.total) === 'number' ? (raw.total ?? raw.data?.total) : 0,
        });
      } else if (raw && typeof raw === 'object') {
        setApiCart({ items: raw.items ?? [], total: Number(raw.total) || 0 });
      } else {
        setApiCart({ items: [], total: 0 });
      }
    } catch (error: any) {
      console.error('Error fetching cart:', error);
      setApiCart({ items: [], total: 0 });
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch cart when screen is focused
  useFocusEffect(
    React.useCallback(() => {
      fetchCart();
    }, [])
  );

  const handleRemove = async (item: ApiCartItem) => {
    if (!item.productId) {
      Alert.alert('Error', 'Cannot remove item: missing product ID');
      return;
    }

    try {
      setIsUpdating(true);
      await cartService.removeItem(item.productId, 0);
      Haptics.trigger('impactLight');
      await fetchCart();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to remove item from cart');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleUpdateQuantity = async (item: ApiCartItem, newQuantity: number) => {
    if (!item.productId || newQuantity < 1) return;

    try {
      setIsUpdating(true);
      await cartService.updateItemQuantity(item.productId, newQuantity);
      await fetchCart();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to update quantity');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCheckout = () => {
    if (!apiCart || !apiCart.items || apiCart.items.length === 0) {
      Alert.alert('Cart is empty', 'Add products before checkout');
      return;
    }
    navigation.navigate('Checkout', { orderId: undefined });
  };

  const items = apiCart?.items || [];
  const total = apiCart?.total || 0;

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, isLightMode && styles.containerLight]} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} activeOpacity={0.7}>
            <Icon name="chevron-back" size={24} color={colors.neutral.black} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Cart</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary[500]} />
          <Text style={styles.loadingText}>Loading cart...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, isLightMode && styles.containerLight]} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <Icon name="chevron-back" size={24} color={colors.neutral.black} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Cart</Text>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        data={items}
        keyExtractor={(item, index) => item.itemId || item.productId || `item-${index}`}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const raw = item as any;
          const price = Number(raw.price ?? raw.unitPrice) || 0;
          const name = raw.productName ?? raw.name ?? raw.product?.name ?? 'Product';
          const image = raw.productImage ?? raw.image ?? raw.product?.image ?? raw.product?.images?.[0];
          const qty = Number(raw.quantity) || 1;
          return (
          <View style={[styles.card, isLightMode && styles.cardLight]}>
            <View style={styles.thumb}>
              {image ? (
                <Image source={{ uri: image }} style={styles.thumbImage} />
              ) : (
                <Icon name="cube-outline" size={32} color={colors.primary[500]} />
              )}
            </View>
            <View style={styles.info}>
              <Text style={styles.name} numberOfLines={1}>
                {name}
              </Text>
              <Text style={styles.price}>${price.toFixed(2)}</Text>
              <View style={styles.quantityContainer}>
                <TouchableOpacity
                  style={styles.quantityButton}
                  onPress={() => handleUpdateQuantity(item, qty - 1)}
                  disabled={isUpdating || qty <= 1}
                >
                  <Icon name="remove" size={16} color={colors.neutral.black} />
                </TouchableOpacity>
              <Text style={styles.qty}>Qty: {qty}</Text>
                <TouchableOpacity
                  style={styles.quantityButton}
                  onPress={() => handleUpdateQuantity(item, qty + 1)}
                  disabled={isUpdating}
                >
                  <Icon name="add" size={16} color={colors.neutral.black} />
                </TouchableOpacity>
              </View>
            </View>
            <TouchableOpacity
              style={styles.remove}
              onPress={() => handleRemove(item)}
              activeOpacity={0.7}
              disabled={isUpdating}
            >
              {isUpdating ? (
                <ActivityIndicator size="small" color={colors.error[500]} />
              ) : (
              <Icon name="trash" size={20} color={colors.error[500]} />
              )}
            </TouchableOpacity>
          </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Icon name="cart-outline" size={48} color={colors.neutral[400]} />
            <Text style={styles.emptyText}>Your cart is empty</Text>
          </View>
        }
      />

      {apiCart && (
      <View style={styles.footer}>
        <View>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>${total.toFixed(2)}</Text>
        </View>
        <TouchableOpacity 
          style={[styles.checkoutButton, { backgroundColor: getButtonBackgroundColor(colorScheme) }]} 
          onPress={handleCheckout} 
          activeOpacity={0.9}
            disabled={!items.length}
        >
          <Text style={styles.checkoutText}>Go to Checkout</Text>
        </TouchableOpacity>
      </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral.white,
  },
  containerLight: {
    backgroundColor: colors.light.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[4],
  },
  backButton: {
    padding: spacing[2],
  },
  headerTitle: {
    ...typography.styles.h6,
    color: colors.neutral.black,
    fontWeight: '800',
  },
  listContent: {
    padding: spacing[4],
    gap: spacing[3],
    paddingBottom: spacing[16],
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.xl,
    padding: spacing[3],
    ...shadows.sm,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    gap: spacing[3],
  },
  cardLight: {
    backgroundColor: colors.light.background,
  },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.neutral[100],
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  info: {
    flex: 1,
    gap: spacing[1],
  },
  name: {
    ...typography.styles.body,
    color: colors.neutral.black,
    fontWeight: '700',
  },
  price: {
    ...typography.styles.body,
    color: colors.primary[500],
    fontWeight: '700',
  },
  qty: {
    ...typography.styles.bodySmall,
    color: colors.neutral[600],
    marginHorizontal: spacing[2],
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing[1],
  },
  quantityButton: {
    padding: spacing[1],
    borderRadius: borderRadius.sm,
    backgroundColor: colors.neutral[100],
  },
  remove: {
    padding: spacing[2],
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[3],
  },
  loadingText: {
    ...typography.styles.body,
    color: colors.neutral[600],
  },
  empty: {
    alignItems: 'center',
    marginTop: spacing[10],
    gap: spacing[2],
  },
  emptyText: {
    ...typography.styles.body,
    color: colors.neutral[500],
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[4],
    borderTopWidth: 1,
    borderTopColor: colors.neutral[200],
    backgroundColor: colors.light.background,
  },
  totalLabel: {
    ...typography.styles.bodySmall,
    color: colors.neutral[600],
  },
  totalValue: {
    ...typography.styles.h5,
    color: colors.neutral.black,
    fontWeight: '800',
  },
  checkoutButton: {
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
    borderRadius: borderRadius.full,
  },
  checkoutText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '800',
  },
});



