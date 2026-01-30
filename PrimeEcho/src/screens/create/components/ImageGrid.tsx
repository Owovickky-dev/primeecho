/**
 * Image Grid Component
 * Displays selected images in a grid with remove functionality
 */

import React from 'react';
import { View, Image, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
// @ts-ignore
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, spacing, borderRadius } from '../../../theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface ImageGridProps {
  images: string[];
  onRemoveImage: (index: number) => void;
  onAddImage: () => void;
  isDark: boolean;
  maxImages?: number;
}

export const ImageGrid: React.FC<ImageGridProps> = ({
  images,
  onRemoveImage,
  onAddImage,
  isDark,
  maxImages = 5,
}) => {
  if (images.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      {images.map((uri, index) => (
        <View key={index} style={styles.imageWrapper}>
          <Image source={{ uri }} style={styles.image} resizeMode="cover" />
          <TouchableOpacity
            style={styles.removeButton}
            onPress={() => onRemoveImage(index)}
            activeOpacity={0.7}
          >
            <Icon name="close-circle" size={24} color={colors.error[500]} />
          </TouchableOpacity>
        </View>
      ))}
      {images.length < maxImages && (
        <TouchableOpacity
          style={[
            styles.addButton,
            {
              backgroundColor: isDark ? colors.dark.surface : colors.light.surface,
              borderColor: isDark ? colors.neutral[700] : colors.neutral[300],
            },
          ]}
          onPress={onAddImage}
          activeOpacity={0.7}
        >
          <Icon
            name="add"
            size={32}
            color={isDark ? colors.neutral[500] : colors.neutral[400]}
          />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[3],
    gap: spacing[2],
  },
  imageWrapper: {
    width: (SCREEN_WIDTH - spacing[4] * 2 - spacing[2] * 2) / 3,
    height: (SCREEN_WIDTH - spacing[4] * 2 - spacing[2] * 2) / 3,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  removeButton: {
    position: 'absolute',
    top: spacing[1],
    right: spacing[1],
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: borderRadius.full,
  },
  addButton: {
    width: (SCREEN_WIDTH - spacing[4] * 2 - spacing[2] * 2) / 3,
    height: (SCREEN_WIDTH - spacing[4] * 2 - spacing[2] * 2) / 3,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

