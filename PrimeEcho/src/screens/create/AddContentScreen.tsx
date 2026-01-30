/**
 * Add Content Screen
 * Standalone screen for creating or editing content (navigated from CreateContent list or ContentDetail Edit).
 */

import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  useColorScheme,
  ActivityIndicator,
  Alert,
  Image,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'react-native-linear-gradient';
// @ts-ignore
import Icon from 'react-native-vector-icons/Ionicons';
import { launchImageLibrary, ImageLibraryOptions } from 'react-native-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { contentService, userService } from '../../services';
import * as Haptics from 'react-native-haptic-feedback';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { API_CONFIG } from '../../config/api';
import type { MyContentItem } from './ContentDetailScreen';
import { RootStackParamList } from '../../navigation/AppNavigator';

interface MyProductForPick {
  _id?: string;
  id?: string;
  name: string;
  price?: number;
  images?: string[];
  premium?: boolean;
}

const CONTENT_CATEGORIES = ['clothing', 'ball', 'tech', 'beauty', 'home', 'food', 'other'];

type AddContentRouteProp = RouteProp<RootStackParamList, 'AddContent'>;
type AddContentNavProp = StackNavigationProp<RootStackParamList>;

export const AddContentScreen: React.FC = () => {
  const navigation = useNavigation<AddContentNavProp>();
  const route = useRoute<AddContentRouteProp>();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const editingItem = route.params?.content ?? null;
  const isUpdate = editingItem != null;

  // Product picker modal
  const [showProductPickerModal, setShowProductPickerModal] = useState(false);
  const [myProductsList, setMyProductsList] = useState<MyProductForPick[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('clothing');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<{ id: string; name?: string }[]>([]);
  const [contentType, setContentType] = useState<'video' | 'image'>('video');
  const [thumbnailUri, setThumbnailUri] = useState<string | null>(null);
  const [contentUri, setContentUri] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [uploadStartTime, setUploadStartTime] = useState(0);

  useEffect(() => {
    if (editingItem) {
      setTitle(editingItem.title != null ? editingItem.title : '');
      setDescription(editingItem.description != null ? editingItem.description : '');
      setCategory(editingItem.category != null ? editingItem.category : 'clothing');
      setTags(Array.isArray(editingItem.tags) ? editingItem.tags : []);
      const productIds = Array.isArray(editingItem.products) ? editingItem.products : [];
      setSelectedProducts(productIds.map((pid) => ({ id: String(pid), name: undefined })));
      setContentType(editingItem.type === 'image' ? 'image' : 'video');
      setThumbnailUri(null);
      setContentUri(null);
      if (productIds.length > 0) {
        userService.getMyProducts().then((list) => {
          const products = Array.isArray(list) ? list : [];
          setSelectedProducts((prev) =>
            prev.map((p) => {
              const match = products.find((x: MyProductForPick) => String(x._id ?? x.id) === String(p.id));
              return { id: p.id, name: match?.name ?? p.name };
            })
          );
        }).catch(() => {});
      }
    }
  }, [editingItem]);

  const handleBack = () => {
    if (navigation.canGoBack?.()) {
      navigation.goBack();
    } else {
      (navigation as any).navigate('CreateContent');
    }
  };

  const addTag = () => {
    const t = tagInput.trim();
    if (t && !tags.includes(t)) {
      setTags([...tags, t]);
      setTagInput('');
      Haptics.trigger('impactLight');
    }
  };

  const removeTag = (tag: string) => setTags(tags.filter((x) => x !== tag));

  const productIds = selectedProducts.map((p) => p.id);
  const removeProductId = (id: string) => setSelectedProducts(selectedProducts.filter((p) => p.id !== id));

  const openProductPicker = useCallback(async () => {
    setShowProductPickerModal(true);
    setLoadingProducts(true);
    try {
      const list = await userService.getMyProducts();
      setMyProductsList(Array.isArray(list) ? list : []);
    } catch {
      setMyProductsList([]);
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  const selectProductFromPicker = (product: MyProductForPick) => {
    const rawId = product._id ?? product.id;
    const id = rawId != null ? String(rawId).trim() : '';
    if (id && !productIds.includes(id)) {
      setSelectedProducts((prev) => [...prev, { id, name: product.name || 'Product' }]);
      Haptics.trigger('impactLight');
    }
    setShowProductPickerModal(false);
  };

  const pickThumbnail = () => {
    launchImageLibrary(
      { mediaType: 'photo', includeBase64: false } as ImageLibraryOptions,
      (res) => {
        if (res.didCancel) return;
        if (res.errorMessage) {
          Alert.alert('Error', res.errorMessage);
          return;
        }
        if (res.assets && res.assets.length > 0 && res.assets[0].uri) {
          setThumbnailUri(res.assets[0].uri);
          Haptics.trigger('impactLight');
        }
      }
    );
  };

  const pickContent = () => {
    const mediaType = contentType === 'video' ? 'video' : 'photo';
    launchImageLibrary(
      { mediaType, includeBase64: false } as ImageLibraryOptions,
      (res) => {
        if (res.didCancel) return;
        if (res.errorMessage) {
          Alert.alert('Error', res.errorMessage);
          return;
        }
        if (res.assets && res.assets.length > 0 && res.assets[0].uri) {
          setContentUri(res.assets[0].uri);
          Haptics.trigger('impactLight');
        }
      }
    );
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setUploadProgress(isUpdate ? 'Preparing update...' : 'Preparing upload...');
    setUploadStartTime(Date.now());
    try {
      const token = await AsyncStorage.getItem('@TradeWave:authToken');
      const contentId: string = isUpdate ? (editingItem?._id || editingItem?.id || '') : '';

      if (title !== '' && token && description !== '' && (isUpdate || (contentUri && contentUri.length > 0))) {
        const data = new FormData();

        data.append('title', title.trim());
        data.append('description', description.trim());
        data.append('category', category);
        data.append('type', contentType);

        if (tags && tags.length > 0) {
          tags.forEach((tag) => {
            data.append('tags[]', tag);
          });
        }

        if (productIds && productIds.length > 0) {
          productIds.forEach((productId) => {
            data.append('products[]', productId);
          });
        }

        if (contentUri) {
          const lower = contentUri.toLowerCase();
          let type = contentType === 'video' ? 'video/mp4' : 'image/jpeg';
          let name = contentType === 'video' ? 'content.mp4' : 'content.jpg';
          if (lower.endsWith('.png')) {
            type = 'image/png';
            name = 'content.png';
          } else if (lower.endsWith('.mp4')) {
            type = 'video/mp4';
            name = 'content.mp4';
          } else if (lower.endsWith('.mov')) {
            type = 'video/quicktime';
            name = 'content.mov';
          }
          const fileName = contentUri.split('/').pop() || name;
          data.append('content', {
            uri: contentUri,
            name: fileName || name,
            type: type,
          });
        } else if (!isUpdate) {
          setSubmitting(false);
          setUploadProgress('');
          return Alert.alert('Content file is required!');
        }

        if (thumbnailUri) {
          const lower = thumbnailUri.toLowerCase();
          let thumbType = 'image/jpeg';
          let thumbName = 'thumbnail.jpg';
          if (lower.endsWith('.png')) {
            thumbType = 'image/png';
            thumbName = 'thumbnail.png';
          }
          const thumbFileName = thumbnailUri.split('/').pop() || thumbName;
          data.append('thumbnail', {
            uri: thumbnailUri,
            name: thumbFileName || thumbName,
            type: thumbType,
          });
        }

        const url = isUpdate
          ? `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.USER.UPDATE_CONTENT(contentId)}`
          : `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.USER.CREATE_CONTENT}`;

        const request = {
          method: isUpdate ? 'PATCH' : 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: data,
        };

        setUploadProgress(isUpdate ? 'Updating content...' : 'Uploading to server...');
        const response = await fetch(url, request);

        if (response.ok) {
          const uploadTime = ((Date.now() - uploadStartTime) / 1000).toFixed(1);
          const responseData = await response.json().catch(() => ({}));
          Haptics.trigger('notificationSuccess');
          Alert.alert(isUpdate ? 'Saved' : 'Done', isUpdate ? 'Content updated.' : `Content created.\n\nUpload time: ${uploadTime}s`);
          if (isUpdate) {
            const updatedContent = responseData.content ?? responseData.data ?? { ...editingItem, title, description, category, tags, type: contentType };
            (navigation as any).navigate('ContentDetail', { content: updatedContent });
          } else {
            (navigation as any).navigate('CreateContent');
          }
        } else {
          const errorData = await response.json().catch(() => ({}));
          Alert.alert('Failed to ' + (isUpdate ? 'update' : 'create') + ' content', errorData.message || 'Failed');
        }
      } else {
        throw new Error('Missing required fields');
      }
    } catch (error) {
      Alert.alert('Error', 'Unable to ' + (isUpdate ? 'update' : 'create') + ' content');
      console.error('Unable to ' + (isUpdate ? 'update' : 'create') + ' content', error);
    } finally {
      setSubmitting(false);
      setUploadProgress('');
    }
  };

  const pickableProducts = myProductsList;

  return (
    <View style={[styles.container, { backgroundColor: isDark ? colors.dark.background : colors.light.background }]}>
      <LinearGradient
        colors={isDark ? ['#0A0A0A', '#1A1A2E', '#16213E'] : ['#E6F0FF', '#FFFFFF', '#F5F0FF']}
        style={StyleSheet.absoluteFill}
      />
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={[styles.header, { backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.7)', borderBottomColor: isDark ? 'rgba(0,229,255,0.2)' : 'rgba(61,107,214,0.1)' }]}>
          <TouchableOpacity style={[styles.headerBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(61,107,214,0.1)' }]} onPress={handleBack} activeOpacity={0.7} disabled={submitting}>
            <Icon name="chevron-back" size={22} color={isDark ? colors.neutral[300] : colors.neutral[800]} />
          </TouchableOpacity>
          <View style={styles.headerTitleWrap}>
            <Text style={[styles.headerTitle, { color: isDark ? colors.neutral.white : colors.neutral[900] }]}>{isUpdate ? 'Update Content' : 'Add Content'}</Text>
            <View style={[styles.headerAccent, { backgroundColor: colors.accent.cyan }]} />
          </View>
          <View style={styles.headerBtnPlaceholder} />
        </View>

        <ScrollView style={[styles.body, styles.formBody]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={styles.formGroup}>
            <Text style={[styles.formLabel, { color: isDark ? colors.neutral[300] : colors.neutral[700] }]}>Title *</Text>
            <TextInput
              style={[styles.formInput, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : colors.neutral[100], borderColor: isDark ? 'rgba(0,229,255,0.3)' : colors.neutral[200], color: isDark ? colors.neutral.white : colors.neutral[900] }]}
              placeholder="Title"
              placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[500]}
              value={title}
              onChangeText={setTitle}
              selectionColor={colors.accent.cyan}
            />
          </View>
          <View style={styles.formGroup}>
            <Text style={[styles.formLabel, { color: isDark ? colors.neutral[300] : colors.neutral[700] }]}>Description</Text>
            <TextInput
              style={[styles.formInput, styles.inputMultiline, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : colors.neutral[100], borderColor: isDark ? 'rgba(0,229,255,0.3)' : colors.neutral[200], color: isDark ? colors.neutral.white : colors.neutral[900] }]}
              placeholder="Description"
              placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[500]}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
              selectionColor={colors.accent.cyan}
            />
          </View>
          <View style={styles.formGroup}>
            <Text style={[styles.formLabel, { color: isDark ? colors.neutral[300] : colors.neutral[700] }]}>Category</Text>
            <View style={styles.categoryGrid}>
              {CONTENT_CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat}
                  style={[styles.categoryChip, { backgroundColor: category === cat ? colors.accent.cyan : (isDark ? 'rgba(255,255,255,0.08)' : colors.neutral[200]), borderColor: category === cat ? colors.accent.cyan : 'transparent' }]}
                  onPress={() => setCategory(cat)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.categoryChipText, { color: category === cat ? colors.neutral.black : (isDark ? colors.neutral[300] : colors.neutral[700]) }]}>{cat}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          <View style={styles.formGroup}>
            <Text style={[styles.formLabel, { color: isDark ? colors.neutral[300] : colors.neutral[700] }]}>Tags</Text>
            <View style={styles.tagRow}>
              <TextInput
                style={[styles.formInput, styles.inputFlex, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : colors.neutral[100], borderColor: isDark ? 'rgba(0,229,255,0.3)' : colors.neutral[200], color: isDark ? colors.neutral.white : colors.neutral[900] }]}
                placeholder="Add tag"
                placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[500]}
                value={tagInput}
                onChangeText={setTagInput}
                onSubmitEditing={addTag}
                returnKeyType="done"
                selectionColor={colors.accent.cyan}
              />
              <TouchableOpacity style={[styles.tagAdd, { backgroundColor: colors.accent.cyan }]} onPress={addTag} activeOpacity={0.8}>
                <Icon name="add" size={20} color={colors.neutral.black} />
              </TouchableOpacity>
            </View>
            {tags.length > 0 && (
              <View style={styles.tagList}>
                {tags.map((tag) => (
                  <TouchableOpacity key={tag} style={[styles.tagChip, { backgroundColor: isDark ? 'rgba(0,229,255,0.2)' : colors.primary[50] }]} onPress={() => removeTag(tag)} activeOpacity={0.7}>
                    <Text style={[styles.tagChipText, { color: isDark ? colors.neutral.white : colors.neutral[900] }]}>{tag}</Text>
                    <Icon name="close-circle" size={16} color={isDark ? colors.neutral[400] : colors.neutral[600]} />
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
          <View style={styles.formGroup}>
            <Text style={[styles.formLabel, { color: isDark ? colors.neutral[300] : colors.neutral[700] }]}>Products</Text>
            <Text style={[styles.formSub, { color: isDark ? colors.neutral[400] : colors.neutral[600], marginBottom: spacing[2] }]}>Choose from your products — they will be linked by name.</Text>
            <TouchableOpacity style={[styles.tagAdd, styles.chooseProductsBtn, { backgroundColor: isDark ? 'rgba(0,229,255,0.2)' : colors.primary[100] }]} onPress={openProductPicker} activeOpacity={0.8}>
              <Icon name="list" size={20} color={colors.accent.cyan} />
              <Text style={[styles.chooseProductsBtnText, { color: colors.accent.cyan }]}>Choose from my products</Text>
            </TouchableOpacity>
            {selectedProducts.length > 0 && (
              <View style={styles.tagList}>
                {selectedProducts.map((p) => (
                  <TouchableOpacity key={p.id} style={[styles.tagChip, { backgroundColor: isDark ? 'rgba(0,229,255,0.2)' : colors.primary[50] }]} onPress={() => removeProductId(p.id)} activeOpacity={0.7}>
                    <Text style={[styles.tagChipText, { color: isDark ? colors.neutral.white : colors.neutral[900] }]} numberOfLines={1}>{p.name || 'Product'}</Text>
                    <Icon name="close-circle" size={16} color={isDark ? colors.neutral[400] : colors.neutral[600]} />
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
          <View style={[styles.formGroup, styles.switchRow]}>
            <Text style={[styles.formLabel, { color: isDark ? colors.neutral[300] : colors.neutral[700] }]}>Type</Text>
            <View style={styles.typeRow}>
              <TouchableOpacity style={[styles.typeChip, contentType === 'video' && styles.typeChipActive]} onPress={() => setContentType('video')}>
                <Text style={[styles.typeChipText, { color: contentType === 'video' ? colors.neutral.black : (isDark ? colors.neutral[400] : colors.neutral[600]) }]}>Video</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.typeChip, contentType === 'image' && styles.typeChipActive]} onPress={() => setContentType('image')}>
                <Text style={[styles.typeChipText, { color: contentType === 'image' ? colors.neutral.black : (isDark ? colors.neutral[400] : colors.neutral[600]) }]}>Image</Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={styles.formGroup}>
            <Text style={[styles.formLabel, { color: isDark ? colors.neutral[300] : colors.neutral[700] }]}>Thumbnail</Text>
            <TouchableOpacity style={[styles.uploadArea, { borderColor: isDark ? 'rgba(0,229,255,0.3)' : colors.neutral[300], backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : colors.neutral[100] }]} onPress={pickThumbnail} activeOpacity={0.8}>
              <Icon name="images-outline" size={32} color={colors.accent.cyan} />
              <Text style={[styles.uploadText, { color: isDark ? colors.neutral[300] : colors.neutral[700] }]}>Pick thumbnail</Text>
              {thumbnailUri ? <Image source={{ uri: thumbnailUri }} style={styles.thumb} resizeMode="cover" /> : <Text style={[styles.uploadSub, { color: isDark ? colors.neutral[500] : colors.neutral[500] }]}>Optional</Text>}
            </TouchableOpacity>
          </View>
          <View style={styles.formGroup}>
            <Text style={[styles.formLabel, { color: isDark ? colors.neutral[300] : colors.neutral[700] }]}>Content (video or image) {isUpdate ? '(optional)' : '*'}</Text>
            <TouchableOpacity style={[styles.uploadArea, { borderColor: isDark ? 'rgba(0,229,255,0.3)' : colors.neutral[300], backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : colors.neutral[100] }]} onPress={pickContent} activeOpacity={0.8}>
              <Icon name={contentType === 'video' ? 'videocam-outline' : 'image-outline'} size={32} color={colors.accent.cyan} />
              <Text style={[styles.uploadText, { color: isDark ? colors.neutral[300] : colors.neutral[700] }]}>{contentType === 'video' ? 'Pick video' : 'Pick image'}</Text>
              <Text style={[styles.uploadSub, { color: isDark ? colors.neutral[500] : colors.neutral[500] }]}>{contentUri ? 'Selected' : (isUpdate ? 'Keeps existing' : 'Required')}</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* Fixed footer – submit button always visible (same pattern as Create Product / Create Shoutout) */}
        <View style={[styles.footer, { borderTopColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }]}>
          {submitting && uploadProgress !== '' && (
            <View style={[styles.uploadProgress, { backgroundColor: isDark ? 'rgba(0,229,255,0.1)' : 'rgba(61,107,214,0.1)' }]}>
              <ActivityIndicator size="small" color={colors.accent.cyan} style={{ marginRight: spacing[2] }} />
              <Text style={[styles.uploadProgressText, { color: isDark ? colors.neutral[300] : colors.neutral[600] }]}>
                {uploadProgress}
              </Text>
            </View>
          )}
          <TouchableOpacity
            style={[styles.submitBtn, { backgroundColor: colors.accent.cyan }]}
            onPress={handleSubmit}
            disabled={submitting || !title.trim() || (!isUpdate && !contentUri)}
            activeOpacity={0.8}
          >
            {submitting ? (
              <>
                <ActivityIndicator color={colors.neutral.black} size="small" style={{ marginRight: spacing[2] }} />
                <Text style={styles.submitText}>{uploadProgress || (isUpdate ? 'Updating...' : 'Creating...')}</Text>
              </>
            ) : (
              <Text style={styles.submitText}>{isUpdate ? 'Update Content' : 'Add Content'}</Text>
            )}
          </TouchableOpacity>
          {!submitting && (
            <Text style={[styles.uploadNote, { color: isDark ? colors.neutral[500] : colors.neutral[500] }]}>
              Video/image uploads may take a moment depending on your connection
            </Text>
          )}
        </View>
      </SafeAreaView>

      {/* Product picker modal */}
      <Modal visible={showProductPickerModal} animationType="slide" transparent onRequestClose={() => setShowProductPickerModal(false)}>
        <View style={styles.pickerOverlay}>
          <View style={styles.pickerModal}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>Your products</Text>
              <TouchableOpacity onPress={() => setShowProductPickerModal(false)} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                <Icon name="close" size={24} color="#000" />
              </TouchableOpacity>
            </View>
            <Text style={styles.pickerSubtitle}>Tap any product below to pick it. It will be added to your content and shown by name.</Text>
            {loadingProducts ? (
              <View style={styles.pickerLoading}>
                <ActivityIndicator size="large" color="#000" />
                <Text style={styles.pickerLoadingText}>Loading products...</Text>
              </View>
            ) : pickableProducts.length === 0 ? (
              <View style={styles.pickerEmpty}>
                <Text style={styles.pickerEmptyText}>No products to show</Text>
              </View>
            ) : (
              <ScrollView style={styles.pickerList} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.pickerListContent}>
                {pickableProducts.map((product, index) => {
                  const rawId = product._id ?? product.id;
                  const id = rawId != null ? String(rawId) : '';
                  const key = id || `product-${index}`;
                  const priceVal = typeof product.price === 'number' ? product.price : Number(product.price);
                  const priceStr = !Number.isNaN(priceVal) ? `$${priceVal.toFixed(2)}` : '—';
                  const img = product.images?.[0] ?? (product as any).image;
                  const imgUri = typeof img === 'string' ? img : undefined;
                  return (
                    <TouchableOpacity key={key} style={styles.pickerItem} onPress={() => selectProductFromPicker(product)} activeOpacity={0.7}>
                      {imgUri ? <Image source={{ uri: imgUri }} style={styles.pickerItemImage} resizeMode="cover" /> : <View style={[styles.pickerItemImage, styles.pickerItemImagePlaceholder]}><Icon name="image-outline" size={24} color="#000" /></View>}
                      <View style={styles.pickerItemBody}>
                        <Text style={styles.pickerItemName} numberOfLines={2}>{product.name || 'Product'}</Text>
                        <Text style={styles.pickerItemPrice}>{priceStr}</Text>
                      </View>
                      <View style={styles.pickerItemAction}>
                        <Text style={styles.pickerItemActionText}>Pick</Text>
                        <Icon name="add-circle" size={24} color={colors.accent.cyan} />
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
    borderBottomWidth: 1,
  },
  headerBtn: { width: 44, height: 44, borderRadius: borderRadius.lg, alignItems: 'center', justifyContent: 'center' },
  headerBtnPlaceholder: { width: 44 },
  headerTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  headerAccent: { width: 4, height: 24, borderRadius: 2 },
  headerTitle: { ...typography.styles.h5, fontWeight: '700' },
  body: { flex: 1 },
  formBody: { paddingHorizontal: spacing[5], paddingTop: spacing[4] },
  formGroup: { marginBottom: spacing[4] },
  formLabel: { fontWeight: '700', marginBottom: spacing[2], textTransform: 'uppercase', letterSpacing: 0.5, fontSize: 12 },
  formInput: { borderRadius: borderRadius.lg, paddingHorizontal: spacing[4], paddingVertical: spacing[3], ...typography.styles.body, borderWidth: 1.5 },
  inputMultiline: { minHeight: 80, textAlignVertical: 'top' },
  inputFlex: { flex: 1 },
  formSub: { ...typography.styles.caption },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  categoryChip: { paddingHorizontal: spacing[4], paddingVertical: spacing[2], borderRadius: borderRadius.full, borderWidth: 1 },
  categoryChipText: { ...typography.styles.bodySmall, fontWeight: '600' },
  tagRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  tagAdd: { width: 44, height: 44, borderRadius: borderRadius.lg, alignItems: 'center', justifyContent: 'center' },
  chooseProductsBtn: { flexDirection: 'row', alignSelf: 'flex-start', width: undefined, minHeight: 44, paddingHorizontal: spacing[4], gap: spacing[2], alignItems: 'center' },
  chooseProductsBtnText: { ...typography.styles.body, fontWeight: '600' },
  tagList: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2], marginTop: spacing[2] },
  tagChip: { flexDirection: 'row', alignItems: 'center', gap: spacing[1], paddingHorizontal: spacing[3], paddingVertical: spacing[2], borderRadius: borderRadius.full },
  tagChipText: { ...typography.styles.bodySmall, fontWeight: '600' },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  typeRow: { flexDirection: 'row', gap: spacing[2] },
  typeChip: { paddingHorizontal: spacing[4], paddingVertical: spacing[2], borderRadius: borderRadius.full, backgroundColor: 'rgba(255,255,255,0.08)' },
  typeChipActive: { backgroundColor: colors.accent.cyan },
  typeChipText: { ...typography.styles.bodySmall, fontWeight: '600' },
  uploadArea: { borderWidth: 2, borderStyle: 'dashed', borderRadius: borderRadius.xl, paddingVertical: spacing[6], alignItems: 'center', justifyContent: 'center', gap: spacing[2] },
  uploadText: { ...typography.styles.body, fontWeight: '700' },
  uploadSub: { ...typography.styles.caption },
  thumb: { width: 80, height: 80, borderRadius: borderRadius.lg },
  footer: { paddingHorizontal: spacing[5], paddingVertical: spacing[4], borderTopWidth: 1 },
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
  submitBtn: { borderRadius: borderRadius.xl, paddingVertical: spacing[4], alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  submitText: { ...typography.styles.body, color: colors.neutral.black, fontWeight: '700' },
  uploadNote: { ...typography.styles.caption, textAlign: 'center', marginTop: spacing[2], fontStyle: 'italic' },
  pickerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  pickerModal: { maxHeight: '80%', backgroundColor: colors.neutral.white, borderTopLeftRadius: borderRadius['2xl'], borderTopRightRadius: borderRadius['2xl'], paddingBottom: spacing[6] },
  pickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing[5], paddingVertical: spacing[4], borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.08)' },
  pickerTitle: { ...typography.styles.h5, fontWeight: '700', color: colors.neutral.black },
  pickerSubtitle: { ...typography.styles.caption, color: colors.neutral.black, paddingHorizontal: spacing[5], paddingTop: spacing[2], paddingBottom: spacing[2] },
  pickerLoading: { padding: spacing[8], alignItems: 'center', gap: spacing[3] },
  pickerLoadingText: { ...typography.styles.body, color: colors.neutral.black },
  pickerEmpty: { padding: spacing[8], alignItems: 'center' },
  pickerEmptyText: { ...typography.styles.body, color: colors.neutral.black },
  pickerList: { maxHeight: 360 },
  pickerListContent: { paddingBottom: spacing[4] },
  pickerItem: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing[5], paddingVertical: spacing[4], borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.06)' },
  pickerItemImage: { width: 56, height: 56, borderRadius: borderRadius.lg },
  pickerItemImagePlaceholder: { backgroundColor: colors.neutral[200], alignItems: 'center', justifyContent: 'center' },
  pickerItemBody: { flex: 1, marginLeft: spacing[3] },
  pickerItemName: { ...typography.styles.body, fontWeight: '600', color: colors.neutral.black },
  pickerItemPrice: { ...typography.styles.caption, color: colors.neutral.black, marginTop: 2 },
  pickerItemAction: { flexDirection: 'row', alignItems: 'center', gap: spacing[1] },
  pickerItemActionText: { ...typography.styles.bodySmall, fontWeight: '700', color: colors.accent.cyan },
});
