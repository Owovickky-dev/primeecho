/**
 * Story Viewer - WhatsApp/Instagram-style full-screen story view
 * Tap right = next, tap left = previous, progress bars at top
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
  Pressable,
  useColorScheme,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import Video from 'react-native-video';
import { colors, typography, spacing } from '../../theme';
import { storyService } from '../../services';
import type { StoryGroup, Story } from '../../services/story/StoryService';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const STORY_DURATION_MS = 5000;

type StoryViewerParams = {
  storyGroups: StoryGroup[];
  initialGroupIndex: number;
};

export const StoryViewerScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<{ params: StoryViewerParams }, 'params'>>();
  const { storyGroups = [], initialGroupIndex = 0 } = (route.params as StoryViewerParams) || {};
  const isLight = useColorScheme() === 'light';

  const [groupIndex, setGroupIndex] = useState(Math.min(initialGroupIndex, Math.max(0, storyGroups.length - 1)));
  const [storyIndex, setStoryIndex] = useState(0);
  const [viewerCount, setViewerCount] = useState<number | null>(null);
  const progressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentGroup = storyGroups[groupIndex];
  const currentStories = currentGroup ? currentGroup.stories : [];
  const currentStory: Story | undefined = currentStories[storyIndex];

  const goNext = useCallback(() => {
    if (storyIndex < currentStories.length - 1) {
      setStoryIndex((i) => i + 1);
    } else if (groupIndex < storyGroups.length - 1) {
      setGroupIndex((g) => g + 1);
      setStoryIndex(0);
    } else {
      navigation.goBack();
    }
  }, [storyIndex, currentStories.length, groupIndex, storyGroups.length, navigation]);

  const goPrev = useCallback(() => {
    if (storyIndex > 0) {
      setStoryIndex((i) => i - 1);
    } else if (groupIndex > 0) {
      const prevGroup = storyGroups[groupIndex - 1];
      setGroupIndex((g) => g - 1);
      setStoryIndex(prevGroup.stories.length - 1);
    }
    // else at first story of first group, do nothing or could go back
  }, [storyIndex, groupIndex, storyGroups]);

  // Fetch story viewers for current story (GET /stories/:storyId/viewers)
  useEffect(() => {
    const storyId = currentStory && (currentStory._id || currentStory.id);
    setViewerCount(null);
    if (!storyId) return;
    storyService.getStoryViewers(storyId).then((viewers) => {
      setViewerCount(Array.isArray(viewers) ? viewers.length : 0);
    }).catch(() => setViewerCount(0));
  }, [groupIndex, storyIndex, currentStory]);

  useEffect(() => {
    if (!currentStory) return;
    progressTimerRef.current = setTimeout(() => {
      goNext();
    }, STORY_DURATION_MS);
    return () => {
      if (progressTimerRef.current) {
        clearTimeout(progressTimerRef.current);
        progressTimerRef.current = null;
      }
    };
  }, [groupIndex, storyIndex, currentStory, goNext]);

  if (!currentGroup || currentStories.length === 0) {
    return (
      <View style={styles.container}>
        <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.goBack()}>
          <Icon name="close" size={28} color={colors.neutral.white} />
        </TouchableOpacity>
        <Text style={styles.emptyText}>No stories</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Progress bars - filled = viewed, current = filling visually */}
      <View style={styles.progressRow}>
        {currentStories.map((_, i) => (
          <View key={i} style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: i < storyIndex ? '100%' : i === storyIndex ? '100%' : '0%' },
              ]}
            />
          </View>
        ))}
      </View>

      {/* Header: avatar, name, close */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          {currentGroup.creatorAvatar ? (
            <Image source={{ uri: currentGroup.creatorAvatar }} style={styles.headerAvatar} />
          ) : (
            <View style={styles.headerAvatarPlaceholder}>
              <Icon name="person" size={20} color={colors.neutral.white} />
            </View>
          )}
          <Text style={styles.headerName} numberOfLines={1}>
            {currentGroup.creatorName}
          </Text>
        </View>
        <View style={styles.headerRight}>
          {viewerCount !== null && (
            <View style={styles.viewerBadge}>
              <Icon name="eye-outline" size={16} color={colors.neutral.white} />
              <Text style={styles.viewerCountText}>{viewerCount}</Text>
            </View>
          )}
          <TouchableOpacity style={styles.closeBtn} onPress={() => navigation.goBack()} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <Icon name="close" size={28} color={colors.neutral.white} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Story content - tap areas */}
      <View style={styles.tapArea}>
        <Pressable style={styles.tapLeft} onPress={goPrev} />
        <Pressable style={styles.tapRight} onPress={goNext} />
      </View>

      {/* Media */}
      <View style={styles.mediaContainer}>
        {currentStory && currentStory.mediaUrl ? (
          currentStory.mediaType === 'video' || currentStory.mediaUrl.toLowerCase().match(/\.(mp4|mov|avi|webm)$/i) ? (
            <Video
              source={{ uri: currentStory.mediaUrl }}
              style={styles.media}
              resizeMode="contain"
              repeat
              paused={false}
              muted={false}
            />
          ) : (
            <Image
              source={{ uri: currentStory.mediaUrl }}
              style={styles.media}
              resizeMode="contain"
            />
          )
        ) : (
          <View style={styles.mediaPlaceholder}>
            <Icon name="image-outline" size={64} color={colors.neutral[500]} />
            <Text style={styles.placeholderText}>No media</Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral.black,
  },
  progressRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing[2],
    paddingTop: spacing[3],
    gap: 4,
  },
  progressTrack: {
    flex: 1,
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.neutral.white,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingTop: spacing[2],
    paddingBottom: spacing[2],
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: spacing[2],
  },
  headerAvatarPlaceholder: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: spacing[2],
    backgroundColor: colors.neutral[600],
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerName: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '600',
    flex: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: spacing[2],
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  viewerCountText: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    marginLeft: 4,
    fontSize: 12,
  },
  closeBtn: {
    padding: spacing[2],
  },
  tapArea: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
  },
  tapLeft: {
    flex: 1,
  },
  tapRight: {
    flex: 1,
  },
  mediaContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  media: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
  },
  mediaPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    ...typography.styles.body,
    color: colors.neutral[500],
    marginTop: spacing[2],
  },
  emptyText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    marginTop: spacing[4],
  },
});
