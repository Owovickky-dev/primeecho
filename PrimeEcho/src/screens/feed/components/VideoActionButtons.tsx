/**
 * Video Action Buttons Component
 * Reusable action buttons for video interactions (like, comment, share, save)
 */

import React, { memo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, spacing, borderRadius } from '../../../theme';

interface VideoActionButtonsProps {
  isLiked: boolean;
  isSaved: boolean;
  likeCount: number;
  commentCount: number;
  shareCount: number;
  onLike: () => void;
  onComment: () => void;
  onShare: () => void;
  onSave: () => void;
}

export const VideoActionButtons: React.FC<VideoActionButtonsProps> = memo(({
  isLiked,
  isSaved,
  likeCount,
  commentCount,
  shareCount,
  onLike,
  onComment,
  onShare,
  onSave,
}) => {
  const formatCount = (count: number) => {
    if (count === 0) return '';
    if (count > 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.button} onPress={onLike}>
        <View style={[styles.iconContainer, isLiked && styles.likedBackground]}>
          <Icon 
            name="heart" 
            size={32} 
            color={isLiked ? colors.error[500] : colors.neutral.white} 
          />
        </View>
        <Text style={styles.count}>{formatCount(likeCount)}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.button} onPress={onComment}>
        <View style={styles.iconContainer}>
          <Icon name="chatbubble" size={32} color={colors.neutral.white} />
        </View>
        <Text style={styles.count}>{formatCount(commentCount)}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.button} onPress={onSave}>
        <View style={[styles.iconContainer, isSaved && styles.savedBackground]}>
          <Icon 
            name="bookmark" 
            size={32} 
            color={isSaved ? colors.warning[500] : colors.neutral.white} 
          />
        </View>
      </TouchableOpacity>

      <TouchableOpacity style={styles.button} onPress={onShare}>
        <View style={styles.iconContainer}>
          <Icon name="share-social" size={32} color={colors.neutral.white} />
        </View>
        <Text style={styles.count}>{formatCount(shareCount)}</Text>
      </TouchableOpacity>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing[4],
  },
  button: {
    alignItems: 'center',
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[1],
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  likedBackground: {
    backgroundColor: 'rgba(239, 68, 68, 0.3)',
    borderColor: 'rgba(239, 68, 68, 0.5)',
  },
  savedBackground: {
    backgroundColor: 'rgba(245, 158, 11, 0.3)',
    borderColor: 'rgba(245, 158, 11, 0.5)',
  },
  count: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    fontWeight: '600',
    fontSize: 12,
  },
});

