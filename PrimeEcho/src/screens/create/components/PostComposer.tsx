/**
 * Post Composer Component
 * Modern Web3-style post composer with glassmorphism effects
 */

import React from 'react';
import { View, TextInput, StyleSheet, ScrollView, TouchableOpacity, Text } from 'react-native';
import { LinearGradient } from 'react-native-linear-gradient';
// @ts-ignore
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, spacing, borderRadius, shadows } from '../../../theme';
import { UserProfileHeader } from './UserProfileHeader';
import { ImageGrid } from './ImageGrid';
import { ActionButtons } from './ActionButtons';

export interface ProductData {
  name: string;
  price: string;
  description: string;
  category: string;
}

interface Product {
  id: string;
  name: string;
  price: string;
  category: string;
}

interface PostComposerProps {
  productData: ProductData;
  onProductDataChange: (data: ProductData) => void;
  selectedImages: string[];
  onSelectImages: () => void;
  onRemoveImage: (index: number) => void;
  showProductDetails: boolean;
  onToggleProductDetails: () => void;
  userName: string;
  userAvatar: string;
  isDark: boolean;
  products?: Product[];
  onRemoveProduct?: (id: string) => void;
  onAddProductPress?: () => void;
}

export const PostComposer: React.FC<PostComposerProps> = ({
  productData,
  onProductDataChange,
  selectedImages,
  onSelectImages,
  onRemoveImage,
  showProductDetails,
  onToggleProductDetails,
  userName,
  userAvatar,
  isDark,
  products = [],
  onRemoveProduct,
  onAddProductPress,
}) => {
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Glassmorphic Card Container */}
      <View 
       >
        <LinearGradient
          colors={isDark 
            ? ['rgba(155, 100, 255, 0.05)', 'rgba(0, 212, 170, 0.03)']
            : ['rgba(61, 107, 214, 0.05)', 'rgba(155, 100, 255, 0.03)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        
        <View style={styles.cardContent}>
          <UserProfileHeader
            userName={userName}
            userAvatar={userAvatar}
            isDark={isDark}
          />

          <View style={[
            styles.composer,
            {
              backgroundColor: isDark 
                ? 'rgba(255, 255, 255, 0.04)' 
                : 'rgba(255, 255, 255, 0.6)',
              borderColor: isDark
                ? 'rgba(155, 100, 255, 0.15)'
                : 'rgba(61, 107, 214, 0.1)',
            }
          ]}>
            <TextInput
              style={[styles.composerInput, { color: isDark ? colors.dark.text : colors.light.text }]}
              placeholder="What's on your mind? Share your thoughts..."
              placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[400]}
              value={productData.description}
              onChangeText={(text) => onProductDataChange({ ...productData, description: text })}
              multiline
              textAlignVertical="top"
            />
            {/* Decorative accent line */}
            <View style={[styles.inputAccent, { backgroundColor: colors.accent.cyan }]} />
          </View>

          <ImageGrid
            images={selectedImages}
            onRemoveImage={onRemoveImage}
            onAddImage={onSelectImages}
            isDark={isDark}
          />

          <ActionButtons
            onSelectImages={onSelectImages}
            onAddProduct={onAddProductPress}
            isDark={isDark}
          />

          {/* Products List - Show under input */}
          {products.length > 0 && (
            <View style={styles.productsContainer}>
              {products.map((product) => (
                <View
                  key={product.id}
                  style={[
                    styles.productCard,
                    {
                      backgroundColor: isDark
                        ? 'rgba(255, 255, 255, 0.05)'
                        : 'rgba(0, 0, 0, 0.03)',
                      borderColor: isDark
                        ? 'rgba(255, 255, 255, 0.1)'
                        : 'rgba(0, 0, 0, 0.1)',
                    }
                  ]}
                >
                  <View style={styles.productInfo}>
                    <Icon name="cube" size={20} color={colors.primary[500]} />
                    <View style={styles.productDetails}>
                      <Text style={[styles.productName, { color: isDark ? colors.neutral.white : colors.neutral[900] }]}>
                        {product.name}
                      </Text>
                      <View style={styles.productMeta}>
                        <Text style={[styles.productPrice, { color: isDark ? colors.neutral[300] : colors.neutral[600] }]}>
                          ${product.price}
                        </Text>
                        <Text style={[styles.productCategory, { color: isDark ? colors.neutral[400] : colors.neutral[500] }]}>
                          • {product.category}
                        </Text>
                      </View>
                    </View>
                  </View>
                  {onRemoveProduct && (
                    <TouchableOpacity
                      style={styles.removeProductButton}
                      onPress={() => onRemoveProduct(product.id)}
                      activeOpacity={0.7}
                    >
                      <Icon name="close-circle" size={20} color={colors.error[500]} />
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: spacing[4],
    paddingBottom: spacing[10],
  },
  card: {
    borderRadius: borderRadius['2xl'],
    borderWidth: 1.5,
    overflow: 'hidden',
    ...shadows.xl,
    elevation: 12,
  },
  cardContent: {
    padding: spacing[4],
    position: 'relative',
  },
  composer: {
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    padding: spacing[4],
    marginTop: spacing[3],
    marginBottom: spacing[2],
    minHeight: 120,
    position: 'relative',
    overflow: 'hidden',
  },
  composerInput: {
    ...typography.styles.body,
    minHeight: 100,
    textAlignVertical: 'top',
    fontSize: 16,
    lineHeight: 24,
  },
  inputAccent: {
    position: 'absolute',
    bottom: 0,
    left: spacing[4],
    right: spacing[4],
    height: 2,
    borderRadius: borderRadius.full,
    opacity: 0.6,
  },
  productsContainer: {
    marginTop: spacing[3],
    gap: spacing[2],
  },
  productCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing[3],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
  },
  productInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: spacing[3],
  },
  productDetails: {
    flex: 1,
  },
  productName: {
    ...typography.styles.body,
    fontWeight: '600',
    marginBottom: spacing[1],
  },
  productMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  productPrice: {
    ...typography.styles.bodySmall,
    fontWeight: '600',
  },
  productCategory: {
    ...typography.styles.bodySmall,
  },
  removeProductButton: {
    padding: spacing[1],
  },
});
