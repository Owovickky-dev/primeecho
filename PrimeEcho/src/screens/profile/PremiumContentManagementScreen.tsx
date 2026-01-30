/**
 * Premium Content Management Screen
 * Premium creators can create and manage paid/unlockable content
 */

import React, { useState, useRef, useEffect } from 'react';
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
  Modal,
  Animated,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import Video from 'react-native-video';
import { launchImageLibrary, type Asset } from 'react-native-image-picker';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { useUserStore } from '../../services';
import * as Haptics from 'react-native-haptic-feedback';

type PremiumContentManagementScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  'PremiumContentManagement'
>;

interface CourseSession {
  id: string;
  title: string;
  description?: string;
  duration: number; // in minutes
  videoUrl?: string;
  order: number;
  isPreview?: boolean; // If true, users can watch without unlocking
}

interface PremiumContent {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  snippetUrl?: string; // Preview video snippet
  price: number;
  isUnlocked: boolean;
  unlockCount: number;
  revenue: number;
  category: string;
  createdAt: string;
  status: 'published' | 'draft' | 'archived';
  sessions: CourseSession[]; // Course structure like Udemy
  totalDuration: number; // Total course duration in minutes
}

const mockPremiumContent: PremiumContent[] = [
  {
    id: '1',
    title: 'Advanced Photography Masterclass',
    description: 'Learn professional photography techniques from industry experts',
    thumbnail: 'https://images.pexels.com/photos/373543/pexels-photo-373543.jpeg?auto=compress&cs=tinysrgb&w=800',
    snippetUrl: 'https://sample-videos.com/video123/mp4/720/big_buck_bunny_720p_1mb.mp4',
    price: 29.99,
    isUnlocked: true,
    unlockCount: 124,
    revenue: 3716.76,
    category: 'Education',
    createdAt: '2024-01-10',
    status: 'published',
    totalDuration: 420,
    sessions: [
      { id: 's1', title: 'Introduction to Photography', description: 'Course overview and basics', duration: 15, order: 1, isPreview: true },
      { id: 's2', title: 'Understanding Camera Settings', description: 'Master your camera controls', duration: 45, order: 2 },
      { id: 's3', title: 'Composition Techniques', description: 'Rule of thirds, leading lines, and more', duration: 60, order: 3 },
      { id: 's4', title: 'Lighting Fundamentals', description: 'Natural and artificial lighting', duration: 50, order: 4 },
      { id: 's5', title: 'Post-Processing', description: 'Editing with Lightroom and Photoshop', duration: 90, order: 5 },
      { id: 's6', title: 'Advanced Techniques', description: 'Long exposure, HDR, and more', duration: 75, order: 6 },
      { id: 's7', title: 'Portfolio Building', description: 'Create a stunning portfolio', duration: 85, order: 7 },
    ],
  },
  {
    id: '2',
    title: 'Exclusive Cooking Recipes Collection',
    description: 'Premium recipes from Michelin-starred chefs',
    thumbnail: 'https://images.pexels.com/photos/1640777/pexels-photo-1640777.jpeg?auto=compress&cs=tinysrgb&w=800',
    snippetUrl: 'https://sample-videos.com/video123/mp4/720/big_buck_bunny_720p_1mb.mp4',
    price: 19.99,
    isUnlocked: true,
    unlockCount: 89,
    revenue: 1779.11,
    category: 'Food',
    createdAt: '2024-01-15',
    status: 'published',
    totalDuration: 180,
    sessions: [
      { id: 's1', title: 'Course Introduction', description: 'Welcome and overview', duration: 10, order: 1, isPreview: true },
      { id: 's2', title: 'Knife Skills Essentials', description: 'Master the basics of cutting', duration: 30, order: 2 },
      { id: 's3', title: 'French Cuisine Basics', description: 'Classic French techniques', duration: 45, order: 3 },
      { id: 's4', title: 'Italian Recipes', description: 'Authentic Italian dishes', duration: 40, order: 4 },
      { id: 's5', title: 'Asian Fusion', description: 'Modern Asian cooking', duration: 35, order: 5 },
      { id: 's6', title: 'Desserts & Pastries', description: 'Sweet treats and baking', duration: 20, order: 6 },
    ],
  },
  {
    id: '3',
    title: 'Fitness Transformation Program',
    description: '12-week intensive training program with meal plans',
    thumbnail: 'https://images.pexels.com/photos/416475/pexels-photo-416475.jpeg?auto=compress&cs=tinysrgb&w=800',
    price: 49.99,
    isUnlocked: false,
    unlockCount: 0,
    revenue: 0,
    category: 'Fitness',
    createdAt: '2024-01-20',
    status: 'draft',
    totalDuration: 0,
    sessions: [],
  },
];

export const PremiumContentManagementScreen: React.FC = () => {
  const navigation = useNavigation<PremiumContentManagementScreenNavigationProp>();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { user } = useUserStore();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  const [premiumContent, setPremiumContent] = useState<PremiumContent[]>(mockPremiumContent);
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'published' | 'draft' | 'archived'>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    category: '',
    thumbnail: '',
    snippetUrl: '',
  });
  const [editingContentId, setEditingContentId] = useState<string | null>(null);
  const [courseSessions, setCourseSessions] = useState<CourseSession[]>([]);
  const [showSessionModal, setShowSessionModal] = useState(false);
  const [editingSession, setEditingSession] = useState<CourseSession | null>(null);
  const [sessionFormData, setSessionFormData] = useState({
    title: '',
    description: '',
    duration: '',
    videoUrl: '',
    videoUri: '', // Local video file URI for upload
    isPreview: false,
  });
  const [uploadingVideo, setUploadingVideo] = useState(false);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const isPremium = user?.accountType === 'premium';

  if (!isPremium) {
    return (
      <View style={[styles.container, { backgroundColor: isDark ? colors.neutral.black : colors.neutral.white }]}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.nonPremiumContainer}>
            <Icon name="lock-closed" size={64} color={colors.warning[500]} />
            <Text style={[styles.nonPremiumTitle, { color: isDark ? colors.neutral.white : colors.neutral.black }]}>
              Premium Feature
            </Text>
            <Text style={[styles.nonPremiumText, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
              Upgrade to Premium to create and manage paid content.
            </Text>
            <TouchableOpacity
              style={styles.upgradeButton}
              onPress={() => {
                Haptics.trigger('impactMedium');
                Alert.alert(
                  'Upgrade to Premium',
                  'Get access to premium content creation and management features.',
                  [{ text: 'OK' }]
                );
              }}
            >
              <Text style={styles.upgradeButtonText}>Upgrade Now</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  const filteredContent = premiumContent.filter((content) => {
    const matchesFilter = selectedFilter === 'all' || content.status === selectedFilter;
    const matchesSearch =
      searchQuery.trim() === '' ||
      content.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      content.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const handleCreateContent = () => {
    if (!formData.title.trim() || !formData.price.trim()) {
      Alert.alert('Validation Error', 'Please fill in title and price');
      return;
    }

    const price = parseFloat(formData.price);
    if (isNaN(price) || price <= 0) {
      Alert.alert('Validation Error', 'Please enter a valid price');
      return;
    }

    const newContent: PremiumContent = {
      id: Date.now().toString(),
      title: formData.title,
      description: formData.description,
      thumbnail: formData.thumbnail || 'https://via.placeholder.com/800',
      price,
      isUnlocked: false,
      unlockCount: 0,
      revenue: 0,
      category: formData.category || 'Uncategorized',
      createdAt: new Date().toISOString().split('T')[0],
      status: 'draft',
      sessions: [],
      totalDuration: 0,
    };

    setPremiumContent([newContent, ...premiumContent]);
    if (editingContentId) {
      // Update existing content
      setPremiumContent(
        premiumContent.map((c) =>
          c.id === editingContentId
            ? {
                ...c,
                title: formData.title,
                description: formData.description,
                price,
                category: formData.category || 'Uncategorized',
                thumbnail: formData.thumbnail || c.thumbnail,
                snippetUrl: formData.snippetUrl,
                sessions: courseSessions,
                totalDuration: courseSessions.reduce((sum, s) => sum + s.duration, 0),
              }
            : c
        )
      );
      Alert.alert('Success', 'Content updated successfully!');
      setEditingContentId(null);
    } else {
      // Create new content
      const newContent: PremiumContent = {
        id: Date.now().toString(),
        title: formData.title,
        description: formData.description,
        thumbnail: formData.thumbnail || 'https://via.placeholder.com/800',
        snippetUrl: formData.snippetUrl,
        price,
        isUnlocked: false,
        unlockCount: 0,
        revenue: 0,
        category: formData.category || 'Uncategorized',
        createdAt: new Date().toISOString().split('T')[0],
        status: 'draft',
        sessions: courseSessions,
        totalDuration: courseSessions.reduce((sum, s) => sum + s.duration, 0),
      };
      setPremiumContent([newContent, ...premiumContent]);
      Alert.alert('Success', 'Premium content created successfully!');
    }

    setFormData({
      title: '',
      description: '',
      price: '',
      category: '',
      thumbnail: '',
      snippetUrl: '',
    });
    setCourseSessions([]);
    setShowCreateModal(false);
    Haptics.trigger('notificationSuccess');
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete Content', 'Are you sure you want to delete this premium content?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          setPremiumContent(premiumContent.filter((c) => c.id !== id));
          Haptics.trigger('notificationSuccess');
          Alert.alert('Success', 'Content deleted successfully');
        },
      },
    ]);
  };

  const handlePublish = (id: string) => {
    setPremiumContent(
      premiumContent.map((c) => (c.id === id ? { ...c, status: 'published' as const } : c))
    );
    Haptics.trigger('notificationSuccess');
    Alert.alert('Success', 'Content published successfully!');
  };

  const handleSelectSessionVideo = () => {
    Haptics.trigger('impactLight');
    launchImageLibrary(
      {
        mediaType: 'video',
        quality: 1,
        videoQuality: 'high',
      },
      (response) => {
        if (response.didCancel) {
          return;
        }
        if (response.errorMessage) {
          Alert.alert('Error', `Failed to select video: ${response.errorMessage}`);
          return;
        }
        if (response.assets && response.assets[0]) {
          const asset = response.assets[0];
          setSessionFormData({
            ...sessionFormData,
            videoUri: asset.uri || '',
            videoUrl: asset.uri || '', // Also set videoUrl for now (will be replaced with uploaded URL after upload)
          });
          Haptics.trigger('notificationSuccess');
        }
      }
    );
  };

  const handleRemoveSessionVideo = () => {
    Alert.alert('Remove Video', 'Are you sure you want to remove this video?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          setSessionFormData({
            ...sessionFormData,
            videoUri: '',
            videoUrl: '',
          });
          Haptics.trigger('impactLight');
        },
      },
    ]);
  };

  const stats = {
    total: premiumContent.length,
    published: premiumContent.filter((c) => c.status === 'published').length,
    totalRevenue: premiumContent.reduce((sum, c) => sum + c.revenue, 0),
    totalUnlocks: premiumContent.reduce((sum, c) => sum + c.unlockCount, 0),
  };

  return (
    <View style={[styles.container, { backgroundColor: isDark ? colors.neutral.black : colors.neutral.white }]}>
      <SafeAreaView style={styles.safeArea}>
        <Animated.View
          style={[
            styles.header,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={styles.headerContent}>
            <View>
              <Text style={[styles.headerTitle, { color: isDark ? colors.neutral.white : colors.neutral.black }]}>
                Premium Content
              </Text>
              <Text style={[styles.headerSubtitle, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                Create & manage paid content
              </Text>
            </View>
            <TouchableOpacity
              style={styles.createButton}
              onPress={() => {
                Haptics.trigger('impactMedium');
                setShowCreateModal(true);
              }}
            >
              <Icon name="add" size={24} color={colors.neutral.white} />
            </TouchableOpacity>
          </View>

          {/* Stats Cards */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.statsContainer}
          >
            <View style={[styles.statCard, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : colors.primary[50] }]}>
              <Icon name="document-text" size={24} color={colors.primary[500]} />
              <Text style={[styles.statValue, { color: isDark ? colors.neutral.white : colors.neutral.black }]}>
                {stats.total}
              </Text>
              <Text style={[styles.statLabel, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                Total
              </Text>
            </View>
            <View style={[styles.statCard, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : colors.success[50] }]}>
              <Icon name="checkmark-circle" size={24} color={colors.success[500]} />
              <Text style={[styles.statValue, { color: isDark ? colors.neutral.white : colors.neutral.black }]}>
                {stats.published}
              </Text>
              <Text style={[styles.statLabel, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                Published
              </Text>
            </View>
            <View style={[styles.statCard, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : colors.warning[50] }]}>
              <Icon name="cash" size={24} color={colors.warning[500]} />
              <Text style={[styles.statValue, { color: isDark ? colors.neutral.white : colors.neutral.black }]}>
                ${stats.totalRevenue.toFixed(2)}
              </Text>
              <Text style={[styles.statLabel, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                Revenue
              </Text>
            </View>
            <View style={[styles.statCard, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : colors.info[50] }]}>
              <Icon name="unlock" size={24} color={colors.info[500]} />
              <Text style={[styles.statValue, { color: isDark ? colors.neutral.white : colors.neutral.black }]}>
                {stats.totalUnlocks}
              </Text>
              <Text style={[styles.statLabel, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                Unlocks
              </Text>
            </View>
          </ScrollView>

          {/* Search */}
          <View
            style={[
              styles.searchContainer,
              { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : colors.neutral[100] },
            ]}
          >
            <Icon
              name="search-outline"
              size={18}
              color={isDark ? colors.neutral[400] : colors.neutral[500]}
              style={styles.searchIcon}
            />
            <TextInput
              placeholder="Search content..."
              placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[500]}
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={[styles.searchInput, { color: isDark ? colors.neutral.white : colors.neutral.black }]}
            />
          </View>

          {/* Filters */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filtersContainer}
          >
            {(['all', 'published', 'draft', 'archived'] as const).map((filter) => (
              <TouchableOpacity
                key={filter}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor:
                      selectedFilter === filter
                        ? isDark
                          ? colors.primary[500]
                          : colors.primary[500]
                        : isDark
                        ? 'rgba(255,255,255,0.05)'
                        : colors.neutral[100],
                  },
                ]}
                onPress={() => {
                  Haptics.trigger('impactLight');
                  setSelectedFilter(filter);
                }}
              >
                <Text
                  style={[
                    styles.filterText,
                    {
                      color:
                        selectedFilter === filter
                          ? colors.neutral.white
                          : isDark
                          ? colors.neutral[400]
                          : colors.neutral[600],
                      fontWeight: selectedFilter === filter ? '700' : '500',
                    },
                  ]}
                >
                  {filter.charAt(0).toUpperCase() + filter.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </Animated.View>

        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.contentContainer}
        >
          {filteredContent.length === 0 ? (
            <View style={styles.emptyState}>
              <Icon name="document-outline" size={64} color={colors.neutral[400]} />
              <Text style={[styles.emptyStateText, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                No content found
              </Text>
            </View>
          ) : (
            filteredContent.map((content) => (
              <View
                key={content.id}
                style={[
                  styles.contentCard,
                  {
                    backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : colors.neutral.white,
                    borderColor: isDark ? 'rgba(255,255,255,0.08)' : colors.neutral[200],
                  },
                ]}
              >
                <Image source={{ uri: content.thumbnail }} style={styles.thumbnail} />
                <View style={styles.contentInfo}>
                  <View style={styles.contentHeader}>
                    <View style={styles.contentTitleRow}>
                      <Text
                        style={[styles.contentTitle, { color: isDark ? colors.neutral.white : colors.neutral.black }]}
                        numberOfLines={1}
                      >
                        {content.title}
                      </Text>
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor:
                              content.status === 'published'
                                ? colors.success[500]
                                : content.status === 'draft'
                                ? colors.warning[500]
                                : colors.neutral[500],
                          },
                        ]}
                      >
                        <Text style={styles.statusText}>{content.status}</Text>
                      </View>
                    </View>
                    <Text
                      style={[styles.contentDescription, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}
                      numberOfLines={2}
                    >
                      {content.description}
                    </Text>
                  </View>

                  <View style={styles.contentStats}>
                    <View style={styles.statRow}>
                      <Icon name="cash" size={16} color={colors.success[500]} />
                      <Text style={[styles.statText, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                        ${content.price.toFixed(2)}
                      </Text>
                    </View>
                    <View style={styles.statRow}>
                      <Icon name="list" size={16} color={colors.primary[500]} />
                      <Text style={[styles.statText, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                        {content.sessions?.length || 0} sessions
                      </Text>
                    </View>
                    <View style={styles.statRow}>
                      <Icon name="time-outline" size={16} color={colors.accent.teal} />
                      <Text style={[styles.statText, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                        {Math.floor((content.totalDuration || 0) / 60)}h {(content.totalDuration || 0) % 60}m
                      </Text>
                    </View>
                    <View style={styles.statRow}>
                      <Icon name="unlock" size={16} color={colors.info[500]} />
                      <Text style={[styles.statText, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                        {content.unlockCount} unlocks
                      </Text>
                    </View>
                    <View style={styles.statRow}>
                      <Icon name="trending-up" size={16} color={colors.warning[500]} />
                      <Text style={[styles.statText, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                        ${content.revenue.toFixed(2)} revenue
                      </Text>
                    </View>
                  </View>

                  {/* Sessions Preview */}
                  {content.sessions && content.sessions.length > 0 && (
                    <View style={[styles.sessionsPreview, { backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : colors.neutral[50] }]}>
                      <Text style={[styles.sessionsPreviewTitle, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                        Course Structure:
                      </Text>
                      {content.sessions
                        .sort((a, b) => a.order - b.order)
                        .slice(0, 3)
                        .map((session, idx) => (
                          <Text
                            key={session.id}
                            style={[styles.sessionsPreviewItem, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}
                            numberOfLines={1}
                          >
                            {idx + 1}. {session.title} {session.isPreview && '(Preview)'}
                          </Text>
                        ))}
                      {content.sessions.length > 3 && (
                        <Text style={[styles.sessionsPreviewItem, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                          +{content.sessions.length - 3} more sessions
                        </Text>
                      )}
                    </View>
                  )}

                  <View style={styles.contentActions}>
                    <TouchableOpacity
                      style={[styles.actionButton, { borderColor: colors.primary[500] }]}
                      onPress={() => {
                        Haptics.trigger('impactMedium');
                        setEditingContentId(content.id);
                        setCourseSessions(content.sessions);
                        setShowCreateModal(true);
                        setFormData({
                          title: content.title,
                          description: content.description,
                          price: content.price.toString(),
                          category: content.category,
                          thumbnail: content.thumbnail,
                          snippetUrl: content.snippetUrl || '',
                        });
                      }}
                    >
                      <Icon name="create-outline" size={18} color={colors.primary[500]} />
                    </TouchableOpacity>
                    {content.status === 'draft' && (
                      <TouchableOpacity
                        style={styles.publishButton}
                        onPress={() => handlePublish(content.id)}
                      >
                        <Icon name="checkmark-circle" size={18} color={colors.neutral.white} />
                        <Text style={styles.publishButtonText}>Publish</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={[styles.actionButton, { borderColor: colors.error[500] }]}
                      onPress={() => handleDelete(content.id)}
                    >
                      <Icon name="trash-outline" size={18} color={colors.error[500]} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ))
          )}
        </ScrollView>

        {/* Create Modal */}
        <Modal
          visible={showCreateModal}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setShowCreateModal(false)}
        >
          <KeyboardAvoidingView
            style={styles.modalOverlay}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
          >
            <View
              style={[
                styles.modalContent,
                { backgroundColor: isDark ? colors.dark.surface : colors.neutral.white },
              ]}
            >
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: isDark ? colors.neutral.white : colors.neutral.black }]}>
                  {editingContentId ? 'Edit Premium Content' : 'Create Premium Content'}
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    setShowCreateModal(false);
                    setEditingContentId(null);
                    setCourseSessions([]);
                    setFormData({
                      title: '',
                      description: '',
                      price: '',
                      category: '',
                      thumbnail: '',
                      snippetUrl: '',
                    });
                  }}
                >
                  <Icon name="close" size={24} color={isDark ? colors.neutral.white : colors.neutral.black} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalBody} keyboardShouldPersistTaps="handled">
                <View style={styles.inputSection}>
                  <Text style={[styles.inputLabel, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                    Title *
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : colors.neutral[100], color: isDark ? colors.neutral.white : colors.neutral.black },
                    ]}
                    value={formData.title}
                    onChangeText={(text) => setFormData({ ...formData, title: text })}
                    placeholder="Enter content title"
                    placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[500]}
                  />
                </View>

                <View style={styles.inputSection}>
                  <Text style={[styles.inputLabel, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                    Description
                  </Text>
                  <TextInput
                    style={[
                      styles.textArea,
                      { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : colors.neutral[100], color: isDark ? colors.neutral.white : colors.neutral.black },
                    ]}
                    value={formData.description}
                    onChangeText={(text) => setFormData({ ...formData, description: text })}
                    placeholder="Enter description"
                    placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[500]}
                    multiline
                    numberOfLines={4}
                  />
                </View>

                <View style={styles.inputRow}>
                  <View style={[styles.inputSection, { flex: 1, marginRight: spacing[2] }]}>
                    <Text style={[styles.inputLabel, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                      Price ($) *
                    </Text>
                    <TextInput
                      style={[
                        styles.input,
                        { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : colors.neutral[100], color: isDark ? colors.neutral.white : colors.neutral.black },
                      ]}
                      value={formData.price}
                      onChangeText={(text) => setFormData({ ...formData, price: text })}
                      placeholder="0.00"
                      placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[500]}
                      keyboardType="decimal-pad"
                    />
                  </View>

                  <View style={[styles.inputSection, { flex: 1 }]}>
                    <Text style={[styles.inputLabel, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                      Category
                    </Text>
                    <TextInput
                      style={[
                        styles.input,
                        { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : colors.neutral[100], color: isDark ? colors.neutral.white : colors.neutral.black },
                      ]}
                      value={formData.category}
                      onChangeText={(text) => setFormData({ ...formData, category: text })}
                      placeholder="Category"
                      placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[500]}
                    />
                  </View>
                </View>

                <View style={styles.inputSection}>
                  <Text style={[styles.inputLabel, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                    Thumbnail URL
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : colors.neutral[100], color: isDark ? colors.neutral.white : colors.neutral.black },
                    ]}
                    value={formData.thumbnail}
                    onChangeText={(text) => setFormData({ ...formData, thumbnail: text })}
                    placeholder="https://..."
                    placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[500]}
                  />
                </View>

                <View style={styles.inputSection}>
                  <Text style={[styles.inputLabel, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                    Preview Video URL (Snippet)
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : colors.neutral[100], color: isDark ? colors.neutral.white : colors.neutral.black },
                    ]}
                    value={formData.snippetUrl}
                    onChangeText={(text) => setFormData({ ...formData, snippetUrl: text })}
                    placeholder="https://..."
                    placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[500]}
                  />
                </View>

                {/* Course Sessions Section */}
                <View style={styles.inputSection}>
                  <View style={styles.sessionsHeader}>
                    <Text style={[styles.inputLabel, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                      Course Sessions ({courseSessions.length})
                    </Text>
                    <TouchableOpacity
                      style={styles.addSessionButton}
                      onPress={() => {
                        setEditingSession(null);
              setSessionFormData({
                title: '',
                description: '',
                duration: '',
                videoUrl: '',
                videoUri: '',
                isPreview: false,
              });
              setShowSessionModal(true);
                      }}
                    >
                      <Icon name="add-circle" size={24} color={colors.primary[500]} />
                    </TouchableOpacity>
                  </View>

                  {courseSessions.length === 0 ? (
                    <Text style={[styles.emptySessionsText, { color: isDark ? colors.neutral[500] : colors.neutral[500] }]}>
                      No sessions added. Add your first session to get started.
                    </Text>
                  ) : (
                    <View style={styles.sessionsList}>
                      {courseSessions
                        .sort((a, b) => a.order - b.order)
                        .map((session, index) => (
                          <View
                            key={session.id}
                            style={[
                              styles.sessionItem,
                              { backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : colors.neutral[50] },
                            ]}
                          >
                            <View style={styles.sessionItemContent}>
                              <Text style={[styles.sessionItemNumber, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                                {index + 1}.
                              </Text>
                              <View style={styles.sessionItemInfo}>
                                <Text style={[styles.sessionItemTitle, { color: isDark ? colors.neutral.white : colors.neutral.black }]}>
                                  {session.title}
                                </Text>
                                {session.description && (
                                  <Text style={[styles.sessionItemDescription, { color: isDark ? colors.neutral[500] : colors.neutral[600] }]}>
                                    {session.description}
                                  </Text>
                                )}
                                <View style={styles.sessionItemMeta}>
                                  <Text style={[styles.sessionItemMetaText, { color: isDark ? colors.neutral[500] : colors.neutral[600] }]}>
                                    {session.duration} min
                                  </Text>
                                  {session.isPreview && (
                                    <View style={styles.previewTag}>
                                      <Text style={styles.previewTagText}>Preview</Text>
                                    </View>
                                  )}
                                </View>
                              </View>
                            </View>
                            <View style={styles.sessionItemActions}>
                              <TouchableOpacity
                                onPress={() => {
                                  setEditingSession(session);
                                  setSessionFormData({
                                    title: session.title,
                                    description: session.description || '',
                                    duration: session.duration.toString(),
                                    videoUrl: session.videoUrl || '',
                                    videoUri: '', // Reset videoUri when editing (will be re-selected if needed)
                                    isPreview: session.isPreview || false,
                                  });
                                  setShowSessionModal(true);
                                }}
                              >
                                <Icon name="create-outline" size={18} color={colors.primary[500]} />
                              </TouchableOpacity>
                              <TouchableOpacity
                                onPress={() => {
                                  setCourseSessions(courseSessions.filter((s) => s.id !== session.id));
                                }}
                              >
                                <Icon name="trash-outline" size={18} color={colors.error[500]} />
                              </TouchableOpacity>
                            </View>
                          </View>
                        ))}
                    </View>
                  )}
                </View>
              </ScrollView>

              <View style={styles.modalFooter}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => setShowCreateModal(false)}
                >
                  <Text style={[styles.modalButtonText, { color: isDark ? colors.neutral.white : colors.neutral.black }]}>
                    Cancel
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modalButton, styles.createButtonModal]} onPress={handleCreateContent}>
                  <Text style={styles.modalButtonText}>{editingContentId ? 'Update' : 'Create'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>

        {/* Session Modal */}
        <Modal
          visible={showSessionModal}
          animationType="slide"
          transparent={true}
          onRequestClose={() => {
            setShowSessionModal(false);
            setEditingSession(null);
            setSessionFormData({
              title: '',
              description: '',
              duration: '',
              videoUrl: '',
              videoUri: '',
              isPreview: false,
            });
          }}
        >
          <KeyboardAvoidingView
            style={styles.modalOverlay}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
          >
            <View
              style={[
                styles.modalContent,
                { backgroundColor: isDark ? colors.dark.surface : colors.neutral.white },
              ]}
            >
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: isDark ? colors.neutral.white : colors.neutral.black }]}>
                  {editingSession ? 'Edit Session' : 'Add Session'}
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    setShowSessionModal(false);
                    setEditingSession(null);
                    setSessionFormData({
                      title: '',
                      description: '',
                      duration: '',
                      videoUrl: '',
                      videoUri: '',
                      isPreview: false,
                    });
                  }}
                >
                  <Icon name="close" size={24} color={isDark ? colors.neutral.white : colors.neutral.black} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalBody} keyboardShouldPersistTaps="handled">
                <View style={styles.inputSection}>
                  <Text style={[styles.inputLabel, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                    Session Title *
                  </Text>
                  <TextInput
                    style={[
                      styles.input,
                      { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : colors.neutral[100], color: isDark ? colors.neutral.white : colors.neutral.black },
                    ]}
                    value={sessionFormData.title}
                    onChangeText={(text) => setSessionFormData({ ...sessionFormData, title: text })}
                    placeholder="e.g., Introduction to Photography"
                    placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[500]}
                  />
                </View>

                <View style={styles.inputSection}>
                  <Text style={[styles.inputLabel, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                    Description
                  </Text>
                  <TextInput
                    style={[
                      styles.textArea,
                      { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : colors.neutral[100], color: isDark ? colors.neutral.white : colors.neutral.black },
                    ]}
                    value={sessionFormData.description}
                    onChangeText={(text) => setSessionFormData({ ...sessionFormData, description: text })}
                    placeholder="Brief description of this session"
                    placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[500]}
                    multiline
                    numberOfLines={3}
                  />
                </View>

                <View style={styles.inputRow}>
                  <View style={[styles.inputSection, { flex: 1, marginRight: spacing[2] }]}>
                    <Text style={[styles.inputLabel, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                      Duration (minutes) *
                    </Text>
                    <TextInput
                      style={[
                        styles.input,
                        { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : colors.neutral[100], color: isDark ? colors.neutral.white : colors.neutral.black },
                      ]}
                      value={sessionFormData.duration}
                      onChangeText={(text) => setSessionFormData({ ...sessionFormData, duration: text })}
                      placeholder="15"
                      placeholderTextColor={isDark ? colors.neutral[500] : colors.neutral[500]}
                      keyboardType="numeric"
                    />
                  </View>

                  <View style={[styles.inputSection, { flex: 1 }]}>
                    <TouchableOpacity
                      style={[
                        styles.checkboxContainer,
                        { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : colors.neutral[100] },
                        sessionFormData.isPreview && { borderColor: colors.primary[500], borderWidth: 2 },
                      ]}
                      onPress={() =>
                        setSessionFormData({ ...sessionFormData, isPreview: !sessionFormData.isPreview })
                      }
                    >
                      <Icon
                        name={sessionFormData.isPreview ? 'checkmark-circle' : 'ellipse-outline'}
                        size={24}
                        color={sessionFormData.isPreview ? colors.primary[500] : colors.neutral[400]}
                      />
                      <Text style={[styles.checkboxLabel, { color: isDark ? colors.neutral.white : colors.neutral.black }]}>
                        Preview
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.inputSection}>
                  <Text style={[styles.inputLabel, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                    Video *
                  </Text>
                  
                  {sessionFormData.videoUri || sessionFormData.videoUrl ? (
                    <View style={styles.videoPreviewContainer}>
                      <View style={[styles.videoPreview, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : colors.neutral[100] }]}>
                        <Video
                          source={{ uri: sessionFormData.videoUri || sessionFormData.videoUrl }}
                          style={styles.videoThumbnail}
                          resizeMode="cover"
                          paused={true}
                          controls={false}
                          poster={sessionFormData.videoUri || sessionFormData.videoUrl}
                        />
                        <View style={styles.videoOverlay}>
                          <Icon name="play-circle" size={48} color={colors.neutral.white} />
                        </View>
                      </View>
                      <TouchableOpacity
                        style={[styles.removeVideoButton, { backgroundColor: colors.error[500] }]}
                        onPress={handleRemoveSessionVideo}
                      >
                        <Icon name="close" size={20} color={colors.neutral.white} />
                      </TouchableOpacity>
                      <Text style={[styles.videoInfoText, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                        {sessionFormData.videoUri ? 'Video selected (local file)' : 'Video URL set'}
                      </Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={[
                        styles.videoSelectButton,
                        { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : colors.neutral[100] },
                      ]}
                      onPress={handleSelectSessionVideo}
                    >
                      <Icon name="videocam-outline" size={32} color={colors.primary[500]} />
                      <Text style={[styles.videoSelectButtonText, { color: isDark ? colors.neutral.white : colors.neutral.black }]}>
                        Select Video from Device
                      </Text>
                      <Text style={[styles.videoSelectSubtext, { color: isDark ? colors.neutral[500] : colors.neutral[600] }]}>
                        Choose a video file from your gallery
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </ScrollView>

              <View style={styles.modalFooter}>
                <TouchableOpacity
                  style={[styles.modalButton, styles.cancelButton]}
                  onPress={() => {
                    setShowSessionModal(false);
                    setEditingSession(null);
                    setSessionFormData({
                      title: '',
                      description: '',
                      duration: '',
                      videoUrl: '',
                      videoUri: '',
                      isPreview: false,
                    });
                  }}
                >
                  <Text style={[styles.modalButtonText, { color: isDark ? colors.neutral.white : colors.neutral.black }]}>
                    Cancel
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalButton, styles.createButtonModal]}
                  onPress={() => {
                    if (!sessionFormData.title.trim() || !sessionFormData.duration.trim()) {
                      Alert.alert('Validation Error', 'Please fill in session title and duration');
                      return;
                    }

                    if (!sessionFormData.videoUri && !sessionFormData.videoUrl) {
                      Alert.alert('Validation Error', 'Please select a video for this session');
                      return;
                    }

                    const duration = parseInt(sessionFormData.duration, 10);
                    if (isNaN(duration) || duration <= 0) {
                      Alert.alert('Validation Error', 'Please enter a valid duration');
                      return;
                    }

                    if (editingSession) {
                      // Update existing session
                      setCourseSessions(
                        courseSessions.map((s) =>
                          s.id === editingSession.id
                            ? {
                                ...s,
                                title: sessionFormData.title,
                                description: sessionFormData.description,
                                duration,
                                videoUrl: sessionFormData.videoUri || sessionFormData.videoUrl,
                                isPreview: sessionFormData.isPreview,
                              }
                            : s
                        )
                      );
                    } else {
                      // Add new session
                      const newSession: CourseSession = {
                        id: `session-${Date.now()}`,
                        title: sessionFormData.title,
                        description: sessionFormData.description,
                        duration,
                        videoUrl: sessionFormData.videoUri || sessionFormData.videoUrl,
                        order: courseSessions.length + 1,
                        isPreview: sessionFormData.isPreview,
                      };
                      setCourseSessions([...courseSessions, newSession]);
                    }

                    setShowSessionModal(false);
                    setEditingSession(null);
                    setSessionFormData({
                      title: '',
                      description: '',
                      duration: '',
                      videoUrl: '',
                      videoUri: '',
                      isPreview: false,
                    });
                    Haptics.trigger('impactLight');
                  }}
                >
                  <Text style={styles.modalButtonText}>{editingSession ? 'Update' : 'Add'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    paddingTop: spacing[3],
    paddingBottom: spacing[2],
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    marginBottom: spacing[4],
  },
  headerTitle: {
    ...typography.styles.h4,
    fontWeight: '800',
  },
  headerSubtitle: {
    ...typography.styles.bodySmall,
    marginTop: spacing[1],
  },
  createButton: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary[500],
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
  },
  statsContainer: {
    paddingHorizontal: spacing[4],
    gap: spacing[3],
    marginBottom: spacing[4],
  },
  statCard: {
    padding: spacing[4],
    borderRadius: borderRadius.xl,
    alignItems: 'center',
    minWidth: 100,
    ...shadows.sm,
  },
  statValue: {
    ...typography.styles.h5,
    fontWeight: '800',
    marginTop: spacing[1],
  },
  statLabel: {
    ...typography.styles.caption,
    marginTop: spacing[1],
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing[4],
    marginBottom: spacing[3],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.full,
  },
  searchIcon: {
    marginRight: spacing[2],
  },
  searchInput: {
    flex: 1,
    ...typography.styles.bodySmall,
  },
  filtersContainer: {
    paddingHorizontal: spacing[4],
    gap: spacing[2],
    marginBottom: spacing[3],
  },
  filterChip: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.full,
    marginRight: spacing[2],
  },
  filterText: {
    ...typography.styles.bodySmall,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: spacing[4],
    paddingTop: spacing[2],
  },
  contentCard: {
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    marginBottom: spacing[4],
    borderWidth: 1,
    ...shadows.md,
  },
  thumbnail: {
    width: '100%',
    height: 200,
    backgroundColor: colors.neutral[200],
  },
  contentInfo: {
    padding: spacing[4],
  },
  contentHeader: {
    marginBottom: spacing[3],
  },
  contentTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[1],
  },
  contentTitle: {
    ...typography.styles.h6,
    fontWeight: '700',
    flex: 1,
    marginRight: spacing[2],
  },
  statusBadge: {
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.md,
  },
  statusText: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  contentDescription: {
    ...typography.styles.bodySmall,
  },
  contentStats: {
    flexDirection: 'row',
    gap: spacing[3],
    marginBottom: spacing[3],
    flexWrap: 'wrap',
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
  },
  statText: {
    ...typography.styles.bodySmall,
  },
  contentActions: {
    flexDirection: 'row',
    gap: spacing[2],
    alignItems: 'center',
  },
  publishButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    backgroundColor: colors.success[500],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.md,
    flex: 1,
    justifyContent: 'center',
  },
  publishButtonText: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[16],
  },
  emptyStateText: {
    ...typography.styles.body,
    marginTop: spacing[2],
  },
  nonPremiumContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[8],
  },
  nonPremiumTitle: {
    ...typography.styles.h4,
    fontWeight: '800',
    marginTop: spacing[4],
    marginBottom: spacing[2],
  },
  nonPremiumText: {
    ...typography.styles.body,
    textAlign: 'center',
    marginBottom: spacing[6],
  },
  upgradeButton: {
    backgroundColor: colors.primary[500],
    paddingHorizontal: spacing[6],
    paddingVertical: spacing[3],
    borderRadius: borderRadius.full,
  },
  upgradeButtonText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: borderRadius['2xl'],
    borderTopRightRadius: borderRadius['2xl'],
    maxHeight: '90%',
    ...shadows.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing[4],
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral[200],
  },
  modalTitle: {
    ...typography.styles.h5,
    fontWeight: '800',
  },
  modalBody: {
    padding: spacing[4],
    maxHeight: 500,
  },
  inputSection: {
    marginBottom: spacing[4],
  },
  inputLabel: {
    ...typography.styles.bodySmall,
    fontWeight: '600',
    marginBottom: spacing[1],
  },
  input: {
    ...typography.styles.body,
    padding: spacing[3],
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  textArea: {
    ...typography.styles.body,
    padding: spacing[3],
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    minHeight: 100,
    textAlignVertical: 'top',
  },
  inputRow: {
    flexDirection: 'row',
  },
  modalFooter: {
    flexDirection: 'row',
    padding: spacing[4],
    gap: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.neutral[200],
  },
  modalButton: {
    flex: 1,
    paddingVertical: spacing[3],
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: colors.neutral[200],
  },
  createButtonModal: {
    backgroundColor: colors.primary[500],
  },
  modalButtonText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  sessionsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[2],
  },
  addSessionButton: {
    padding: spacing[1],
  },
  emptySessionsText: {
    ...typography.styles.bodySmall,
    fontStyle: 'italic',
    paddingVertical: spacing[4],
    textAlign: 'center',
  },
  sessionsList: {
    gap: spacing[2],
  },
  sessionItem: {
    padding: spacing[3],
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  sessionItemContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
  },
  sessionItemNumber: {
    ...typography.styles.body,
    fontWeight: '700',
    marginRight: spacing[2],
    minWidth: 24,
  },
  sessionItemInfo: {
    flex: 1,
  },
  sessionItemTitle: {
    ...typography.styles.body,
    fontWeight: '600',
    marginBottom: spacing[1],
  },
  sessionItemDescription: {
    ...typography.styles.bodySmall,
    marginBottom: spacing[1],
  },
  sessionItemMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  sessionItemMetaText: {
    ...typography.styles.caption,
  },
  previewTag: {
    backgroundColor: colors.success[500],
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  previewTagText: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    fontWeight: '700',
    fontSize: 10,
  },
  sessionItemActions: {
    flexDirection: 'row',
    gap: spacing[2],
    marginTop: spacing[2],
  },
  sessionsPreview: {
    marginTop: spacing[3],
    padding: spacing[3],
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: borderRadius.md,
  },
  sessionsPreviewTitle: {
    ...typography.styles.bodySmall,
    fontWeight: '600',
    marginBottom: spacing[2],
  },
  sessionsPreviewItem: {
    ...typography.styles.bodySmall,
    marginBottom: spacing[1],
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    padding: spacing[3],
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  checkboxLabel: {
    ...typography.styles.body,
    fontWeight: '600',
  },
  videoSelectButton: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.primary[500],
    borderRadius: borderRadius.md,
    padding: spacing[6],
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 120,
  },
  videoSelectButtonText: {
    ...typography.styles.body,
    fontWeight: '600',
    marginTop: spacing[2],
  },
  videoSelectSubtext: {
    ...typography.styles.caption,
    marginTop: spacing[1],
  },
  videoPreviewContainer: {
    position: 'relative',
    marginTop: spacing[2],
  },
  videoPreview: {
    width: '100%',
    height: 200,
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    position: 'relative',
  },
  videoThumbnail: {
    width: '100%',
    height: '100%',
  },
  videoOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeVideoButton: {
    position: 'absolute',
    top: spacing[2],
    right: spacing[2],
    width: 32,
    height: 32,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
  },
  videoInfoText: {
    ...typography.styles.caption,
    marginTop: spacing[1],
    textAlign: 'center',
  },
});

