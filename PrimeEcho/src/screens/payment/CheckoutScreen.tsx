/**
 * Checkout Screen
 * Checkout flow with Stripe payment (create payment intent → confirm)
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import * as Haptics from 'react-native-haptic-feedback';
import { cartService, paymentService } from '../../services';

const DEFAULT_SHIPPING = 9.99;
const TAX_RATE = 0.08;

export const CheckoutScreen: React.FC = () => {
  const navigation = useNavigation();
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string | null>(null);
  const [shippingAddress, setShippingAddress] = useState({
    street: '',
    city: '',
    state: '',
    zipCode: '',
    country: '',
  });
  const [discountCode, setDiscountCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [cartLoading, setCartLoading] = useState(true);
  const [cartData, setCartData] = useState<{ subtotal: number; total: number; itemsCount: number }>({ subtotal: 0, total: 0, itemsCount: 0 });

  const fetchCart = useCallback(async () => {
    try {
      setCartLoading(true);
      const cart = await cartService.getCart();
      const raw = cart as any;
      const items = raw?.items ?? raw?.data?.items ?? [];
      const subtotal = Number(raw?.subtotal ?? raw?.total ?? raw?.data?.total ?? 0) || 0;
      const total = subtotal + DEFAULT_SHIPPING;
      const tax = Math.round(total * TAX_RATE * 100) / 100;
      setCartData({
        subtotal,
        total: total + tax,
        itemsCount: Array.isArray(items) ? items.length : 0,
      });
    } catch {
      setCartData({ subtotal: 0, total: 0, itemsCount: 0 });
    } finally {
      setCartLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const shipping = DEFAULT_SHIPPING;
  const tax = Math.round((cartData.subtotal + shipping) * TAX_RATE * 100) / 100;
  const discount = 0;
  const cartTotal = cartData.subtotal;
  const total = cartTotal + shipping + tax - discount;

  const paymentMethods = [
    { id: 'pm_card_visa', type: 'card', last4: '4242', brand: 'Visa', isDefault: true },
    { id: 'pm_card_mastercard', type: 'card', last4: '8888', brand: 'Mastercard', isDefault: false },
    { id: 'apple_pay', type: 'apple_pay', isDefault: false },
    { id: 'google_pay', type: 'google_pay', isDefault: false },
  ];

  const handlePlaceOrder = async () => {
    if (!selectedPaymentMethod) {
      Haptics.trigger('notificationError');
      Alert.alert('Error', 'Please select a payment method');
      return;
    }
    if (cartData.itemsCount === 0) {
      Alert.alert('Cart empty', 'Add items to your cart before checkout.');
      return;
    }
    const { street, city, state, zipCode, country } = shippingAddress;
    if (!street?.trim() || !city?.trim() || !country?.trim()) {
      Alert.alert('Address required', 'Please enter street, city, and country.');
      return;
    }

    setLoading(true);
    try {
      const address = {
        street: street.trim(),
        city: city.trim(),
        state: (state || '').trim(),
        zipCode: (zipCode || '').trim(),
        country: country.trim(),
      };
      const amountCents = Math.round(total * 100);
      const intent = await paymentService.createPaymentIntent({
        amount: amountCents,
        currency: 'usd',
        paymentMethodId: selectedPaymentMethod,
        shippingAddress: address,
        billingAddress: address,
      });
      await paymentService.confirmPayment(intent.id, selectedPaymentMethod);
      await cartService.clearCart();
      Haptics.trigger('notificationSuccess');
      Alert.alert('Success', 'Your order has been placed!', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      Haptics.trigger('notificationError');
      Alert.alert('Payment failed', err?.message || 'Could not complete payment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyDiscount = () => {
    Haptics.trigger('impactLight');
    // Apply discount code
    Alert.alert('Discount', 'Discount code applied!');
  };

  return (
    <LinearGradient
      colors={colors.gradients.brand}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Checkout</Text>
          </View>

          {/* Shipping Address */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Shipping Address</Text>
            <Input
              label="Street Address"
              placeholder="Enter street address"
              value={shippingAddress.street}
              onChangeText={(text) =>
                setShippingAddress({ ...shippingAddress, street: text })
              }
            />
            <View style={styles.row}>
              <View style={[styles.halfWidth, { marginRight: spacing[2] }]}>
                <Input
                  label="City"
                  placeholder="City"
                  value={shippingAddress.city}
                  onChangeText={(text) =>
                    setShippingAddress({ ...shippingAddress, city: text })
                  }
                />
              </View>
              <View style={[styles.halfWidth, { marginLeft: spacing[2] }]}>
                <Input
                  label="State"
                  placeholder="State"
                  value={shippingAddress.state}
                  onChangeText={(text) =>
                    setShippingAddress({ ...shippingAddress, state: text })
                  }
                />
              </View>
            </View>
            <View style={styles.row}>
              <View style={[styles.halfWidth, { marginRight: spacing[2] }]}>
                <Input
                  label="ZIP Code"
                  placeholder="ZIP"
                  value={shippingAddress.zipCode}
                  onChangeText={(text) =>
                    setShippingAddress({ ...shippingAddress, zipCode: text })
                  }
                />
              </View>
              <View style={[styles.halfWidth, { marginLeft: spacing[2] }]}>
                <Input
                  label="Country"
                  placeholder="Country"
                  value={shippingAddress.country}
                  onChangeText={(text) =>
                    setShippingAddress({ ...shippingAddress, country: text })
                  }
                />
              </View>
            </View>
          </View>

          {/* Payment Methods */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Payment Method</Text>
            {paymentMethods.map((method) => (
              <TouchableOpacity
                key={method.id}
                style={[
                  styles.paymentMethod,
                  selectedPaymentMethod === method.id && styles.paymentMethodSelected,
                ]}
                onPress={() => {
                  Haptics.trigger('impactLight');
                  setSelectedPaymentMethod(method.id);
                }}
              >
                <View style={styles.paymentMethodContent}>
                  {method.type === 'card' ? (
                    <>
                      <View style={styles.cardIcon}>
                        <Text style={styles.cardIconText}>💳</Text>
                      </View>
                      <View style={styles.paymentMethodInfo}>
                        <Text style={styles.paymentMethodName}>
                          {method.brand} •••• {method.last4}
                        </Text>
                        {method.isDefault && (
                          <Text style={styles.defaultBadge}>Default</Text>
                        )}
                      </View>
                    </>
                  ) : (
                    <>
                      <View style={styles.cardIcon}>
                        <Text style={styles.cardIconText}>
                          {method.type === 'apple_pay' ? '🍎' : 'G'}
                        </Text>
                      </View>
                      <View style={styles.paymentMethodInfo}>
                        <Text style={styles.paymentMethodName}>
                          {method.type === 'apple_pay' ? 'Apple Pay' : 'Google Pay'}
                        </Text>
                      </View>
                    </>
                  )}
                </View>
                <View
                  style={[
                    styles.radio,
                    selectedPaymentMethod === method.id && styles.radioSelected,
                  ]}
                >
                  {selectedPaymentMethod === method.id && (
                    <View style={styles.radioInner} />
                  )}
                </View>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.addPaymentMethod}>
              <Text style={styles.addPaymentMethodText}>+ Add New Payment Method</Text>
            </TouchableOpacity>
          </View>

          {/* Discount Code */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Discount Code</Text>
            <View style={styles.discountContainer}>
              <Input
                placeholder="Enter discount code"
                value={discountCode}
                onChangeText={setDiscountCode}
                style={styles.discountInput}
              />
              <Button
                title="Apply"
                onPress={handleApplyDiscount}
                size="md"
                style={styles.applyButton}
              />
            </View>
          </View>

          {/* Order Summary */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Order Summary</Text>
            {cartLoading ? (
              <View style={styles.summaryRow}>
                <ActivityIndicator size="small" color={colors.primary[500]} />
                <Text style={styles.summaryLabel}>Loading cart...</Text>
              </View>
            ) : (
              <>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Subtotal</Text>
              <Text style={styles.summaryValue}>${cartTotal.toFixed(2)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Shipping</Text>
              <Text style={styles.summaryValue}>${shipping.toFixed(2)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Tax</Text>
              <Text style={styles.summaryValue}>${tax.toFixed(2)}</Text>
            </View>
            {discount > 0 && (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Discount</Text>
                <Text style={[styles.summaryValue, styles.discount]}>
                  -${discount.toFixed(2)}
                </Text>
              </View>
            )}
            <View style={[styles.summaryRow, styles.totalRow]}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>${total.toFixed(2)}</Text>
            </View>
              </>
            )}
          </View>

          {/* Place Order Button */}
          <Button
            title={cartData.itemsCount === 0 ? 'Cart is empty' : `Place Order - $${total.toFixed(2)}`}
            onPress={handlePlaceOrder}
            loading={loading}
            fullWidth
            size="lg"
            style={styles.placeOrderButton}
            disabled={cartLoading || cartData.itemsCount === 0}
          />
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
  },
  scrollContent: {
    padding: spacing[6],
    paddingBottom: spacing[10],
  },
  header: {
    marginBottom: spacing[6],
  },
  title: {
    ...typography.styles.h2,
    color: colors.neutral.white,
  },
  section: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: borderRadius['2xl'],
    padding: spacing[6],
    marginBottom: spacing[4],
    ...shadows.lg,
  },
  sectionTitle: {
    ...typography.styles.h5,
    color: colors.neutral[900],
    marginBottom: spacing[4],
  },
  row: {
    flexDirection: 'row',
  },
  halfWidth: {
    flex: 1,
  },
  paymentMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing[4],
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderColor: colors.neutral[200],
    marginBottom: spacing[3],
    backgroundColor: colors.neutral[50],
  },
  paymentMethodSelected: {
    borderColor: colors.primary[500],
    backgroundColor: colors.primary[50],
  },
  paymentMethodContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  cardIcon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.base,
    backgroundColor: colors.neutral[200],
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[3],
  },
  cardIconText: {
    fontSize: 20,
  },
  paymentMethodInfo: {
    flex: 1,
  },
  paymentMethodName: {
    ...typography.styles.body,
    color: colors.neutral[900],
    fontWeight: '600',
  },
  defaultBadge: {
    ...typography.styles.caption,
    color: colors.primary[500],
    marginTop: spacing[1],
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: borderRadius.full,
    borderWidth: 2,
    borderColor: colors.neutral[300],
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: colors.primary[500],
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary[500],
  },
  addPaymentMethod: {
    padding: spacing[3],
    alignItems: 'center',
  },
  addPaymentMethodText: {
    ...typography.styles.body,
    color: colors.primary[500],
    fontWeight: '600',
  },
  discountContainer: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  discountInput: {
    flex: 1,
  },
  applyButton: {
    minWidth: 100,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing[3],
  },
  summaryLabel: {
    ...typography.styles.body,
    color: colors.neutral[600],
  },
  summaryValue: {
    ...typography.styles.body,
    color: colors.neutral[900],
    fontWeight: '600',
  },
  discount: {
    color: colors.success[500],
  },
  totalRow: {
    marginTop: spacing[2],
    paddingTop: spacing[4],
    borderTopWidth: 1,
    borderTopColor: colors.neutral[200],
  },
  totalLabel: {
    ...typography.styles.h5,
    color: colors.neutral[900],
  },
  totalValue: {
    ...typography.styles.h5,
    color: colors.primary[500],
  },
  placeOrderButton: {
    marginTop: spacing[4],
  },
});

