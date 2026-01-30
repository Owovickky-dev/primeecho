/**
 * Premium Content Detail Screen
 * Udemy-like course detail page with snippet preview, sessions, and unlock functionality
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  useColorScheme,
  Dimensions,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import Video from 'react-native-video';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { useUserStore, paymentService } from '../../services';
import * as Haptics from 'react-native-haptic-feedback';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const VIDEO_HEIGHT = SCREEN_WIDTH * 0.5625; // 16:9 aspect ratio

type PremiumContentDetailScreenRouteProp = RouteProp<RootStackParamList, 'PremiumContentDetail'>;
type PremiumContentDetailScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  'PremiumContentDetail'
>;

interface CourseSession {
  id: string;
  title: string;
  description?: string;
  duration: number;
  videoUrl?: string;
  order: number;
  isPreview?: boolean;
}

interface PremiumContentDetail {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  snippetUrl?: string;
  price: number;
  category: string;
  creator: {
    id: string;
    name: string;
    avatar?: string;
  };
  sessions: CourseSession[];
  totalDuration: number;
  unlockCount: number;
  rating?: number;
  reviewCount?: number;
  hasAccess: boolean;
}

export const PremiumContentDetailScreen: React.FC = () => {
  const navigation = useNavigation<PremiumContentDetailScreenNavigationProp>();
  const route = useRoute<PremiumContentDetailScreenRouteProp>();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const { user } = useUserStore();

  const [content, setContent] = useState<PremiumContentDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [selectedSession, setSelectedSession] = useState<CourseSession | null>(null);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);

  // Load content data and check access
  useEffect(() => {
    const loadContent = async () => {
      setIsLoading(true);
      try {
        // TODO: Replace with actual API call
        // const contentData = await contentService.getPremiumContent(route.params?.contentId);
        // const accessData = await paymentService.checkPremiumContentAccess(route.params?.contentId);
        
        // Simulate API call
        setTimeout(() => {
      const mockContent: PremiumContentDetail = {
        id: route.params?.contentId || '1',
        title: 'Advanced Photography Masterclass',
        description:
          'Learn professional photography techniques from industry experts. This comprehensive course covers everything from basic camera settings to advanced post-processing techniques.',
        thumbnail:
          'https://images.pexels.com/photos/373543/pexels-photo-373543.jpeg?auto=compress&cs=tinysrgb&w=800',
        snippetUrl: 'https://sample-videos.com/video123/mp4/720/big_buck_bunny_720p_1mb.mp4',
        price: 29.99,
        category: 'Education',
        creator: {
          id: '1',
          name: 'John Photographer',
          avatar: 'https://via.placeholder.com/100',
        },
        totalDuration: 420,
        unlockCount: 124,
        rating: 4.8,
        reviewCount: 89,
        hasAccess: false,
        sessions: [
          {
            id: 's1',
            title: 'Introduction to Photography',
            description: 'Course overview and basics',
            duration: 15,
            order: 1,
            isPreview: true,
            videoUrl: 'https://sample-videos.com/video123/mp4/720/big_buck_bunny_720p_1mb.mp4',
          },
          {
            id: 's2',
            title: 'Understanding Camera Settings',
            description: 'Master your camera controls',
            duration: 45,
            order: 2,
            videoUrl: 'https://sample-videos.com/video123/mp4/720/big_buck_bunny_720p_1mb.mp4',
          },
          {
            id: 's3',
            title: 'Composition Techniques',
            description: 'Rule of thirds, leading lines, and more',
            duration: 60,
            order: 3,
            videoUrl: 'https://sample-videos.com/video123/mp4/720/big_buck_bunny_720p_1mb.mp4',
          },
          {
            id: 's4',
            title: 'Lighting Fundamentals',
            description: 'Natural and artificial lighting',
            duration: 50,
            order: 4,
            videoUrl: 'https://sample-videos.com/video123/mp4/720/big_buck_bunny_720p_1mb.mp4',
          },
          {
            id: 's5',
            title: 'Post-Processing',
            description: 'Editing with Lightroom and Photoshop',
            duration: 90,
            order: 5,
            videoUrl: 'https://sample-videos.com/video123/mp4/720/big_buck_bunny_720p_1mb.mp4',
          },
          {
            id: 's6',
            title: 'Advanced Techniques',
            description: 'Long exposure, HDR, and more',
            duration: 75,
            order: 6,
            videoUrl: 'https://sample-videos.com/video123/mp4/720/big_buck_bunny_720p_1mb.mp4',
          },
          {
            id: 's7',
            title: 'Portfolio Building',
            description: 'Create a stunning portfolio',
            duration: 85,
            order: 7,
            videoUrl: 'https://sample-videos.com/video123/mp4/720/big_buck_bunny_720p_1mb.mp4',
          },
        ],
      };
          setContent(mockContent);
          setIsLoading(false);
        }, 500);
      } catch (error) {
        Alert.alert('Error', 'Failed to load course content');
        setIsLoading(false);
      }
    };

    loadContent();
  }, [route.params]);

  const handleUnlock = async () => {
    if (!content) return;

    Haptics.trigger('impactMedium');
    setIsProcessingPayment(true);

    try {
      // Show payment confirmation dialog first
      Alert.alert(
        '🔒 Unlock Course',
        `Unlock "${content.title}" for $${content.price.toFixed(2)}?\n\nYou will be redirected to complete the payment securely.`,
        [
          { 
            text: 'Cancel', 
            style: 'cancel', 
            onPress: () => setIsProcessingPayment(false) 
          },
          {
            text: 'Purchase',
            onPress: async () => {
              try {
                // Create payment intent for Stripe
                const paymentIntent = await paymentService.createPaymentIntent({
                  amount: content.price,
                  currency: 'USD',
                  shippingAddress: user?.address || {
                    street: '',
                    city: '',
                    state: '',
                    zipCode: '',
                    country: '',
                  },
                });

                // Confirm payment with Stripe
                await paymentService.confirmPayment(paymentIntent.id);
                
                // Unlock content via API
                const unlockResult = await paymentService.unlockPremiumContent(content.id);
                
                if (unlockResult.unlocked && unlockResult.accessGranted) {
                  // Update local state
                  setContent({ ...content, hasAccess: true });
                  Haptics.trigger('notificationSuccess');
                  Alert.alert('Success!', 'Course unlocked! You now have full access to all sessions.');
                } else {
                  throw new Error('Unlock failed');
                }
              } catch (error: any) {
                Alert.alert('Payment Failed', error.message || 'Please try again.');
              } finally {
                setIsProcessingPayment(false);
              }
            },
          },
        ]
      );
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to process payment. Please try again.');
      setIsProcessingPayment(false);
    }
  };

  const handlePlaySession = (session: CourseSession) => {
    if (!content) return;

    if (!content.hasAccess && !session.isPreview) {
      Haptics.trigger('notificationError');
      Alert.alert(
        '🔒 Locked Session',
        'Please unlock the course to access this session.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Unlock Course', onPress: handleUnlock },
        ]
      );
      return;
    }

    if (!session.videoUrl) {
      Alert.alert('No Video', 'This session does not have a video yet.');
      return;
    }

    Haptics.trigger('impactLight');
    setSelectedSession(session);
    setIsVideoPlaying(true);
  };

  const handleCloseVideo = () => {
    setIsVideoPlaying(false);
    setSelectedSession(null);
  };

  const formatDuration = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  if (isLoading || !content) {
    return (
      <View style={[styles.container, { backgroundColor: isDark ? colors.neutral.black : colors.neutral.white }]}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary[500]} />
          </View>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: isDark ? colors.neutral.black : colors.neutral.white }]}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <Icon name="chevron-back" size={24} color={isDark ? colors.neutral.white : colors.neutral.black} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.shareButton} activeOpacity={0.7}>
            <Icon name="share-outline" size={24} color={isDark ? colors.neutral.white : colors.neutral.black} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Video Snippet Preview */}
          <View style={styles.videoContainer}>
            {isVideoPlaying && selectedSession ? (
              <View style={styles.videoPlayer}>
                <TouchableOpacity
                  style={styles.closeVideoButton}
                  onPress={handleCloseVideo}
                  activeOpacity={0.7}
                >
                  <Icon name="close" size={24} color={colors.neutral.white} />
                </TouchableOpacity>
                <Video
                  source={{ uri: selectedSession.videoUrl || content.snippetUrl || '' }}
                  style={styles.video}
                  controls={true}
                  resizeMode="contain"
                  paused={false}
                />
                <View style={styles.videoInfoOverlay}>
                  <Text style={styles.videoInfoText}>{selectedSession.title}</Text>
                </View>
              </View>
            ) : (
              <>
                <Image source={{ uri: content.thumbnail }} style={styles.videoThumbnail} />
                <View style={styles.videoOverlay}>
                  <TouchableOpacity
                    style={styles.playButton}
                    onPress={() => {
                      if (content.snippetUrl || content.sessions.find((s) => s.isPreview)) {
                        const previewSession = content.sessions.find((s) => s.isPreview);
                        setSelectedSession(
                          previewSession || {
                            id: 'snippet',
                            title: 'Preview',
                            duration: 0,
                            order: 0,
                            isPreview: true,
                            videoUrl: content.snippetUrl,
                          }
                        );
                        setIsVideoPlaying(true);
                      } else {
                        Alert.alert('No Preview', 'This course does not have a preview available.');
                      }
                    }}
                  >
                    <Icon name="play" size={48} color={colors.neutral.white} />
                  </TouchableOpacity>
                  {!content.hasAccess && (
                    <View style={styles.lockBadge}>
                      <Icon name="lock-closed" size={16} color={colors.neutral.white} />
                      <Text style={styles.lockText}>Preview</Text>
                    </View>
                  )}
                </View>
              </>
            )}
          </View>

          {/* Course Info */}
          <View style={styles.contentSection}>
            <Text style={[styles.title, { color: isDark ? colors.neutral.white : colors.neutral.black }]}>
              {content.title}
            </Text>
            <Text style={[styles.description, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
              {content.description}
            </Text>

            {/* Stats */}
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Icon name="star" size={16} color={colors.warning[500]} />
                <Text style={[styles.statText, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                  {content.rating?.toFixed(1)} ({content.reviewCount} reviews)
                </Text>
              </View>
              <View style={styles.statItem}>
                <Icon name="people" size={16} color={colors.primary[500]} />
                <Text style={[styles.statText, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                  {content.unlockCount} students
                </Text>
              </View>
              <View style={styles.statItem}>
                <Icon name="time-outline" size={16} color={colors.accent.teal} />
                <Text style={[styles.statText, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                  {formatDuration(content.totalDuration)}
                </Text>
              </View>
            </View>

            {/* Creator */}
            <View style={styles.creatorRow}>
              <Image
                source={{ uri: content.creator.avatar || 'https://via.placeholder.com/50' }}
                style={styles.creatorAvatar}
              />
              <View style={styles.creatorInfo}>
                <Text style={[styles.creatorName, { color: isDark ? colors.neutral.white : colors.neutral.black }]}>
                  {content.creator.name}
                </Text>
                <Text style={[styles.creatorRole, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                  Instructor
                </Text>
              </View>
            </View>
          </View>

          {/* Course Content Sections */}
          <View style={styles.contentSection}>
            <Text style={[styles.sectionTitle, { color: isDark ? colors.neutral.white : colors.neutral.black }]}>
              Course Content
            </Text>
            <Text style={[styles.sectionSubtitle, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
              {content.sessions.length} sections • {formatDuration(content.totalDuration)} total
            </Text>

            {content.sessions.map((session, index) => (
              <TouchableOpacity
                key={session.id}
                style={[
                  styles.sessionItem,
                  {
                    backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : colors.neutral[50],
                    borderColor: isDark ? 'rgba(255,255,255,0.08)' : colors.neutral[200],
                  },
                ]}
                onPress={() => handlePlaySession(session)}
                activeOpacity={0.7}
              >
                <View style={styles.sessionLeft}>
                  <View
                    style={[
                      styles.sessionNumber,
                      {
                        backgroundColor:
                          content.hasAccess || session.isPreview
                            ? colors.primary[500]
                            : colors.neutral[400],
                      },
                    ]}
                  >
                    <Text style={styles.sessionNumberText}>{index + 1}</Text>
                  </View>
                  <View style={styles.sessionInfo}>
                    <View style={styles.sessionTitleRow}>
                      <Text
                        style={[styles.sessionTitle, { color: isDark ? colors.neutral.white : colors.neutral.black }]}
                        numberOfLines={1}
                      >
                        {session.title}
                      </Text>
                      {session.isPreview && (
                        <View style={styles.previewBadge}>
                          <Text style={styles.previewText}>Preview</Text>
                        </View>
                      )}
                      {!content.hasAccess && !session.isPreview && (
                        <Icon name="lock-closed" size={16} color={colors.neutral[400]} />
                      )}
                    </View>
                    {session.description && (
                      <Text
                        style={[
                          styles.sessionDescription,
                          { color: isDark ? colors.neutral[400] : colors.neutral[600] },
                        ]}
                        numberOfLines={1}
                      >
                        {session.description}
                      </Text>
                    )}
                  </View>
                </View>
                <Text style={[styles.sessionDuration, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                  {formatDuration(session.duration)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        {/* Bottom Action Bar */}
        {!content.hasAccess && (
          <View
            style={[
              styles.bottomBar,
              {
                backgroundColor: isDark ? colors.dark.surface : colors.neutral.white,
                borderTopColor: isDark ? 'rgba(255,255,255,0.08)' : colors.neutral[200],
              },
            ]}
          >
            <View style={styles.priceContainer}>
              <Text style={[styles.price, { color: isDark ? colors.neutral.white : colors.neutral.black }]}>
                ${content.price.toFixed(2)}
              </Text>
              <Text style={[styles.priceLabel, { color: isDark ? colors.neutral[400] : colors.neutral[600] }]}>
                One-time purchase
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.unlockButton, isProcessingPayment && styles.unlockButtonDisabled]}
              onPress={handleUnlock}
              disabled={isProcessingPayment}
              activeOpacity={0.8}
            >
              {isProcessingPayment ? (
                <ActivityIndicator size="small" color={colors.neutral.white} />
              ) : (
                <>
                  <Icon name="lock-open" size={20} color={colors.neutral.white} />
                  <Text style={styles.unlockButtonText}>Unlock Course</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}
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
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
  },
  backButton: {
    padding: spacing[2],
  },
  shareButton: {
    padding: spacing[2],
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing[20],
  },
  videoContainer: {
    width: '100%',
    height: VIDEO_HEIGHT,
    backgroundColor: colors.neutral.black,
    position: 'relative',
  },
  videoPlayer: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  video: {
    width: '100%',
    height: '100%',
  },
  closeVideoButton: {
    position: 'absolute',
    top: spacing[3],
    right: spacing[3],
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoInfoOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    padding: spacing[3],
  },
  videoInfoText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  videoThumbnail: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  videoOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButton: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
  },
  lockBadge: {
    position: 'absolute',
    top: spacing[3],
    right: spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.md,
  },
  lockText: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  contentSection: {
    padding: spacing[4],
  },
  title: {
    ...typography.styles.h4,
    fontWeight: '800',
    marginBottom: spacing[2],
  },
  description: {
    ...typography.styles.body,
    marginBottom: spacing[4],
    lineHeight: 22,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[3],
    marginBottom: spacing[4],
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
  },
  statText: {
    ...typography.styles.bodySmall,
  },
  creatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[3],
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.neutral[200],
  },
  creatorAvatar: {
    width: 50,
    height: 50,
    borderRadius: borderRadius.full,
    marginRight: spacing[3],
  },
  creatorInfo: {
    flex: 1,
  },
  creatorName: {
    ...typography.styles.body,
    fontWeight: '700',
    marginBottom: spacing[1],
  },
  creatorRole: {
    ...typography.styles.bodySmall,
  },
  sectionTitle: {
    ...typography.styles.h6,
    fontWeight: '800',
    marginBottom: spacing[1],
  },
  sectionSubtitle: {
    ...typography.styles.bodySmall,
    marginBottom: spacing[4],
  },
  sessionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing[3],
    borderRadius: borderRadius.md,
    marginBottom: spacing[2],
    borderWidth: 1,
  },
  sessionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing[2],
  },
  sessionNumber: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[3],
  },
  sessionNumberText: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  sessionInfo: {
    flex: 1,
  },
  sessionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    marginBottom: spacing[1],
  },
  sessionTitle: {
    ...typography.styles.body,
    fontWeight: '600',
    flex: 1,
  },
  previewBadge: {
    backgroundColor: colors.success[500],
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  previewText: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    fontWeight: '700',
    fontSize: 10,
  },
  sessionDescription: {
    ...typography.styles.bodySmall,
  },
  sessionRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sessionDuration: {
    ...typography.styles.bodySmall,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[4],
    borderTopWidth: 1,
    ...shadows.lg,
  },
  priceContainer: {
    marginRight: spacing[4],
  },
  price: {
    ...typography.styles.h5,
    fontWeight: '800',
    marginBottom: spacing[1],
  },
  priceLabel: {
    ...typography.styles.caption,
  },
  unlockButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    backgroundColor: colors.primary[500],
    paddingVertical: spacing[3],
    borderRadius: borderRadius.md,
  },
  unlockButtonDisabled: {
    opacity: 0.6,
  },
  unlockButtonText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '700',
  },
});

