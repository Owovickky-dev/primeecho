/**
 * Create Product Screen
 * Full-screen form to add a new product (replaces the create product modal).
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  useColorScheme,
  Alert,
  Image,
  Platform,
  Switch,
  ActivityIndicator,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { launchImageLibrary, type ImageLibraryOptions } from 'react-native-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors, typography, spacing, borderRadius } from '../../theme';
import * as Haptics from 'react-native-haptic-feedback';
import { API_CONFIG } from '../../config/api';

interface ProductFormData {
  name: string;
  description: string;
  price: string;
  originalPrice: string;
  category: string;
  tags: string[];
  tagInput: string;
  featured: boolean;
  stock: string;
  specification: Record<string, string>;
  specKey: string;
  specValue: string;
}

const CATEGORIES = ['clothing', 'ball', 'tech', 'beauty', 'home', 'food', 'other'];

const TAB_BAR_EXTRA = 88;

export const CreateProductScreen: React.FC = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const [productForm, setProductForm] = useState<ProductFormData>({
    name: '',
    description: '',
    price: '',
    originalPrice: '',
    category: 'clothing',
    tags: [],
    tagInput: '',
    featured: false,
    stock: '',
    specification: {},
    specKey: '',
    specValue: '',
  });
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [isCreatingProduct, setIsCreatingProduct] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [uploadStartTime, setUploadStartTime] = useState(0);

  const handleSelectImages = () => {
    Haptics.trigger('impactMedium');
    launchImageLibrary(
      { mediaType: 'photo', selectionLimit: 1, quality: 0.8 } as ImageLibraryOptions,
      (response: any) => {
        if (response.didCancel) return;
        if (response.errorCode) {
          Alert.alert('Error', response.errorMessage || 'Failed to pick image');
          return;
        }
        if (response.assets?.[0]?.uri) {
          setSelectedImages([response.assets[0].uri]);
          Haptics.trigger('impactLight');
        }
      }
    );
  };

  const handleRemoveImage = (index: number) => {
    Haptics.trigger('impactLight');
    setSelectedImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCreateProduct = async () => {
    setIsCreatingProduct(true);
    setUploadProgress('Preparing upload...');
    setUploadStartTime(Date.now());

    try {
      const token = await AsyncStorage.getItem('@TradeWave:authToken');
      if (!productForm.name.trim()) {
        Alert.alert('Error', 'Product name is required');
        setIsCreatingProduct(false);
        return;
      }
      if (!productForm.price.trim()) {
        Alert.alert('Error', 'Price is required');
        setIsCreatingProduct(false);
        return;
      }
      if (selectedImages.length === 0) {
        Alert.alert('Error', 'At least one image is required');
        setIsCreatingProduct(false);
        return;
      }
      if (!token) {
        Alert.alert('Error', 'Authentication token not found');
        setIsCreatingProduct(false);
        return;
      }

      setUploadProgress('Building form data...');
      const formData = new FormData();
      formData.append('name', productForm.name.trim());
      formData.append('description', (productForm.description || '').trim());
      formData.append('price', productForm.price.trim());
      formData.append('originalPrice', (productForm.originalPrice || productForm.price || '0').trim());
      formData.append('category', (productForm.category || 'other').trim());
      formData.append('featured', productForm.featured ? 'true' : 'false');
      formData.append('stock', (productForm.stock || '0').trim());
      if (productForm.specification && Object.keys(productForm.specification).length > 0) {
        formData.append('specifications', JSON.stringify(productForm.specification));
      }
      if (productForm.tags?.length > 0) {
        formData.append('tags', JSON.stringify(productForm.tags));
      }
      const uri = selectedImages[0];
      const uriLower = uri.toLowerCase();
      let mimeType = 'image/jpeg';
      let extension = 'jpg';
      if (uriLower.endsWith('.png')) {
        mimeType = 'image/png';
        extension = 'png';
      } else if (uriLower.endsWith('.gif')) {
        mimeType = 'image/gif';
        extension = 'gif';
      } else if (uriLower.endsWith('.webp')) {
        mimeType = 'image/webp';
        extension = 'webp';
      }
      const cleanUri = Platform.OS === 'android' ? uri : uri.replace('file://', '');
      formData.append('images', { uri: cleanUri, type: mimeType, name: `product_${Date.now()}.${extension}` } as any);

      setUploadProgress('Uploading to server...');
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 90000);
      const response = await fetch(`${API_CONFIG.BASE_URL}/user/create-product`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      const responseText = await response.text();

      if (response.ok) {
        const uploadTime = ((Date.now() - uploadStartTime) / 1000).toFixed(1);
        Haptics.trigger('notificationSuccess');
        Alert.alert('Success', `Product created successfully!\n\nUpload time: ${uploadTime}s`, [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      } else {
        let errorMessage = 'Failed to create product';
        try {
          const errorData = responseText ? JSON.parse(responseText) : null;
          errorMessage = (errorData?.message || errorData?.error) || errorMessage;
        } catch {
          errorMessage = responseText || errorMessage;
        }
        Alert.alert('Error', errorMessage);
      }
    } catch (error: any) {
      const message =
        error?.name === 'AbortError'
          ? 'Upload timed out. Please try again on a stronger connection.'
          : error instanceof Error
            ? error.message
            : 'Unable to create product. Please check your network connection.';
      Alert.alert('Error', message);
    } finally {
      setIsCreatingProduct(false);
      setUploadProgress('');
    }
  };

  const addTag = () => {
    const t = productForm.tagInput.trim().toLowerCase();
    if (!t || productForm.tags.includes(t)) return;
    setProductForm({ ...productForm, tags: [...productForm.tags, t], tagInput: '' });
    Haptics.trigger('impactLight');
  };

  const removeTag = (tag: string) => {
    setProductForm({ ...productForm, tags: productForm.tags.filter((x) => x !== tag) });
    Haptics.trigger('impactLight');
  };

  const addSpec = () => {
    const k = productForm.specKey.trim();
    const v = productForm.specValue.trim();
    if (!k) return;
    setProductForm({
      ...productForm,
      specification: { ...productForm.specification, [k]: v },
      specKey: '',
      specValue: '',
    });
    Haptics.trigger('impactLight');
  };

  const removeSpec = (key: string) => {
    const next = { ...productForm.specification };
    delete next[key];
    setProductForm({ ...productForm, specification: next });
    Haptics.trigger('impactLight');
  };

  const inputBg = isDark ? 'rgba(255,255,255,0.06)' : colors.neutral[100];
  const inputBorder = isDark ? 'rgba(0,229,255,0.3)' : colors.neutral[200];
  const textColor = isDark ? colors.neutral.white : colors.neutral[900];

  const isDisabled =
    isCreatingProduct ||
    !productForm.name.trim() ||
    !productForm.price.trim() ||
    selectedImages.length === 0;

  return (
    <View style={[styles.container, isDark ? styles.containerDark : styles.containerLight]}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Header – same structure as Add Content */}
        <View style={[styles.header, { backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.7)', borderBottomColor: isDark ? 'rgba(0,229,255,0.2)' : 'rgba(61,107,214,0.1)' }]}>
          <TouchableOpacity
            style={[styles.backBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(61,107,214,0.1)' }]}
            onPress={() => !isCreatingProduct && navigation.goBack()}
            activeOpacity={0.7}
          >
            <Icon name="chevron-back" size={22} color={isDark ? colors.neutral[300] : colors.neutral[800]} />
          </TouchableOpacity>
          <View style={styles.headerTitleWrap}>
            <Text style={[styles.headerTitle, { color: isDark ? colors.neutral.white : colors.neutral[900] }]}>
              Create Product
            </Text>
            <View style={[styles.headerAccent, { backgroundColor: colors.accent.cyan }]} />
          </View>
          <View style={styles.headerSpacer} />
        </View>

        <KeyboardAvoidingView
          style={styles.keyboard}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
        >
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.accent.cyan }]}>Name *</Text>
              <TextInput
                style={[styles.input, { backgroundColor: inputBg, color: textColor, borderColor: inputBorder }]}
                placeholder="e.g. Basketball"
                placeholderTextColor={colors.neutral[500]}
                value={productForm.name}
                onChangeText={(text) => setProductForm({ ...productForm, name: text })}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.accent.cyan }]}>Description</Text>
              <TextInput
                style={[styles.input, styles.inputMultiline, { backgroundColor: inputBg, color: textColor, borderColor: inputBorder }]}
                placeholder="Basketball for sale"
                placeholderTextColor={colors.neutral[500]}
                value={productForm.description}
                onChangeText={(text) => setProductForm({ ...productForm, description: text })}
                multiline
                numberOfLines={3}
              />
            </View>

            <View style={styles.row}>
              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: colors.accent.cyan }]}>Price *</Text>
                <View style={[styles.priceWrap, { backgroundColor: inputBg, borderColor: inputBorder }]}>
                  <Text style={styles.currency}>$</Text>
                  <TextInput
                    style={[styles.priceInput, { color: textColor }]}
                    placeholder="135"
                    placeholderTextColor={colors.neutral[500]}
                    value={productForm.price}
                    onChangeText={(text) => setProductForm({ ...productForm, price: text })}
                    keyboardType="decimal-pad"
                  />
                </View>
              </View>
              <View style={[styles.formGroup, { flex: 1 }]}>
                <Text style={[styles.label, { color: colors.accent.cyan }]}>Original Price</Text>
                <View style={[styles.priceWrap, { backgroundColor: inputBg, borderColor: inputBorder }]}>
                  <Text style={styles.currency}>$</Text>
                  <TextInput
                    style={[styles.priceInput, { color: textColor }]}
                    placeholder="150"
                    placeholderTextColor={colors.neutral[500]}
                    value={productForm.originalPrice}
                    onChangeText={(text) => setProductForm({ ...productForm, originalPrice: text })}
                    keyboardType="decimal-pad"
                  />
                </View>
              </View>
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.accent.cyan }]}>Category</Text>
              <View style={styles.categoryGrid}>
                {CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.categoryChip,
                      {
                        backgroundColor: productForm.category === cat ? colors.accent.cyan : (isDark ? 'rgba(255,255,255,0.08)' : colors.neutral[200]),
                        borderColor: productForm.category === cat ? colors.accent.cyan : 'transparent',
                      },
                    ]}
                    onPress={() => {
                      setProductForm({ ...productForm, category: cat });
                      Haptics.trigger('impactLight');
                    }}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.categoryChipText,
                        { color: productForm.category === cat ? colors.neutral.black : (isDark ? colors.neutral[300] : colors.neutral[700]) },
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.accent.cyan }]}>Tags</Text>
              <View style={styles.tagRow}>
                <TextInput
                  style={[styles.input, { flex: 1, backgroundColor: inputBg, color: textColor, borderColor: inputBorder }]}
                  placeholder="ball, basketball"
                  placeholderTextColor={colors.neutral[500]}
                  value={productForm.tagInput}
                  onChangeText={(text) => setProductForm({ ...productForm, tagInput: text })}
                  onSubmitEditing={addTag}
                  returnKeyType="done"
                />
                <TouchableOpacity style={styles.tagAdd} onPress={addTag} activeOpacity={0.8}>
                  <Icon name="add" size={20} color={colors.neutral.black} />
                </TouchableOpacity>
              </View>
              {productForm.tags.length > 0 && (
                <View style={styles.tagList}>
                  {productForm.tags.map((tag) => (
                    <TouchableOpacity
                      key={tag}
                      style={[styles.tagChip, { backgroundColor: isDark ? 'rgba(0,229,255,0.2)' : colors.primary[50] }]}
                      onPress={() => removeTag(tag)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.tagChipText}>{tag}</Text>
                      <Icon name="close-circle" size={16} color={colors.accent.cyan} />
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            <View style={[styles.formGroup, styles.switchRow]}>
              <Text style={[styles.label, { color: colors.accent.cyan }]}>Featured</Text>
              <Switch
                value={productForm.featured}
                onValueChange={(v) => setProductForm({ ...productForm, featured: v })}
                trackColor={{ false: colors.neutral[600], true: colors.accent.cyan }}
                thumbColor={colors.neutral.white}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.accent.cyan }]}>Stock</Text>
              <TextInput
                style={[styles.input, { backgroundColor: inputBg, color: textColor, borderColor: inputBorder }]}
                placeholder="49"
                placeholderTextColor={colors.neutral[500]}
                value={productForm.stock}
                onChangeText={(text) => setProductForm({ ...productForm, stock: text })}
                keyboardType="number-pad"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.accent.cyan }]}>Specification (e.g. color: brown)</Text>
              <View style={styles.tagRow}>
                <TextInput
                  style={[styles.input, { flex: 1, backgroundColor: inputBg, color: textColor, borderColor: inputBorder }]}
                  placeholder="Key"
                  placeholderTextColor={colors.neutral[500]}
                  value={productForm.specKey}
                  onChangeText={(t) => setProductForm({ ...productForm, specKey: t })}
                />
                <TextInput
                  style={[styles.input, { flex: 1, backgroundColor: inputBg, color: textColor, borderColor: inputBorder }]}
                  placeholder="Value"
                  placeholderTextColor={colors.neutral[500]}
                  value={productForm.specValue}
                  onChangeText={(t) => setProductForm({ ...productForm, specValue: t })}
                />
                <TouchableOpacity style={styles.tagAdd} onPress={addSpec} activeOpacity={0.8}>
                  <Icon name="add" size={20} color={colors.neutral.black} />
                </TouchableOpacity>
              </View>
              {Object.keys(productForm.specification).length > 0 && (
                <View style={styles.tagList}>
                  {Object.entries(productForm.specification).map(([k, v]) => (
                    <TouchableOpacity
                      key={k}
                      style={[styles.tagChip, { backgroundColor: isDark ? 'rgba(0,229,255,0.2)' : colors.primary[50] }]}
                      onPress={() => removeSpec(k)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.tagChipText}>{k}: {v}</Text>
                      <Icon name="close-circle" size={16} color={colors.accent.cyan} />
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            <View style={styles.formGroup}>
              <Text style={[styles.label, { color: colors.accent.cyan }]}>Images *</Text>
              <TouchableOpacity
                style={[styles.imageUpload, { borderColor: colors.accent.cyan, backgroundColor: isDark ? 'rgba(0,229,255,0.08)' : colors.primary[50] }]}
                onPress={handleSelectImages}
                activeOpacity={0.8}
              >
                <Icon name="images-outline" size={32} color={colors.accent.cyan} />
                <Text style={styles.imageUploadText}>Pick image (required)</Text>
                <Text style={styles.imageUploadSub}>{selectedImages.length} selected</Text>
              </TouchableOpacity>
              {selectedImages.length > 0 && (
                <View style={styles.imageList}>
                  {selectedImages.map((uri, i) => (
                    <View key={i} style={styles.imageThumbWrap}>
                      <Image source={{ uri }} style={styles.imageThumb} resizeMode="cover" />
                      <TouchableOpacity style={styles.imageThumbRemove} onPress={() => handleRemoveImage(i)}>
                        <Icon name="close" size={14} color={colors.neutral.white} />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: isDark ? 'rgba(0,229,255,0.2)' : 'rgba(0,0,0,0.08)',  }]}>
            {isCreatingProduct && uploadProgress !== '' && (
              <View style={[styles.uploadProgress, { backgroundColor: isDark ? 'rgba(0,229,255,0.1)' : 'rgba(61,107,214,0.1)' }]}>
                <ActivityIndicator size="small" color={colors.accent.cyan} style={{ marginRight: spacing[2] }} />
                <Text style={[styles.uploadProgressText, { color: isDark ? colors.neutral[300] : colors.neutral[600] }]}>
                  {uploadProgress}
                </Text>
              </View>
            )}
            <TouchableOpacity
              style={styles.submitBtn}
              onPress={handleCreateProduct}
              disabled={isDisabled}
              activeOpacity={0.8}
            >
              <View
                style={[
                  styles.submitBtnInner,
                  isDisabled ? styles.submitBtnInnerDisabled : styles.submitBtnInnerEnabled,
                ]}
              >
                {isCreatingProduct ? (
                  <View style={styles.submitBtnContent}>
                    <ActivityIndicator color={colors.neutral.white} />
                    <Text style={styles.submitBtnText}>{uploadProgress || 'Creating...'}</Text>
                  </View>
                ) : (
                  <Text style={styles.submitBtnText}>Create Product</Text>
                )}
              </View>
            </TouchableOpacity>
            {!isCreatingProduct && (
              <Text style={[styles.uploadNote, { color: isDark ? colors.neutral[500] : colors.neutral[500] }]}>
                Note: Image uploads may take 20–60 seconds depending on your connection
              </Text>
            )}
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  containerLight: { backgroundColor: '#F5F0FF' },
  containerDark: { backgroundColor: '#0A0A0F' },
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  headerAccent: { width: 4, height: 24, borderRadius: 2 },
  headerTitle: { ...typography.styles.h5, fontWeight: '700' },
  headerSpacer: { width: 44 },
  keyboard: { flex: 1 },
  scroll: { flex: 1 },
  scrollContent: { padding: spacing[5], paddingTop: spacing[4], paddingBottom: spacing[8] },
  formGroup: { marginBottom: spacing[4] },
  label: {
    fontWeight: '700',
    marginBottom: spacing[2],
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontSize: 12,
  },
  input: {
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    ...typography.styles.body,
    borderWidth: 1.5,
  },
  inputMultiline: { minHeight: 80, textAlignVertical: 'top' as const },
  row: { flexDirection: 'row', gap: spacing[4] },
  priceWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing[4],
    borderWidth: 1.5,
  },
  currency: { ...typography.styles.body, fontWeight: '600', marginRight: spacing[2], color: colors.accent.cyan },
  priceInput: { flex: 1, ...typography.styles.body, paddingVertical: spacing[3] },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  categoryChip: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  categoryChipText: { ...typography.styles.bodySmall, fontWeight: '600' },
  tagRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  tagAdd: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent.cyan,
  },
  tagList: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2], marginTop: spacing[2] },
  tagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.full,
  },
  tagChipText: { ...typography.styles.caption, fontWeight: '600', color: colors.accent.cyan },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  imageUpload: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: borderRadius.xl,
    paddingVertical: spacing[6],
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
  },
  imageUploadText: { ...typography.styles.body, fontWeight: '700', color: colors.accent.cyan },
  imageUploadSub: { ...typography.styles.caption, color: colors.neutral[500] },
  imageList: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2], marginTop: spacing[3] },
  imageThumbWrap: { position: 'relative', width: 72, height: 72, borderRadius: borderRadius.lg, overflow: 'hidden' },
  imageThumb: { width: '100%', height: '100%' },
  imageThumbRemove: {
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
  footer: {
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
    borderTopWidth: 1,
  },
  uploadProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[4],
    borderRadius: borderRadius.lg,
    marginBottom: spacing[3],
  },
  uploadProgressText: { ...typography.styles.bodySmall, fontWeight: '600' },
  submitBtn: { borderRadius: borderRadius.xl, overflow: 'hidden' },
  submitBtnInner: { paddingVertical: spacing[4], alignItems: 'center', justifyContent: 'center' },
  submitBtnInnerDisabled: { backgroundColor: '#4a4a4a' },
  submitBtnInnerEnabled: { backgroundColor: '#1a1a1a' },
  submitBtnContent: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  submitBtnText: { ...typography.styles.body, color: colors.neutral.white, fontWeight: '700' },
  uploadNote: { ...typography.styles.caption, textAlign: 'center', marginTop: spacing[2], fontStyle: 'italic' },
});
