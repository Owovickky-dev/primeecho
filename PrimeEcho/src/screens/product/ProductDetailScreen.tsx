/**
 * Product Detail Screen - Bambuser style detail sheet
 * Supports Edit (PATCH) when opened from My Products (isMyProduct).
 * Displays full product: name, description, price, originalPrice, images, category, tags, featured, stock, clickCount, purchaseCount, rating, reviewCount.
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  Alert,
  StatusBar,
  Modal,
  TextInput,
  Switch,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import * as Haptics from 'react-native-haptic-feedback';
import { launchImageLibrary, type ImageLibraryOptions } from 'react-native-image-picker';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { paymentService } from '../../services/payment/PaymentService';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCartStore, userService } from '../../services';

type ProductDetailRouteProp = RouteProp<RootStackParamList, 'ProductDetail'>;
type ProductDetailNavProp = StackNavigationProp<RootStackParamList>;

export const ProductDetailScreen: React.FC = () => {
  const route = useRoute<ProductDetailRouteProp>();
  const navigation = useNavigation<ProductDetailNavProp>();
  const { product, isMyProduct } = route.params;
  const [buying, setBuying] = useState(false);
  const [editVisible, setEditVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [imageIndex, setImageIndex] = useState(0);
  const priceNum = typeof product.price === 'number' ? product.price : Number(product.price);
  const safePrice = Number.isNaN(priceNum) ? 0 : priceNum;
  const originalPriceNum = typeof product.originalPrice === 'number' ? product.originalPrice : Number(product.originalPrice);
  const hasOriginalPrice = !Number.isNaN(originalPriceNum) && originalPriceNum > 0 && originalPriceNum > safePrice;
  const imageList = product.images && product.images.length > 0 ? product.images : (product.image ? [product.image] : []);
  const displayTags = Array.isArray(product.tags) ? product.tags : [];
  const stock = typeof product.stock === 'number' ? product.stock : Number(product.stock);
  const safeStock = Number.isNaN(stock) ? 0 : stock;
  const clickCount = typeof product.clickCount === 'number' ? product.clickCount : 0;
  const purchaseCount = typeof product.purchaseCount === 'number' ? product.purchaseCount : 0;
  const reviewCount = typeof product.reviewCount === 'number' ? product.reviewCount : 0;
  const averageRating = typeof product.averageRating === 'number' ? product.averageRating : (typeof product.rating === 'number' ? product.rating : 0);
  const [editForm, setEditForm] = useState({
    category: product.category || '',
    price: String(safePrice),
    description: product.description || '',
    originalPrice: String(product.originalPrice ?? safePrice),
    featured: Boolean(product.featured),
    imageUris: [] as string[],
  });
  const addCartItem = useCartStore((state) => state.addItem);

  const openEdit = () => {
    Haptics.trigger('impactMedium');
    setEditForm({
      category: product.category || '',
      price: String(safePrice),
      description: product.description || '',
      originalPrice: String(product.originalPrice ?? safePrice),
      featured: Boolean(product.featured),
      imageUris: product.images ? [...product.images] : [],
    });
    setEditVisible(true);
  };

  const pickImages = () => {
    const options: ImageLibraryOptions = { mediaType: 'photo', selectionLimit: 5 - editForm.imageUris.length, quality: 0.8 };
    launchImageLibrary(options, (res: any) => {
      if (res.didCancel || res.errorCode) return;
      const uris = (res.assets || []).map((a: any) => a.uri).filter(Boolean);
      setEditForm((prev) => ({ ...prev, imageUris: [...prev.imageUris, ...uris].slice(0, 5) }));
      Haptics.trigger('notificationSuccess');
    });
  };

  const removeEditImage = (index: number) => {
    setEditForm((prev) => ({ ...prev, imageUris: prev.imageUris.filter((_, i) => i !== index) }));
  };

  const normalizeUri = (uri: string): string => {
    if (!uri) return uri;
    if (Platform.OS === 'android' && !uri.startsWith('file://') && !uri.startsWith('http') && !uri.startsWith('content://')) return `file://${uri}`;
    return uri;
  };

  const getMimeType = (uri: string): string => {
    const lower = (uri || '').toLowerCase();
    if (lower.endsWith('.png')) return 'image/png';
    if (lower.endsWith('.gif')) return 'image/gif';
    if (lower.endsWith('.webp')) return 'image/webp';
    return 'image/jpeg';
  };

  const handleSaveEdit = async () => {
    if (!editForm.price.trim()) {
      Alert.alert('Error', 'Price is required');
      return;
    }
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('category', (editForm.category || 'other').trim());
      formData.append('price', editForm.price.trim());
      formData.append('description', (editForm.description || '').trim());
      formData.append('originalPrice', (editForm.originalPrice || editForm.price).trim());
      formData.append('featured', String(editForm.featured));
      editForm.imageUris.forEach((uri, index) => {
        const isLocal = !uri.startsWith('http://') && !uri.startsWith('https://');
        if (!isLocal) return;
        const norm = normalizeUri(uri);
        const name = norm.split('/').pop() || `image_${index}.jpg`;
        formData.append('images', { uri: norm, type: getMimeType(norm), name } as any);
      });
      await userService.updateProduct(product.id, formData);
      Haptics.trigger('notificationSuccess');
      Alert.alert('Saved', 'Product updated successfully');
      setEditVisible(false);
      navigation.goBack();
    } catch (error: any) {
      const msg = (error && error.message) ? error.message : 'Failed to update product';
      Alert.alert('Error', msg);
    } finally {
      setSaving(false);
    }
  };

  const handleAddToCart = () => {
    Haptics.trigger('notificationSuccess');
    addCartItem({
      id: product.id,
      name: product.name,
      price: safePrice,
      image: product.image,
      quantity: 1,
    });
    Alert.alert('Added to cart', `${product.name} was added to your cart.`);
  };

  const handleBuyNow = async () => {
    try {
      setBuying(true);
      const res = await paymentService.createQuickOrder(product.id);
      Haptics.trigger('notificationSuccess');
      navigation.navigate('Checkout', { orderId: res.orderId });
    } catch (error: any) {
      Haptics.trigger('notificationError');
      Alert.alert('Error', error?.message || 'Could not start checkout');
    } finally {
      setBuying(false);
    }
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" />
      <View style={styles.bgLayer} />
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.card}>
        {/* Header row */}
          <View style={styles.cardHeader}>
            <TouchableOpacity onPress={() => navigation.goBack()} activeOpacity={0.7}>
              <Icon name="chevron-back" size={24} color={colors.neutral.white} />
            </TouchableOpacity>
            <Text style={styles.headerProductName} numberOfLines={1}>{product.name}</Text>
            {isMyProduct ? (
              <TouchableOpacity onPress={openEdit} activeOpacity={0.7}>
                <Icon name="pencil" size={22} color={colors.accent.cyan} />
              </TouchableOpacity>
            ) : (
              <Icon name="ellipsis-vertical" size={22} color={colors.neutral.white} />
            )}
          </View>

        {/* Image gallery */}
        <View style={styles.imageWrapper}>
          {imageList.length > 0 ? (
            <>
              <Image source={{ uri: imageList[imageIndex] }} style={styles.image} />
              {imageList.length > 1 && (
                <View style={styles.imageThumbRow}>
                  {imageList.map((uri, i) => (
                    <TouchableOpacity key={i} onPress={() => setImageIndex(i)} style={[styles.imageThumb, imageIndex === i && styles.imageThumbActive]}>
                      <Image source={{ uri }} style={styles.imageThumbImg} resizeMode="cover" />
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </>
          ) : (
            <View style={styles.imagePlaceholder}>
              <Icon name="cube-outline" size={48} color={colors.neutral.white} />
            </View>
          )}
        </View>

        {/* Body */}
        <ScrollView contentContainerStyle={styles.body}>
          <View style={styles.titleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{product.name}</Text>
              {product.category ? (
                <View style={styles.creatorRow}>
                  <Icon name="pricetag-outline" size={18} color={colors.neutral[500]} />
                  <Text style={styles.creatorText}>{product.category}</Text>
                </View>
              ) : null}
            </View>
            {product.featured && (
              <View style={styles.likePill}>
                <Icon name="star" size={16} color={colors.success[500]} />
                <Text style={styles.likeText}>Featured</Text>
              </View>
            )}
            {clickCount > 0 && (
              <View style={styles.likePill}>
                <Icon name="eye-outline" size={16} color={colors.neutral[400]} />
                <Text style={styles.likeText}>{clickCount}</Text>
              </View>
            )}
          </View>

          {displayTags.length > 0 && (
            <View style={styles.tagRow}>
              {displayTags.map((tag, i) => (
                <View key={i} style={styles.tagChip}>
                  <Text style={styles.tagText}>{typeof tag === 'string' ? tag.replace(/^["\[]|["\]]$/g, '').trim() || tag : String(tag)}</Text>
                </View>
              ))}
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Description</Text>
            <Text style={styles.description}>
              {product.description || 'No description.'}
            </Text>
          </View>

          {(safeStock > 0 || product.category) && (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Details</Text>
              <View style={styles.glassRow}>
                {safeStock > 0 && <Text style={styles.glassText}>Stock: {safeStock}</Text>}
                {safeStock > 0 && product.category && <Text style={styles.glassText}> • </Text>}
                {product.category && <Text style={styles.glassText}>Category: {product.category}</Text>}
              </View>
            </View>
          )}

          {(purchaseCount > 0 || reviewCount > 0 || averageRating > 0) && (
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Stats</Text>
              <View style={styles.statsRow}>
                {purchaseCount > 0 && <Text style={styles.glassText}>Purchases: {purchaseCount}</Text>}
                {reviewCount > 0 && <Text style={styles.glassText}>{reviewCount} reviews</Text>}
                {averageRating > 0 && <Text style={styles.glassText}>Rating: {averageRating.toFixed(1)}</Text>}
              </View>
            </View>
          )}

          <View style={styles.priceRow}>
            <Text style={styles.bidLabel}>Price</Text>
            <View style={styles.bidValueRow}>
              <Icon name="pricetag-outline" size={18} color={colors.primary[500]} />
              {hasOriginalPrice && <Text style={styles.originalPrice}>${originalPriceNum.toFixed(2)}</Text>}
              <Text style={styles.bidValue}>${safePrice.toFixed(2)}</Text>
            </View>
          </View>
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={styles.secondaryButton}
              activeOpacity={0.9}
              onPress={handleAddToCart}
            >
              <Text style={styles.secondaryButtonText}>Add to Cart</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.bidButton}
              activeOpacity={0.9}
              onPress={handleBuyNow}
            >
              <Text style={styles.bidButtonText}>{buying ? 'Processing…' : 'Buy Now'}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
        </View>

        {/* Edit Product Modal */}
        <Modal visible={editVisible} animationType="slide" transparent onRequestClose={() => !saving && setEditVisible(false)}>
          <View style={styles.editOverlay}>
            <View style={styles.editModalCard}>
              <View style={styles.editModalHeader}>
                <Text style={styles.editModalTitle}>Edit Product</Text>
                <TouchableOpacity onPress={() => !saving && setEditVisible(false)}>
                  <Icon name="close" size={24} color={colors.neutral.white} />
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.editModalBody} keyboardShouldPersistTaps="handled">
                <View style={styles.editField}>
                  <Text style={styles.editLabel}>Category</Text>
                  <TextInput style={styles.editInput} placeholder="e.g. auction" placeholderTextColor={colors.neutral[500]} value={editForm.category} onChangeText={(t) => setEditForm((p) => ({ ...p, category: t }))} />
                </View>
                <View style={styles.editField}>
                  <Text style={styles.editLabel}>Price *</Text>
                  <TextInput style={styles.editInput} placeholder="450" placeholderTextColor={colors.neutral[500]} value={editForm.price} onChangeText={(t) => setEditForm((p) => ({ ...p, price: t }))} keyboardType="decimal-pad" />
                </View>
                <View style={styles.editField}>
                  <Text style={styles.editLabel}>Original Price</Text>
                  <TextInput style={styles.editInput} placeholder="500" placeholderTextColor={colors.neutral[500]} value={editForm.originalPrice} onChangeText={(t) => setEditForm((p) => ({ ...p, originalPrice: t }))} keyboardType="decimal-pad" />
                </View>
                <View style={styles.editField}>
                  <Text style={styles.editLabel}>Description</Text>
                  <TextInput style={[styles.editInput, styles.editInputArea]} placeholder="Description" placeholderTextColor={colors.neutral[500]} value={editForm.description} onChangeText={(t) => setEditForm((p) => ({ ...p, description: t }))} multiline numberOfLines={3} />
                </View>
                <View style={[styles.editField, styles.editSwitchRow]}>
                  <Text style={styles.editLabel}>Featured</Text>
                  <Switch value={editForm.featured} onValueChange={(v) => setEditForm((p) => ({ ...p, featured: v }))} trackColor={{ false: colors.neutral[600], true: colors.accent.cyan }} thumbColor={colors.neutral.white} />
                </View>
                <View style={styles.editField}>
                  <Text style={styles.editLabel}>Images</Text>
                  <TouchableOpacity style={styles.editImageBtn} onPress={pickImages}>
                    <Icon name="images-outline" size={24} color={colors.accent.cyan} />
                    <Text style={styles.editImageBtnText}>Add images ({editForm.imageUris.length}/5)</Text>
                  </TouchableOpacity>
                  {editForm.imageUris.length > 0 && (
                    <View style={styles.editImageList}>
                      {editForm.imageUris.map((uri, i) => (
                        <View key={i} style={styles.editImageThumbWrap}>
                          <Image source={{ uri }} style={styles.editImageThumb} resizeMode="cover" />
                          <TouchableOpacity style={styles.editImageThumbRemove} onPress={() => removeEditImage(i)}><Icon name="close" size={12} color={colors.neutral.white} /></TouchableOpacity>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              </ScrollView>
              <View style={styles.editModalFooter}>
                <TouchableOpacity style={styles.editSaveBtn} onPress={handleSaveEdit} disabled={saving} activeOpacity={0.8}>
                  {saving ? <ActivityIndicator color={colors.neutral.black} /> : <Text style={styles.editSaveBtnText}>Save changes</Text>}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.neutral.black,
  },
  bgLayer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.neutral.black,
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: spacing[3],
    paddingTop: spacing[2],
  },
  card: {
    width: '100%',
    borderRadius: borderRadius['2xl'],
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    ...shadows.lg,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingTop: spacing[3],
    paddingBottom: spacing[2],
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  timerText: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  headerProductName: {
    flex: 1,
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '700',
    marginHorizontal: spacing[3],
    textAlign: 'center',
  },
  imageWrapper: {
    height: 360,
    backgroundColor: colors.neutral.black,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageThumbRow: {
    position: 'absolute',
    bottom: spacing[2],
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing[2],
    paddingHorizontal: spacing[2],
  },
  imageThumb: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.sm,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
    opacity: 0.8,
  },
  imageThumbActive: {
    borderColor: colors.accent.cyan,
    opacity: 1,
  },
  imageThumbImg: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary[500],
  },
  body: {
    padding: spacing[4],
    gap: spacing[4],
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  name: {
    ...typography.styles.h5,
    color: colors.neutral.white,
    fontWeight: '800',
  },
  creatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    marginTop: spacing[1],
  },
  creatorText: {
    ...typography.styles.bodySmall,
    color: colors.neutral[400],
    fontWeight: '600',
  },
  likePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    backgroundColor: '#D8F6E3',
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
  },
  likeText: {
    ...typography.styles.bodySmall,
    color: colors.success[600],
    fontWeight: '700',
  },
  tagRow: {
    flexDirection: 'row',
    gap: spacing[2],
  },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.full,
  },
  tagChipAlt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  tagText: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  tagTextAlt: {
    ...typography.styles.bodySmall,
    color: colors.primary[500],
    fontWeight: '700',
  },
  section: {
    gap: spacing[1],
  },
  sectionLabel: {
    ...typography.styles.bodySmall,
    color: colors.neutral[400],
    fontWeight: '800',
  },
  description: {
    ...typography.styles.body,
    color: colors.neutral[200],
    lineHeight: 20,
  },
  glassRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  glassText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing[2],
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  priceRow: {
    marginBottom: spacing[2],
  },
  bidRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bidLabel: {
    ...typography.styles.bodySmall,
    color: colors.neutral[400],
    fontWeight: '700',
  },
  bidValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    marginTop: spacing[1],
  },
  bidValue: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '800',
  },
  originalPrice: {
    ...typography.styles.body,
    color: colors.neutral[500],
    fontWeight: '600',
    textDecorationLine: 'line-through',
    marginRight: spacing[2],
  },
  actionButtons: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: spacing[2],
    width: '100%',
  },
  secondaryButton: {
    flex: 1,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  bidButton: {
    flex: 1,
    backgroundColor: colors.primary[500],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bidButtonText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '800',
  },
  editOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  editModalCard: {
    backgroundColor: '#0D1117',
    borderTopLeftRadius: borderRadius['2xl'],
    borderTopRightRadius: borderRadius['2xl'],
    borderTopWidth: 2,
    borderTopColor: 'rgba(0,229,255,0.4)',
    maxHeight: '85%',
  },
  editModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  editModalTitle: {
    ...typography.styles.h5,
    color: colors.neutral.white,
    fontWeight: '800',
  },
  editModalBody: {
    paddingHorizontal: spacing[5],
    paddingTop: spacing[4],
    maxHeight: 400,
  },
  editField: { marginBottom: spacing[4] },
  editLabel: {
    ...typography.styles.bodySmall,
    color: colors.accent.cyan,
    fontWeight: '700',
    marginBottom: spacing[2],
  },
  editInput: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    color: colors.neutral.white,
    ...typography.styles.body,
    borderWidth: 1,
    borderColor: 'rgba(0,229,255,0.3)',
  },
  editInputArea: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  editSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  editImageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    backgroundColor: 'rgba(0,229,255,0.1)',
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: 'rgba(0,229,255,0.3)',
  },
  editImageBtnText: {
    ...typography.styles.body,
    color: colors.accent.cyan,
    fontWeight: '600',
  },
  editImageList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
    marginTop: spacing[2],
  },
  editImageThumbWrap: {
    position: 'relative',
    width: 64,
    height: 64,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  editImageThumb: {
    width: '100%',
    height: '100%',
  },
  editImageThumbRemove: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editModalFooter: {
    padding: spacing[5],
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  editSaveBtn: {
    backgroundColor: colors.accent.cyan,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing[4],
    alignItems: 'center',
    justifyContent: 'center',
  },
  editSaveBtnText: {
    ...typography.styles.body,
    color: colors.neutral.black,
    fontWeight: '800',
  },
});


