/**
 * Product Modal Component
 * Modal for displaying product details and purchase options
 */

import React, { memo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Image,
  useColorScheme,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, spacing, borderRadius } from '../../../theme';

export interface Product {
  id: string;
  name: string;
  price: number;
  image: string;
  size?: string;
}

interface ProductModalProps {
  visible: boolean;
  onClose: () => void;
  product: Product | null;
  onAddToCart: () => void;
  onBuyNow: () => void;
  buying?: boolean;
}

export const ProductModal: React.FC<ProductModalProps> = memo(({
  visible,
  onClose,
  product,
  onAddToCart,
  onBuyNow,
  buying = false,
}) => {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  if (!product) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.content, { backgroundColor: isDark ? colors.dark.surface : colors.light.surface }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: isDark ? colors.dark.text : colors.light.text }]}>
              Product
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Icon name="close" size={24} color={isDark ? colors.dark.text : colors.light.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.productRow}>
            <View style={[styles.imageWrapper, { backgroundColor: isDark ? colors.neutral[800] : colors.neutral[100] }]}>
              {product.image ? (
                <Image source={{ uri: product.image }} style={styles.image} />
              ) : (
                <Icon name="cube-outline" size={48} color={isDark ? colors.primary[500] : colors.light.buttonPrimary} />
              )}
            </View>
            <View style={styles.info}>
              <Text style={[styles.name, { color: isDark ? colors.dark.text : colors.light.text }]}>
                {product.name}
              </Text>
              <Text style={[styles.price, { color: isDark ? colors.primary[500] : colors.light.buttonPrimary }]}>
                ${product.price}
              </Text>
            </View>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.cartButton, { backgroundColor: isDark ? colors.neutral[900] : colors.neutral[800] }]}
              onPress={onAddToCart}
              activeOpacity={0.9}
            >
              <Text style={styles.cartButtonText}>Add to Cart</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.buyButton, !isDark && styles.buyButtonLight]}
              onPress={onBuyNow}
              activeOpacity={0.9}
              disabled={buying}
            >
              <Text style={styles.buyButtonText}>{buying ? 'Processing...' : 'Buy Now'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  content: {
    borderTopLeftRadius: borderRadius['2xl'],
    borderTopRightRadius: borderRadius['2xl'],
    padding: spacing[6],
    paddingBottom: spacing[8],
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[6],
  },
  title: {
    ...typography.styles.h5,
    fontWeight: '700',
  },
  closeButton: {
    padding: spacing[1],
  },
  productRow: {
    flexDirection: 'row',
    marginBottom: spacing[6],
  },
  imageWrapper: {
    width: 120,
    height: 120,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[4],
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  info: {
    flex: 1,
    gap: spacing[1],
  },
  name: {
    ...typography.styles.body,
    fontWeight: '700',
  },
  price: {
    ...typography.styles.h6,
    fontWeight: '800',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  cartButton: {
    flex: 1,
    paddingVertical: spacing[4],
    borderRadius: borderRadius.lg,
    alignItems: 'center',
  },
  cartButtonText: {
    ...typography.styles.button,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  buyButton: {
    flex: 1,
    paddingVertical: spacing[4],
    borderRadius: borderRadius.lg,
    backgroundColor: colors.primary[500],
    alignItems: 'center',
  },
  buyButtonLight: {
    backgroundColor: colors.light.buttonPrimary,
  },
  buyButtonText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '800',
  },
});

