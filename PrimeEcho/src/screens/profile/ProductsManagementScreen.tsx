/**
 * Products Management Screen
 * Create, edit, and manage products
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  useColorScheme,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { RootStackParamList } from '../../navigation/AppNavigator';

type ProductsManagementScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  'ProductsManagement'
>;

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  stock: number;
  category: string;
  createdAt: string;
}

const mockProducts: Product[] = [
  {
    id: '1',
    name: 'Premium T-Shirt',
    description: 'High-quality cotton t-shirt with premium design',
    price: 29.99,
    image: 'https://via.placeholder.com/150',
    stock: 50,
    category: 'Clothing',
    createdAt: '2024-01-10',
  },
  {
    id: '2',
    name: 'Designer Jeans',
    description: 'Stylish designer jeans with perfect fit',
    price: 79.99,
    image: 'https://via.placeholder.com/150',
    stock: 30,
    category: 'Clothing',
    createdAt: '2024-01-08',
  },
  {
    id: '3',
    name: 'Sneakers',
    description: 'Comfortable and stylish sneakers',
    price: 129.99,
    image: 'https://via.placeholder.com/150',
    stock: 25,
    category: 'Footwear',
    createdAt: '2024-01-05',
  },
];

export const ProductsManagementScreen: React.FC = () => {
  const navigation = useNavigation<ProductsManagementScreenNavigationProp>();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const [products, setProducts] = useState<Product[]>(mockProducts);
  const [isCreating, setIsCreating] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    image: '',
    stock: '',
    category: '',
  });

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      price: '',
      image: '',
      stock: '',
      category: '',
    });
    setIsCreating(false);
    setEditingProductId(null);
  };

  const handleCreate = () => {
    setIsCreating(true);
    resetForm();
  };

  const handleEdit = (product: Product) => {
    setEditingProductId(product.id);
    setFormData({
      name: product.name,
      description: product.description,
      price: product.price.toString(),
      image: product.image,
      stock: product.stock.toString(),
      category: product.category,
    });
  };

  const handleSave = () => {
    if (!formData.name || !formData.price || !formData.stock) {
      Alert.alert('Validation Error', 'Please fill in all required fields');
      return;
    }

    const price = parseFloat(formData.price);
    const stock = parseInt(formData.stock, 10);

    if (isNaN(price) || price <= 0) {
      Alert.alert('Validation Error', 'Please enter a valid price');
      return;
    }

    if (isNaN(stock) || stock < 0) {
      Alert.alert('Validation Error', 'Please enter a valid stock quantity');
      return;
    }

    if (editingProductId) {
      // Update existing product
      setProducts((prevProducts) =>
        prevProducts.map((product) =>
          product.id === editingProductId
            ? {
                ...product,
                name: formData.name,
                description: formData.description,
                price,
                image: formData.image || product.image,
                stock,
                category: formData.category || product.category,
              }
            : product
        )
      );
      Alert.alert('Success', 'Product updated successfully');
    } else {
      // Create new product
      const newProduct: Product = {
        id: Date.now().toString(),
        name: formData.name,
        description: formData.description,
        price,
        image: formData.image || 'https://via.placeholder.com/150',
        stock,
        category: formData.category || 'Uncategorized',
        createdAt: new Date().toISOString().split('T')[0],
      };
      setProducts((prevProducts) => [newProduct, ...prevProducts]);
      Alert.alert('Success', 'Product created successfully');
    }

    resetForm();
  };

  const handleDelete = (productId: string) => {
    Alert.alert('Delete Product', 'Are you sure you want to delete this product?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          setProducts((prevProducts) => prevProducts.filter((p) => p.id !== productId));
          Alert.alert('Success', 'Product deleted successfully');
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, isDark && styles.containerDark]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <Icon
              name="chevron-back"
              size={24}
              color={isDark ? colors.neutral.white : colors.neutral.black}
            />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, isDark && styles.headerTitleDark]}>Products</Text>
          <TouchableOpacity
            style={styles.createButton}
            onPress={handleCreate}
            activeOpacity={0.7}
          >
            <Icon name="add" size={24} color={colors.primary[500]} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Create/Edit Form */}
          {(isCreating || editingProductId) && (
            <View style={[styles.formCard, isDark && styles.formCardDark]}>
              <Text style={[styles.formTitle, isDark && styles.formTitleDark]}>
                {editingProductId ? 'Edit Product' : 'Create New Product'}
              </Text>

              <TextInput
                style={[styles.input, isDark && styles.inputDark]}
                placeholder="Product Name *"
                placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[400]}
                value={formData.name}
                onChangeText={(text) => setFormData({ ...formData, name: text })}
              />

              <TextInput
                style={[styles.input, styles.textArea, isDark && styles.inputDark]}
                placeholder="Description"
                placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[400]}
                value={formData.description}
                onChangeText={(text) => setFormData({ ...formData, description: text })}
                multiline
                numberOfLines={4}
              />

              <View style={styles.row}>
                <TextInput
                  style={[styles.input, styles.halfInput, isDark && styles.inputDark]}
                  placeholder="Price *"
                  placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[400]}
                  value={formData.price}
                  onChangeText={(text) => setFormData({ ...formData, price: text })}
                  keyboardType="decimal-pad"
                />
                <TextInput
                  style={[styles.input, styles.halfInput, isDark && styles.inputDark]}
                  placeholder="Stock *"
                  placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[400]}
                  value={formData.stock}
                  onChangeText={(text) => setFormData({ ...formData, stock: text })}
                  keyboardType="numeric"
                />
              </View>

              <TextInput
                style={[styles.input, isDark && styles.inputDark]}
                placeholder="Category"
                placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[400]}
                value={formData.category}
                onChangeText={(text) => setFormData({ ...formData, category: text })}
              />

              <TextInput
                style={[styles.input, isDark && styles.inputDark]}
                placeholder="Image URL"
                placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[400]}
                value={formData.image}
                onChangeText={(text) => setFormData({ ...formData, image: text })}
              />

              <View style={styles.formActions}>
                <TouchableOpacity
                  style={[styles.cancelButton, isDark && styles.cancelButtonDark]}
                  onPress={resetForm}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.cancelButtonText, isDark && styles.cancelButtonTextDark]}>
                    Cancel
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.saveButton}
                  onPress={handleSave}
                  activeOpacity={0.7}
                >
                  <Text style={styles.saveButtonText}>
                    {editingProductId ? 'Update' : 'Create'}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Products List */}
          {products.length === 0 ? (
            <View style={styles.emptyState}>
              <Icon name="cube-outline" size={64} color={colors.neutral[500]} />
              <Text style={[styles.emptyStateText, isDark && styles.emptyStateTextDark]}>
                No products yet
              </Text>
              <TouchableOpacity style={styles.emptyStateButton} onPress={handleCreate}>
                <Text style={styles.emptyStateButtonText}>Create Your First Product</Text>
              </TouchableOpacity>
            </View>
          ) : (
            products.map((product) => (
              <View key={product.id} style={[styles.productCard, isDark && styles.productCardDark]}>
                <Image source={{ uri: product.image }} style={styles.productImage} />
                <View style={styles.productInfo}>
                  <View style={styles.productHeader}>
                    <Text style={[styles.productName, isDark && styles.productNameDark]}>
                      {product.name}
                    </Text>
                    <View style={styles.productActions}>
                      <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => handleEdit(product)}
                        activeOpacity={0.7}
                      >
                        <Icon name="create-outline" size={20} color={colors.primary[500]} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => handleDelete(product.id)}
                        activeOpacity={0.7}
                      >
                        <Icon name="trash-outline" size={20} color={colors.error[500]} />
                      </TouchableOpacity>
                    </View>
                  </View>
                  <Text
                    style={[styles.productDescription, isDark && styles.productDescriptionDark]}
                    numberOfLines={2}
                  >
                    {product.description}
                  </Text>
                  <View style={styles.productDetails}>
                    <View style={styles.productDetailItem}>
                      <Text style={[styles.productDetailLabel, isDark && styles.productDetailLabelDark]}>
                        Price:
                      </Text>
                      <Text style={[styles.productDetailValue, isDark && styles.productDetailValueDark]}>
                        ${product.price.toFixed(2)}
                      </Text>
                    </View>
                    <View style={styles.productDetailItem}>
                      <Text style={[styles.productDetailLabel, isDark && styles.productDetailLabelDark]}>
                        Stock:
                      </Text>
                      <Text
                        style={[
                          styles.productDetailValue,
                          { color: product.stock > 10 ? colors.success[500] : colors.warning[500] },
                          isDark && styles.productDetailValueDark,
                        ]}
                      >
                        {product.stock}
                      </Text>
                    </View>
                    <View style={styles.productDetailItem}>
                      <Text style={[styles.productDetailLabel, isDark && styles.productDetailLabelDark]}>
                        Category:
                      </Text>
                      <Text style={[styles.productDetailValue, isDark && styles.productDetailValueDark]}>
                        {product.category}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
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
  createButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing[4],
    paddingBottom: spacing[8],
  },
  formCard: {
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.xl,
    padding: spacing[4],
    marginBottom: spacing[4],
    ...shadows.md,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  formCardDark: {
    backgroundColor: colors.dark.surface,
    borderColor: colors.dark.border,
  },
  formTitle: {
    ...typography.styles.h6,
    color: colors.neutral.black,
    fontWeight: '700',
    marginBottom: spacing[4],
  },
  formTitleDark: {
    color: colors.neutral.white,
  },
  input: {
    ...typography.styles.body,
    color: colors.neutral.black,
    backgroundColor: colors.neutral[50],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    marginBottom: spacing[3],
  },
  inputDark: {
    color: colors.neutral.white,
    backgroundColor: colors.dark.surface,
    borderColor: colors.dark.border,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  halfInput: {
    flex: 1,
  },
  formActions: {
    flexDirection: 'row',
    gap: spacing[3],
    marginTop: spacing[2],
  },
  cancelButton: {
    flex: 1,
    paddingVertical: spacing[3],
    borderRadius: borderRadius.md,
    backgroundColor: colors.neutral[100],
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonDark: {
    backgroundColor: colors.dark.surface,
  },
  cancelButtonText: {
    ...typography.styles.body,
    color: colors.neutral.black,
    fontWeight: '600',
  },
  cancelButtonTextDark: {
    color: colors.neutral.white,
  },
  saveButton: {
    flex: 1,
    paddingVertical: spacing[3],
    borderRadius: borderRadius.md,
    backgroundColor: colors.primary[500],
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '600',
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
    marginBottom: spacing[4],
  },
  emptyStateTextDark: {
    color: colors.neutral[400],
  },
  emptyStateButton: {
    paddingHorizontal: spacing[6],
    paddingVertical: spacing[3],
    borderRadius: borderRadius.md,
    backgroundColor: colors.primary[500],
  },
  emptyStateButtonText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '600',
  },
  productCard: {
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.xl,
    padding: spacing[4],
    marginBottom: spacing[4],
    flexDirection: 'row',
    ...shadows.sm,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  productCardDark: {
    backgroundColor: colors.dark.surface,
    borderColor: colors.dark.border,
  },
  productImage: {
    width: 100,
    height: 100,
    borderRadius: borderRadius.md,
    marginRight: spacing[3],
  },
  productInfo: {
    flex: 1,
  },
  productHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing[2],
  },
  productName: {
    ...typography.styles.h6,
    color: colors.neutral.black,
    fontWeight: '700',
    flex: 1,
  },
  productNameDark: {
    color: colors.neutral.white,
  },
  productActions: {
    flexDirection: 'row',
    gap: spacing[2],
  },
  actionButton: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  productDescription: {
    ...typography.styles.bodySmall,
    color: colors.neutral[600],
    marginBottom: spacing[3],
  },
  productDescriptionDark: {
    color: colors.neutral[400],
  },
  productDetails: {
    gap: spacing[2],
  },
  productDetailItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  productDetailLabel: {
    ...typography.styles.bodySmall,
    color: colors.neutral[600],
    marginRight: spacing[2],
    fontWeight: '600',
  },
  productDetailLabelDark: {
    color: colors.neutral[400],
  },
  productDetailValue: {
    ...typography.styles.bodySmall,
    color: colors.neutral.black,
    fontWeight: '600',
  },
  productDetailValueDark: {
    color: colors.neutral.white,
  },
});

