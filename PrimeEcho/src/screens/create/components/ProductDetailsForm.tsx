/**
 * Product Details Form Component
 * Collapsible form for product-specific details
 */

import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
// @ts-ignore
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, spacing, borderRadius } from '../../../theme';
import * as Haptics from 'react-native-haptic-feedback';

export interface ProductData {
  name: string;
  price: string;
  category: string;
  description?: string;
}

interface ProductDetailsFormProps {
  productData: ProductData;
  onProductDataChange: (data: ProductData) => void;
  isExpanded: boolean;
  onToggleExpand: () => void;
  isDark: boolean;
}

const categories = ['Fashion', 'Tech', 'Beauty', 'Home', 'Food'];

export const ProductDetailsForm: React.FC<ProductDetailsFormProps> = ({
  productData,
  onProductDataChange,
  isExpanded,
  onToggleExpand,
  isDark,
}) => {
  const handleCategorySelect = (category: string) => {
    onProductDataChange({ ...productData, category });
    Haptics.trigger('impactLight');
  };

  return (
    <>
      <TouchableOpacity
        style={[
          styles.header,
          {
            backgroundColor: isDark ? colors.dark.surface : colors.light.surface,
            borderColor: isDark ? colors.neutral[800] : colors.neutral[200],
          },
        ]}
        onPress={onToggleExpand}
        activeOpacity={0.7}
      >
        <View style={styles.headerContent}>
          <Icon name="cube-outline" size={20} color={colors.primary[500]} />
          <Text style={[styles.headerText, { color: isDark ? colors.dark.text : colors.light.text }]}>
            Product Details
          </Text>
          <Icon
            name={isExpanded ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={isDark ? colors.neutral[500] : colors.neutral[400]}
          />
        </View>
      </TouchableOpacity>

      {isExpanded && (
        <View
          style={[
            styles.form,
            {
              backgroundColor: isDark ? colors.dark.surface : colors.light.surface,
              borderColor: isDark ? colors.neutral[800] : colors.neutral[200],
            },
          ]}
        >
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: isDark ? colors.dark.textSecondary : colors.light.textSecondary }]}>
              Product Name *
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: isDark ? colors.dark.surfaceElevated : colors.neutral[50],
                  color: isDark ? colors.dark.text : colors.light.text,
                  borderColor: isDark ? colors.dark.border : colors.light.border,
                },
              ]}
              placeholder="Enter product name"
              placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[400]}
              value={productData.name}
              onChangeText={(text) => onProductDataChange({ ...productData, name: text })}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: isDark ? colors.dark.textSecondary : colors.light.textSecondary }]}>
              Price *
            </Text>
            <View
              style={[
                styles.priceContainer,
                {
                  backgroundColor: isDark ? colors.dark.surfaceElevated : colors.neutral[50],
                  borderColor: isDark ? colors.dark.border : colors.light.border,
                },
              ]}
            >
              <Text style={[styles.currencySymbol, { color: isDark ? colors.dark.textSecondary : colors.light.textSecondary }]}>
                $
              </Text>
              <TextInput
                style={[styles.priceInput, { color: isDark ? colors.dark.text : colors.light.text }]}
                placeholder="0.00"
                placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[400]}
                value={productData.price}
                onChangeText={(text) => onProductDataChange({ ...productData, price: text })}
                keyboardType="decimal-pad"
              />
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: isDark ? colors.dark.textSecondary : colors.light.textSecondary }]}>
              Category *
            </Text>
            <View style={styles.categoryGrid}>
              {categories.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.categoryChip,
                    {
                      backgroundColor:
                        productData.category === cat
                          ? colors.primary[500]
                          : isDark
                          ? colors.dark.surfaceElevated
                          : colors.neutral[100],
                      borderColor: isDark ? colors.dark.border : colors.light.border,
                    },
                  ]}
                  onPress={() => handleCategorySelect(cat)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.categoryChipText,
                      {
                        color:
                          productData.category === cat
                            ? colors.neutral.white
                            : isDark
                            ? colors.dark.text
                            : colors.light.text,
                      },
                    ]}
                  >
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  header: {
    marginHorizontal: spacing[4],
    marginTop: spacing[3],
    borderRadius: borderRadius.lg,
    padding: spacing[3],
    borderWidth: 1,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  headerText: {
    ...typography.styles.body,
    fontWeight: '600',
    flex: 1,
  },
  form: {
    marginHorizontal: spacing[4],
    marginTop: spacing[2],
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    borderWidth: 1,
  },
  formGroup: {
    marginBottom: spacing[4],
  },
  label: {
    ...typography.styles.bodySmall,
    fontWeight: '600',
    marginBottom: spacing[2],
  },
  input: {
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
});

