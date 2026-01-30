/**
 * Content Detail Screen ("More" screen)
 * Shows a single content item. Edit icon opens a modal to edit content here, or navigate to AddContent screen.
 */

import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  useColorScheme,
  Modal,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'react-native-linear-gradient';
// @ts-ignore
import Icon from 'react-native-vector-icons/Ionicons';
import { launchImageLibrary, ImageLibraryOptions } from 'react-native-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import * as Haptics from 'react-native-haptic-feedback';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { userService } from '../../services';
import { API_CONFIG } from '../../config/api';

const CONTENT_CATEGORIES = ['clothing', 'ball', 'tech', 'beauty', 'home', 'food', 'other'];

interface MyProductForPick {
  _id?: string;
  id?: string;
  name: string;
  price?: number;
  images?: string[];
}

export interface ContentComment {
  _id?: string;
  id?: string;
  user?: { _id?: string; name?: string; avatar?: string };
  text?: string;
  createdAt?: string;
}

export interface MyContentItem {
  _id?: string;
  id?: string;
  title?: string;
  description?: string;
  category?: string;
  tags?: string[];
  products?: string[];
  type?: 'video' | 'image';
  premium?: boolean;
  thumbnail?: string;
  videoUrl?: string;
  contentUrl?: string;
  likeCount?: number;
  commentCount?: number;
  comments?: ContentComment[];
}

type ContentDetailRouteProp = RouteProp<RootStackParamList, 'ContentDetail'>;
type ContentDetailNavProp = StackNavigationProp<RootStackParamList>;

export const ContentDetailScreen: React.FC = () => {
  const navigation = useNavigation<ContentDetailNavProp>();
  const route = useRoute<ContentDetailRouteProp>();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { content: initialContent } = route.params;
  const [displayContent, setDisplayContent] = useState<MyContentItem>(initialContent);
  const content = displayContent;

  useEffect(() => {
    setDisplayContent(initialContent);
  }, [initialContent]);

  const thumb = content.thumbnail || content.videoUrl || content.contentUrl;
  const typeLabel = content.type === 'image' ? 'Image' : 'Video';
  const tags = Array.isArray(content.tags) ? content.tags : [];
  const likeCount = typeof content.likeCount === 'number' ? content.likeCount : 0;
  const commentCount = typeof content.commentCount === 'number' ? content.commentCount : (Array.isArray(content.comments) ? content.comments.length : 0);
  const comments = Array.isArray(content.comments) ? content.comments : [];

  // Edit modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [showProductPickerModal, setShowProductPickerModal] = useState(false);
  const [myProductsList, setMyProductsList] = useState<MyProductForPick[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('clothing');
  const [tagInput, setTagInput] = useState('');
  const [tagsForm, setTagsForm] = useState<string[]>([]);
  const [selectedProducts, setSelectedProducts] = useState<{ id: string; name?: string }[]>([]);
  const [contentType, setContentType] = useState<'video' | 'image'>('video');
  const [thumbnailUri, setThumbnailUri] = useState<string | null>(null);
  const [contentUri, setContentUri] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');

  const openEditModal = useCallback(() => {
    Haptics.trigger('impactMedium');
    setTitle(content.title ?? '');
    setDescription(content.description ?? '');
    setCategory(content.category ?? 'clothing');
    setTagsForm(Array.isArray(content.tags) ? content.tags : []);
    const productIds = Array.isArray(content.products) ? content.products : [];
    setSelectedProducts(productIds.map((pid) => ({ id: String(pid), name: undefined })));
    setContentType(content.type === 'image' ? 'image' : 'video');
    setThumbnailUri(null);
    setContentUri(null);
    setShowEditModal(true);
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
  }, [content]);

  const closeEditModal = () => {
    if (!submitting) setShowEditModal(false);
  };

  const handleBack = () => {
    if (navigation.canGoBack?.()) {
      navigation.goBack();
    } else {
      (navigation as any).navigate('CreateContent');
    }
  };

  const handleEdit = () => {
    openEditModal();
  };

  const addTag = () => {
    const t = tagInput.trim();
    if (t && !tagsForm.includes(t)) {
      setTagsForm((prev) => [...prev, t]);
      setTagInput('');
      Haptics.trigger('impactLight');
    }
  };
  const removeTag = (tag: string) => setTagsForm((prev) => prev.filter((x) => x !== tag));
  const productIds = selectedProducts.map((p) => p.id);
  const removeProductId = (id: string) => setSelectedProducts((prev) => prev.filter((p) => p.id !== id));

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
    launchImageLibrary({ mediaType: 'photo', includeBase64: false } as ImageLibraryOptions, (res) => {
      if (res.didCancel) return;
      if (res.errorMessage) { Alert.alert('Error', res.errorMessage); return; }
      if (res.assets?.[0]?.uri) { setThumbnailUri(res.assets[0].uri); Haptics.trigger('impactLight'); }
    });
  };

  const pickContent = () => {
    const mediaType = contentType === 'video' ? 'video' : 'photo';
    launchImageLibrary({ mediaType, includeBase64: false } as ImageLibraryOptions, (res) => {
      if (res.didCancel) return;
      if (res.errorMessage) { Alert.alert('Error', res.errorMessage); return; }
      if (res.assets?.[0]?.uri) { setContentUri(res.assets[0].uri); Haptics.trigger('impactLight'); }
    });
  };

  const handleSaveEdit = async () => {
    const contentId = content._id || content.id || '';
    if (!contentId) return;
    setSubmitting(true);
    setUploadProgress('Preparing update...');
    try {
      const token = await AsyncStorage.getItem('@TradeWave:authToken');
      if (!token || !title.trim() || !description.trim()) {
        Alert.alert('Error', 'Title and description are required.');
        setSubmitting(false);
        return;
      }
      const data = new FormData();
      data.append('title', title.trim());
      data.append('description', description.trim());
      data.append('premium', 'false');
      data.append('category', category);
      data.append('tags', JSON.stringify(tagsForm || []));
      data.append('products', JSON.stringify(productIds || []));
      data.append('type', contentType);

      if (contentUri) {
        const lower = contentUri.toLowerCase();
        let type = contentType === 'video' ? 'video/mp4' : 'image/jpeg';
        let name = contentType === 'video' ? 'content.mp4' : 'content.jpg';
        if (lower.endsWith('.png')) { type = 'image/png'; name = 'content.png'; }
        else if (lower.endsWith('.mov')) { type = 'video/quicktime'; name = 'content.mov'; }
        const fileName = contentUri.split('/').pop() || name;
        data.append('content', { uri: contentUri, name: fileName, type } as any);
      }
      if (thumbnailUri) {
        const lower = thumbnailUri.toLowerCase();
        const thumbType = lower.endsWith('.png') ? 'image/png' : 'image/jpeg';
        const thumbName = thumbnailUri.split('/').pop() || 'thumbnail.jpg';
        data.append('thumbnail', { uri: thumbnailUri, name: thumbName, type: thumbType } as any);
      }

      const url = `${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.USER.UPDATE_CONTENT(contentId)}`;
      setUploadProgress('Updating content...');
      const response = await fetch(url, { method: 'PATCH', headers: { Authorization: `Bearer ${token}` }, body: data });

      if (response.ok) {
        const responseData = await response.json().catch(() => ({}));
        Haptics.trigger('notificationSuccess');
        Alert.alert('Saved', 'Content updated.');
        const updated: MyContentItem = responseData.content ?? responseData.data ?? {
          ...content, title, description, category, tags: tagsForm, type: contentType, products: productIds,
        };
        setDisplayContent(updated);
        setShowEditModal(false);
      } else {
        const err = await response.json().catch(() => ({}));
        Alert.alert('Error', err?.message ?? 'Failed to update content.');
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to update content.');
    } finally {
      setSubmitting(false);
      setUploadProgress('');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: isDark ? colors.dark.background : colors.light.background }]}>
      <LinearGradient
        colors={isDark ? ['#0A0A0A', '#1A1A2E', '#16213E'] : ['#E6F0FF', '#FFFFFF', '#F5F0FF']}
        style={StyleSheet.absoluteFill}
      />
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Header with visible Edit icon */}
        <View style={[styles.header, { backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.7)', borderBottomColor: isDark ? 'rgba(0,229,255,0.2)' : 'rgba(61,107,214,0.1)' }]}>
          <TouchableOpacity style={[styles.headerBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(61,107,214,0.1)' }]} onPress={handleBack} activeOpacity={0.7}>
            <Icon name="chevron-back" size={22} color={isDark ? colors.neutral[300] : colors.neutral[800]} />
          </TouchableOpacity>
          <View style={styles.headerTitleWrap}>
            <Text style={[styles.headerTitle, { color: isDark ? colors.neutral.white : colors.neutral[900] }]} numberOfLines={1}>Content</Text>
            <View style={[styles.headerAccent, { backgroundColor: colors.accent.cyan }]} />
          </View>
          <TouchableOpacity
            style={[styles.editBtn, { backgroundColor: colors.accent.cyan }]}
            onPress={handleEdit}
            activeOpacity={0.7}
            accessibilityLabel="Edit content"
            accessibilityRole="button"
          >
            <Icon name="create-outline" size={22} color={colors.neutral.black} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.mediaWrap, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)' }]}>
            {thumb ? (
              <Image source={{ uri: thumb }} style={styles.mediaImage} resizeMode="cover" />
            ) : (
              <View style={[styles.mediaPlaceholder, { backgroundColor: isDark ? 'rgba(0,229,255,0.1)' : 'rgba(61,107,214,0.1)' }]}>
                <Icon name={content.type === 'image' ? 'image-outline' : 'videocam-outline'} size={64} color={colors.accent.cyan} />
              </View>
            )}
            <View style={styles.typeBadge}>
              <Text style={styles.typeBadgeText}>{typeLabel}</Text>
            </View>
          </View>

          <View style={styles.body}>
            <Text style={[styles.title, { color: isDark ? colors.neutral.white : colors.neutral[900] }]}>{content.title || 'Untitled'}</Text>
            {content.category ? (
              <Text style={[styles.category, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>{content.category}</Text>
            ) : null}

            <View style={[styles.statsRow, { borderBottomColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }]}>
              <View style={styles.statItem}>
                <Icon name="heart" size={20} color={colors.accent.cyan} />
                <Text style={[styles.statText, { color: isDark ? colors.neutral[300] : colors.neutral[700] }]}>{likeCount} {likeCount === 1 ? 'like' : 'likes'}</Text>
              </View>
              <View style={styles.statItem}>
                <Icon name="chatbubble-outline" size={20} color={colors.accent.cyan} />
                <Text style={[styles.statText, { color: isDark ? colors.neutral[300] : colors.neutral[700] }]}>{commentCount} {commentCount === 1 ? 'comment' : 'comments'}</Text>
              </View>
            </View>

            {content.description ? (
              <Text style={[styles.description, { color: isDark ? colors.neutral[300] : colors.neutral[700] }]}>{content.description}</Text>
            ) : null}
            {tags.length > 0 ? (
              <View style={styles.tagRow}>
                {tags.map((tag) => (
                  <View key={tag} style={[styles.tagChip, { backgroundColor: isDark ? 'rgba(0,229,255,0.15)' : 'rgba(61,107,214,0.1)' }]}>
                    <Text style={[styles.tagText, { color: colors.accent.cyan }]}>{tag}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            {comments.length > 0 ? (
              <View style={styles.commentsSection}>
                <Text style={[styles.commentsSectionTitle, { color: isDark ? colors.neutral.white : colors.neutral[900] }]}>Comments</Text>
                {comments.map((c, idx) => {
                  const commentId = (c as any)._id ?? (c as any).id ?? `c-${idx}`;
                  const userName = (c.user as any)?.name ?? 'User';
                  const text = c.text ?? '';
                  return (
                    <View key={commentId} style={[styles.commentRow, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)', borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }]}>
                      <Text style={[styles.commentAuthor, { color: colors.accent.cyan }]}>{userName}</Text>
                      <Text style={[styles.commentText, { color: isDark ? colors.neutral[300] : colors.neutral[700] }]}>{text}</Text>
                    </View>
                  );
                })}
              </View>
            ) : null}
          </View>
        </ScrollView>

        {/* Edit Content Modal */}
        <Modal visible={showEditModal} animationType="slide" transparent onRequestClose={closeEditModal}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <View style={styles.modalTitleRow}>
                  <View style={styles.modalAccent} />
                  <Text style={styles.modalTitle}>Edit content</Text>
                </View>
                <TouchableOpacity onPress={closeEditModal} disabled={submitting}>
                  <Icon name="close" size={24} color={colors.neutral.black} />
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Title *</Text>
                  <TextInput style={styles.formInput} placeholder="Title" placeholderTextColor={colors.neutral[500]} value={title} onChangeText={setTitle} />
                </View>
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Description</Text>
                  <TextInput style={[styles.formInput, styles.formInputMultiline]} placeholder="Description" placeholderTextColor={colors.neutral[500]} value={description} onChangeText={setDescription} multiline numberOfLines={3} />
                </View>
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Category</Text>
                  <View style={styles.categoryRow}>
                    {CONTENT_CATEGORIES.map((cat) => (
                      <TouchableOpacity key={cat} style={[styles.categoryChip, category === cat && styles.categoryChipActive]} onPress={() => setCategory(cat)}>
                        <Text style={[styles.categoryChipText, category === cat && styles.categoryChipTextActive]}>{cat}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Tags</Text>
                  <View style={styles.tagInputRow}>
                    <TextInput style={[styles.formInput, styles.tagInput]} placeholder="Add tag" placeholderTextColor={colors.neutral[500]} value={tagInput} onChangeText={setTagInput} onSubmitEditing={addTag} returnKeyType="done" />
                    <TouchableOpacity style={styles.tagAddBtn} onPress={addTag}>
                      <Icon name="add" size={20} color={colors.neutral.white} />
                    </TouchableOpacity>
                  </View>
                  {tagsForm.length > 0 && (
                    <View style={styles.tagList}>
                      {tagsForm.map((t) => (
                        <TouchableOpacity key={t} style={styles.modalTagChip} onPress={() => removeTag(t)}>
                          <Text style={styles.tagChipText}>{t}</Text>
                          <Icon name="close-circle" size={16} color={colors.neutral.black} />
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Products</Text>
                  <TouchableOpacity style={styles.chooseProductsBtn} onPress={openProductPicker}>
                    <Icon name="list" size={20} color={colors.neutral.white} />
                    <Text style={styles.chooseProductsBtnText}>Choose from my products</Text>
                  </TouchableOpacity>
                  {selectedProducts.length > 0 && (
                    <View style={styles.tagList}>
                      {selectedProducts.map((p) => (
                        <TouchableOpacity key={p.id} style={styles.modalTagChip} onPress={() => removeProductId(p.id)}>
                          <Text style={styles.tagChipText} numberOfLines={1}>{p.name || 'Product'}</Text>
                          <Icon name="close-circle" size={16} color={colors.neutral.black} />
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Type</Text>
                  <View style={styles.typeRow}>
                    <TouchableOpacity style={[styles.typeChip, contentType === 'video' && styles.typeChipActive]} onPress={() => setContentType('video')}>
                      <Text style={[styles.typeChipText, contentType === 'video' && styles.typeChipTextActive]}>Video</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.typeChip, contentType === 'image' && styles.typeChipActive]} onPress={() => setContentType('image')}>
                      <Text style={[styles.typeChipText, contentType === 'image' && styles.typeChipTextActive]}>Image</Text>
                    </TouchableOpacity>
                  </View>
                </View>
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Thumbnail (optional)</Text>
                  <TouchableOpacity style={styles.uploadArea} onPress={pickThumbnail}>
                    <Icon name="images-outline" size={28} color={colors.neutral.black} />
                    <Text style={styles.uploadAreaText}>{thumbnailUri ? 'Selected' : 'Pick thumbnail'}</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Content file (optional – keeps existing)</Text>
                  <TouchableOpacity style={styles.uploadArea} onPress={pickContent}>
                    <Icon name={contentType === 'video' ? 'videocam-outline' : 'image-outline'} size={28} color={colors.neutral.black} />
                    <Text style={styles.uploadAreaText}>{contentUri ? 'Selected' : 'Pick new file'}</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
              <View style={styles.modalFooter}>
                {submitting && uploadProgress !== '' && (
                  <View style={styles.uploadProgress}>
                    <ActivityIndicator size="small" color={colors.accent.cyan} style={{ marginRight: spacing[2] }} />
                    <Text style={styles.uploadProgressText}>{uploadProgress}</Text>
                  </View>
                )}
                <TouchableOpacity style={styles.saveBtn} onPress={handleSaveEdit} disabled={submitting || !title.trim()} activeOpacity={0.8}>
                  {submitting ? (
                    <>
                      <ActivityIndicator color={colors.neutral.white} size="small" style={{ marginRight: spacing[2] }} />
                      <Text style={styles.saveBtnText}>{uploadProgress || 'Updating...'}</Text>
                    </>
                  ) : (
                    <Text style={styles.saveBtnText}>Save changes</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Product picker modal */}
        <Modal visible={showProductPickerModal} animationType="slide" transparent onRequestClose={() => setShowProductPickerModal(false)}>
          <View style={styles.modalOverlay}>
            <View style={styles.pickerModal}>
              <View style={styles.pickerHeader}>
                <Text style={styles.pickerTitle}>Your products</Text>
                <TouchableOpacity onPress={() => setShowProductPickerModal(false)}>
                  <Icon name="close" size={24} color={colors.neutral.black} />
                </TouchableOpacity>
              </View>
              <Text style={styles.pickerSubtitle}>Tap a product to add it to this content.</Text>
              {loadingProducts ? (
                <View style={styles.pickerLoading}><ActivityIndicator color={colors.neutral.black} /><Text style={styles.pickerLoadingText}>Loading...</Text></View>
              ) : myProductsList.length === 0 ? (
                <View style={styles.pickerEmpty}><Text style={styles.pickerEmptyText}>No products</Text></View>
              ) : (
                <ScrollView style={styles.pickerList} contentContainerStyle={styles.pickerListContent}>
                  {myProductsList.map((product, idx) => {
                    const id = String(product._id ?? product.id ?? idx);
                    return (
                      <TouchableOpacity key={id} style={styles.pickerItem} onPress={() => selectProductFromPicker(product)}>
                        {product.images?.[0] ? <Image source={{ uri: product.images[0] }} style={styles.pickerItemImage} /> : <View style={[styles.pickerItemImage, styles.pickerItemImagePlaceholder]}><Icon name="image-outline" size={24} color={colors.neutral[500]} /></View>}
                        <View style={styles.pickerItemBody}>
                          <Text style={styles.pickerItemName} numberOfLines={2}>{product.name || 'Product'}</Text>
                          <Text style={styles.pickerItemPrice}>{typeof product.price === 'number' ? `$${product.price.toFixed(2)}` : '—'}</Text>
                        </View>
                        <Icon name="add-circle" size={24} color={colors.accent.cyan} />
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              )}
            </View>
          </View>
        </Modal>
      </SafeAreaView>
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
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[4],
    borderBottomWidth: 1,
  },
  headerBtn: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    marginHorizontal: spacing[3],
    minWidth: 0,
  },
  headerAccent: { width: 4, height: 24, borderRadius: 2 },
  headerTitle: { ...typography.styles.h5, fontWeight: '700', flex: 1, minWidth: 0 },
  editBtn: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: spacing[8] },
  mediaWrap: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    marginBottom: spacing[4],
  },
  mediaImage: { width: '100%', height: '100%' },
  mediaPlaceholder: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  typeBadge: {
    position: 'absolute',
    top: spacing[3],
    right: spacing[3],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  typeBadgeText: { ...typography.styles.caption, fontWeight: '700', color: colors.neutral.white },
  body: { paddingHorizontal: spacing[5] },
  title: { ...typography.styles.h4, fontWeight: '700', marginBottom: spacing[2] },
  category: { ...typography.styles.bodySmall, marginBottom: spacing[3] },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[6],
    marginBottom: spacing[4],
    paddingBottom: spacing[4],
    borderBottomWidth: 1,
  },
  statItem: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  statText: { ...typography.styles.body, fontWeight: '600' },
  description: { ...typography.styles.body, lineHeight: 22, marginBottom: spacing[4] },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  tagChip: { paddingHorizontal: spacing[3], paddingVertical: spacing[2], borderRadius: borderRadius.full },
  tagText: { ...typography.styles.bodySmall, fontWeight: '600' },
  commentsSection: { marginTop: spacing[2] },
  commentsSectionTitle: { ...typography.styles.h5, fontWeight: '700', marginBottom: spacing[3] },
  commentRow: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    marginBottom: spacing[2],
  },
  commentAuthor: { ...typography.styles.bodySmall, fontWeight: '700', marginBottom: spacing[1] },
  commentText: { ...typography.styles.bodySmall, lineHeight: 20 },
  // Edit modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: colors.neutral.white, borderTopLeftRadius: borderRadius['2xl'], borderTopRightRadius: borderRadius['2xl'], maxHeight: '92%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing[5], paddingVertical: spacing[4], borderBottomWidth: 1, borderBottomColor: 'rgba(0,0,0,0.08)' },
  modalTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  modalAccent: { width: 4, height: 24, borderRadius: 2, backgroundColor: colors.accent.cyan },
  modalTitle: { ...typography.styles.h5, fontWeight: '700', color: colors.neutral.black },
  modalBody: { paddingHorizontal: spacing[5], paddingTop: spacing[4] },
  modalFooter: { paddingHorizontal: spacing[5], paddingVertical: spacing[4], borderTopWidth: 1, borderTopColor: 'rgba(0,0,0,0.08)' },
  uploadProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[4],
    borderRadius: borderRadius.lg,
    marginBottom: spacing[3],
    backgroundColor: 'rgba(0,229,255,0.1)',
  },
  uploadProgressText: { ...typography.styles.bodySmall, fontWeight: '600', color: colors.neutral.black },
  formGroup: { marginBottom: spacing[4] },
  formLabel: { fontWeight: '700', marginBottom: spacing[2], textTransform: 'uppercase', letterSpacing: 0.5, fontSize: 12, color: colors.neutral.black },
  formInput: { borderRadius: borderRadius.lg, paddingHorizontal: spacing[4], paddingVertical: spacing[3], ...typography.styles.body, borderWidth: 1.5, backgroundColor: colors.neutral[100], color: colors.neutral.black, borderColor: colors.neutral[200] },
  formInputMultiline: { minHeight: 80, textAlignVertical: 'top' },
  categoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2] },
  categoryChip: { paddingHorizontal: spacing[4], paddingVertical: spacing[2], borderRadius: borderRadius.full, backgroundColor: colors.neutral[200] },
  categoryChipActive: { backgroundColor: colors.neutral.black },
  categoryChipText: { ...typography.styles.bodySmall, fontWeight: '600', color: colors.neutral.black },
  categoryChipTextActive: { color: colors.neutral.white },
  tagInputRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  tagInput: { flex: 1 },
  tagAddBtn: { width: 44, height: 44, borderRadius: borderRadius.lg, backgroundColor: colors.neutral.black, alignItems: 'center', justifyContent: 'center' },
  tagList: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2], marginTop: spacing[2] },
  modalTagChip: { flexDirection: 'row', alignItems: 'center', gap: spacing[1], paddingHorizontal: spacing[3], paddingVertical: spacing[2], borderRadius: borderRadius.full, backgroundColor: colors.neutral[200] },
  tagChipText: { ...typography.styles.bodySmall, fontWeight: '600', color: colors.neutral.black },
  chooseProductsBtn: { flexDirection: 'row', alignItems: 'center', gap: spacing[2], alignSelf: 'flex-start', paddingHorizontal: spacing[4], paddingVertical: spacing[3], borderRadius: borderRadius.lg, backgroundColor: colors.neutral.black },
  chooseProductsBtnText: { ...typography.styles.body, fontWeight: '600', color: colors.neutral.white },
  typeRow: { flexDirection: 'row', gap: spacing[2] },
  typeChip: { paddingHorizontal: spacing[4], paddingVertical: spacing[2], borderRadius: borderRadius.full, backgroundColor: colors.neutral[200] },
  typeChipActive: { backgroundColor: colors.neutral.black },
  typeChipText: { ...typography.styles.bodySmall, fontWeight: '600', color: colors.neutral.black },
  typeChipTextActive: { color: colors.neutral.white },
  uploadArea: { borderWidth: 2, borderStyle: 'dashed', borderRadius: borderRadius.xl, paddingVertical: spacing[5], alignItems: 'center', justifyContent: 'center', gap: spacing[2], borderColor: colors.neutral[300], backgroundColor: colors.neutral[100] },
  uploadAreaText: { ...typography.styles.bodySmall, fontWeight: '600', color: colors.neutral.black },
  saveBtn: { borderRadius: borderRadius.xl, backgroundColor: colors.neutral.black, paddingVertical: spacing[4], alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  saveBtnText: { ...typography.styles.body, color: colors.neutral.white, fontWeight: '700' },
  // Product picker modal
  pickerModal: { backgroundColor: colors.neutral.white, borderTopLeftRadius: borderRadius['2xl'], borderTopRightRadius: borderRadius['2xl'], maxHeight: '80%', paddingBottom: spacing[6] },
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
});
