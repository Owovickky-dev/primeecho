/**
 * Action Buttons Component
 * Facebook-style action buttons for post composer
 */

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
// @ts-ignore
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, spacing } from '../../../theme';

interface ActionButtonsProps {
  onSelectImages: () => void;
  onAddProduct?: () => void;
  isDark: boolean;
}

export const ActionButtons: React.FC<ActionButtonsProps> = ({
  onSelectImages,
  onAddProduct,
  isDark,
}) => {
  return (
    <View style={[styles.container, { borderTopColor: isDark ? colors.dark.border : colors.light.border }]}>
      <TouchableOpacity
        style={styles.button}
        onPress={onSelectImages}
        activeOpacity={0.7}
      >
        <Icon name="image-outline" size={24} color={colors.accent.teal} />
        <Text style={[styles.buttonText, { color: isDark ? colors.dark.text : colors.light.text }]}>
          Photo/Video
        </Text>
      </TouchableOpacity>
      {onAddProduct && (
        <TouchableOpacity
          style={styles.button}
          onPress={onAddProduct}
          activeOpacity={0.7}
        >
          <Icon name="cube-outline" size={24} color={colors.primary[500]} />
          <Text style={[styles.buttonText, { color: isDark ? colors.dark.text : colors.light.text }]}>
            Product
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: spacing[4],
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    flex: 1,
    paddingVertical: spacing[2],
  },
  buttonText: {
    ...typography.styles.bodySmall,
    fontWeight: '600',
  },
});






