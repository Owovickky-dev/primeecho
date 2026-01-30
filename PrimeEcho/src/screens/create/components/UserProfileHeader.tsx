/**
 * User Profile Header Component
 * Displays user avatar and name in Facebook-style post composer
 */

import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
// @ts-ignore
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, spacing, borderRadius } from '../../../theme';

interface UserProfileHeaderProps {
  userName: string;
  userAvatar: string;
  isDark: boolean;
}

export const UserProfileHeader: React.FC<UserProfileHeaderProps> = ({
  userName,
  userAvatar,
  isDark,
}) => {
  return (
    <View style={styles.container}>
      <Image source={{ uri: userAvatar }} style={styles.avatar} />
      <View style={styles.userInfo}>
        <Text style={[styles.userName, { color: isDark ? colors.dark.text : colors.light.text }]}>
          {userName}
        </Text>
        <View style={styles.privacyButton}>
          <Icon
            name="globe-outline"
            size={14}
            color={isDark ? colors.neutral[500] : colors.neutral[400]}
          />
          <Text style={[styles.privacyText, { color: isDark ? colors.neutral[500] : colors.neutral[400] }]}>
            Public
          </Text>
          <Icon
            name="chevron-down"
            size={14}
            color={isDark ? colors.neutral[500] : colors.neutral[400]}
          />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    marginRight: spacing[3],
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    ...typography.styles.body,
    fontWeight: '600',
    marginBottom: spacing[1],
  },
  privacyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
  },
  privacyText: {
    ...typography.styles.caption,
  },
});













