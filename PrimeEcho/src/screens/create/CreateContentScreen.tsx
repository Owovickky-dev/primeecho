/**
 * Create Content Screen - List of my contents.
 * Tap card -> ContentDetailScreen. Tap "+" or "Add Content" -> AddContentScreen.
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useColorScheme,
  ActivityIndicator,
  Image,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'react-native-linear-gradient';
// @ts-ignore
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { contentService } from '../../services';
import * as Haptics from 'react-native-haptic-feedback';
import { useNavigation, useFocusEffect } from '@react-navigation/native';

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
  comments?: Array<{ _id?: string; user?: { name?: string }; text?: string }>;
}

export const CreateContentScreen: React.FC = () => {
  const navigation = useNavigation();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const [items, setItems] = useState<MyContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadContents = useCallback(async () => {
    try {
      const list = await contentService.getMyContents();
      setItems(Array.isArray(list) ? list : []);
    } catch (e) {
      setItems([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadContents();
    }, [loadContents])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadContents();
  };

  const openAddContent = () => {
    Haptics.trigger('impactMedium');
    (navigation as any).navigate('AddContent');
  };

  const openContentDetail = (item: MyContentItem) => {
    Haptics.trigger('impactLight');
    (navigation as any).navigate('ContentDetail', { content: item });
  };

  const handleBack = () => {
    if (navigation.canGoBack?.()) {
      navigation.goBack();
    } else {
      (navigation as any).navigate('MainTabs');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: isDark ? colors.dark.background : colors.light.background }]}>
      <LinearGradient
        colors={isDark ? ['#0A0A0A', '#1A1A2E', '#16213E'] : ['#E6F0FF', '#FFFFFF', '#F5F0FF']}
        style={StyleSheet.absoluteFill}
      />
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Header - same pattern as CreateScreen products */}
        <View style={[styles.header, { backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.7)', borderBottomColor: isDark ? 'rgba(0,229,255,0.2)' : 'rgba(61,107,214,0.1)' }]}>
          <TouchableOpacity style={[styles.headerBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(61,107,214,0.1)' }]} onPress={handleBack} activeOpacity={0.7}>
            <Icon name="chevron-back" size={22} color={isDark ? colors.neutral[300] : colors.neutral[800]} />
          </TouchableOpacity>
          <View style={styles.headerTitleWrap}>
            <Text style={[styles.headerTitle, { color: isDark ? colors.neutral.white : colors.neutral[900] }]}>My Content</Text>
            <View style={[styles.headerAccent, { backgroundColor: colors.accent.cyan }]} />
          </View>
          <TouchableOpacity style={[styles.addBtn, { backgroundColor: colors.accent.cyan }]} onPress={openAddContent} activeOpacity={0.8}>
            <Icon name="add" size={22} color={colors.neutral.black} />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={colors.accent.cyan} />
            <Text style={[styles.loadingText, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>Loading...</Text>
          </View>
        ) : (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent.cyan} />}
          >
            {items.length === 0 ? (
              <View style={styles.empty}>
                <View style={[styles.emptyIconWrap, { backgroundColor: isDark ? 'rgba(0,229,255,0.15)' : 'rgba(61,107,214,0.1)' }]}>
                  <Icon name="videocam-outline" size={48} color={colors.accent.cyan} />
                </View>
                <Text style={[styles.emptyTitle, { color: isDark ? colors.neutral.white : colors.neutral[900] }]}>No content yet</Text>
                <Text style={[styles.emptySub, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>Add your first video or image</Text>
                <TouchableOpacity style={styles.emptyBtn} onPress={openAddContent} activeOpacity={0.8}>
                  <Text style={styles.emptyBtnText}>Add Content</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.contentGrid}>
                {items.map((item) => {
                  const id = item._id || item.id || '';
                  const thumb = item.thumbnail || item.videoUrl || item.contentUrl;
                  const typeLabel = item.type === 'image' ? 'Image' : 'Video';
                  return (
                    <TouchableOpacity
                      key={id}
                      style={styles.contentCardWrap}
                      activeOpacity={0.85}
                      onPress={() => openContentDetail(item)}
                    >
                      <View style={[styles.contentCard, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.9)', borderColor: isDark ? 'rgba(0,229,255,0.2)' : 'rgba(61,107,214,0.15)' }]}>
                        {thumb ? (
                          <Image source={{ uri: thumb }} style={styles.contentCardImage} resizeMode="cover" />
                        ) : (
                          <View style={[styles.contentCardImage, styles.contentCardImagePlaceholder]}>
                            <Icon name={item.type === 'image' ? 'image-outline' : 'videocam-outline'} size={32} color={colors.neutral[500]} />
                          </View>
                        )}
                        <View style={styles.contentCardBody}>
                          <Text style={[styles.contentCardName, { color: isDark ? colors.neutral.white : colors.neutral[900] }]} numberOfLines={2}>{item.title || 'Untitled'}</Text>
                          {item.category ? <Text style={[styles.contentCardCategory, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>{item.category}</Text> : null}
                          <Text style={[styles.contentCardType, { color: colors.accent.cyan }]}>{typeLabel}</Text>
                        </View>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </ScrollView>
        )}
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
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
    borderBottomWidth: 1,
  },
  headerBtn: { width: 44, height: 44, borderRadius: borderRadius.lg, alignItems: 'center', justifyContent: 'center' },
  headerBtnPlaceholder: { width: 44 },
  headerTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: spacing[2] },
  headerAccent: { width: 4, height: 24, borderRadius: 2 },
  headerTitle: { ...typography.styles.h5, fontWeight: '700' },
  addBtn: {
    minWidth: 44,
    height: 44,
    paddingHorizontal: spacing[3],
    borderRadius: borderRadius.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: spacing[3] },
  loadingText: { ...typography.styles.body },
  scroll: { flex: 1 },
  scrollContent: { padding: spacing[5], paddingBottom: spacing[8] },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: spacing[12] },
  emptyIconWrap: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', marginBottom: spacing[4] },
  emptyTitle: { ...typography.styles.h5, marginBottom: spacing[2] },
  emptySub: { ...typography.styles.bodySmall, marginBottom: spacing[6] },
  emptyBtn: {
    paddingHorizontal: spacing[6],
    paddingVertical: spacing[4],
    borderRadius: borderRadius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent.cyan,
  },
  emptyBtnText: { ...typography.styles.body, color: colors.neutral.black, fontWeight: '700' },
  contentGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  contentCardWrap: { width: '48%', marginBottom: spacing[4] },
  contentCard: { borderRadius: borderRadius.xl, overflow: 'hidden', borderWidth: 1.5, flexDirection: 'column' },
  contentCardImage: { width: '100%', height: 100 },
  contentCardImagePlaceholder: { backgroundColor: colors.neutral[200], alignItems: 'center', justifyContent: 'center' },
  contentCardBody: { padding: spacing[3] },
  contentCardName: { ...typography.styles.body, fontWeight: '600', marginBottom: spacing[1] },
  contentCardCategory: { ...typography.styles.caption, marginBottom: spacing[1] },
  contentCardType: { ...typography.styles.body, fontWeight: '800' },
});
