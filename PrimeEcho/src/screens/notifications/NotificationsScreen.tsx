/**
 * Notifications Screen - Enhanced with animations and modern design
 * Professional notification center with 2026 design trends
 */

import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import * as Haptics from 'react-native-haptic-feedback';

interface Notification {
  id: string;
  type: 'like' | 'comment' | 'follow' | 'order' | 'live';
  title: string;
  message: string;
  time: string;
  isRead: boolean;
  avatar?: string;
}

const mockNotifications: Notification[] = [
  {
    id: '1',
    type: 'live',
    title: 'Your favorite creator is live!',
    message: 'Sarah is streaming now - check out new products',
    time: '2m ago',
    isRead: false,
  },
  {
    id: '2',
    type: 'like',
    title: 'New likes on your post',
    message: '247 people liked your video',
    time: '5m ago',
    isRead: false,
  },
  {
    id: '3',
    type: 'order',
    title: 'Order confirmed',
    message: 'Your order #1234 has been confirmed',
    time: '1h ago',
    isRead: true,
  },
  {
    id: '4',
    type: 'follow',
    title: 'New follower',
    message: '@john_doe started following you',
    time: '2h ago',
    isRead: true,
  },
];

const getNotificationIcon = (type: string) => {
  switch (type) {
    case 'like':
      return 'heart';
    case 'comment':
      return 'chatbubble';
    case 'follow':
      return 'person-add';
    case 'order':
      return 'checkmark-circle';
    case 'live':
      return 'videocam';
    default:
      return 'notifications';
  }
};

const getNotificationColor = (type: string) => {
  switch (type) {
    case 'like':
      return colors.error[500];
    case 'comment':
      return colors.primary[500];
    case 'follow':
      return colors.accent.teal;
    case 'order':
      return colors.success[500];
    case 'live':
      return colors.error[500];
    default:
      return colors.primary[500];
  }
};

export const NotificationsScreen: React.FC = () => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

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

  const handleNotificationPress = (notification: Notification) => {
    Haptics.trigger('impactLight');
    // Handle notification press
  };

  const handleMarkAllRead = () => {
    Haptics.trigger('impactMedium');
    // Handle mark all as read
  };

  const renderNotification = (notification: Notification, index: number) => {
    const iconColor = getNotificationColor(notification.type);
    const iconName = getNotificationIcon(notification.type);

    return (
      <Animated.View
        key={notification.id}
        style={{
          opacity: fadeAnim,
          transform: [
            {
              translateY: slideAnim,
            },
          ],
        }}
      >
        <TouchableOpacity
          style={[
            styles.notificationCard,
            !notification.isRead && styles.notificationCardUnread,
          ]}
          activeOpacity={0.7}
          onPress={() => handleNotificationPress(notification)}
        >
          <View style={styles.notificationContent}>
            <LinearGradient
              colors={[iconColor, iconColor + '80']}
              style={styles.notificationIconContainer}
            >
              <Icon name={iconName} size={24} color={colors.neutral.white} />
            </LinearGradient>

            <View style={styles.notificationTextContainer}>
              <View style={styles.notificationHeader}>
                <Text style={styles.notificationTitle}>{notification.title}</Text>
                {!notification.isRead && <View style={styles.unreadDot} />}
              </View>
              <Text style={styles.notificationMessage} numberOfLines={2}>
                {notification.message}
              </Text>
              <Text style={styles.notificationTime}>{notification.time}</Text>
            </View>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <LinearGradient
      colors={[colors.neutral.white, colors.primary[50]]}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea} edges={['top']}>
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
            <Text style={styles.headerTitle}>Notifications</Text>
            <TouchableOpacity
              onPress={handleMarkAllRead}
              style={styles.markAllButton}
              activeOpacity={0.7}
            >
              <Text style={styles.markAllText}>Mark all read</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {mockNotifications.length === 0 ? (
            <Animated.View
              style={[
                styles.emptyState,
                {
                  opacity: fadeAnim,
                  transform: [{ scale: slideAnim }],
                },
              ]}
            >
              <LinearGradient
                colors={colors.gradients.brand}
                style={styles.emptyIconContainer}
              >
                <Icon
                  name="notifications-outline"
                  size={64}
                  color={colors.neutral.white}
                />
              </LinearGradient>
              <Text style={styles.emptyStateTitle}>All Caught Up!</Text>
              <Text style={styles.emptyStateText}>
                You're all caught up with your notifications
              </Text>
              <Text style={styles.emptyStateSubtext}>
                New notifications will appear here when you receive them
              </Text>
            </Animated.View>
          ) : (
            <View style={styles.notificationsList}>
              {mockNotifications.map((notification, index) =>
                renderNotification(notification, index)
              )}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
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
    paddingHorizontal: spacing[4],
    paddingTop: spacing[3],
    paddingBottom: spacing[3],
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    ...typography.styles.h4,
    color: colors.neutral.black,
    fontWeight: '800',
  },
  markAllButton: {
    paddingVertical: spacing[1],
    paddingHorizontal: spacing[2],
  },
  markAllText: {
    ...typography.styles.bodySmall,
    color: colors.primary[500],
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing[4],
    paddingTop: spacing[2],
  },
  notificationsList: {
    gap: spacing[3],
  },
  notificationCard: {
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.xl,
    padding: spacing[4],
    ...shadows.md,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  notificationCardUnread: {
    borderColor: colors.primary[200],
    borderWidth: 2,
    backgroundColor: colors.primary[50],
  },
  notificationContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  notificationIconContainer: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[3],
    ...shadows.sm,
  },
  notificationTextContainer: {
    flex: 1,
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing[1],
  },
  notificationTitle: {
    ...typography.styles.body,
    color: colors.neutral.black,
    fontWeight: '700',
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary[500],
    marginLeft: spacing[2],
  },
  notificationMessage: {
    ...typography.styles.bodySmall,
    color: colors.neutral[600],
    marginBottom: spacing[1],
  },
  notificationTime: {
    ...typography.styles.caption,
    color: colors.neutral[400],
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[16],
    paddingHorizontal: spacing[6],
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[6],
    ...shadows.lg,
  },
  emptyStateTitle: {
    ...typography.styles.h5,
    color: colors.neutral.black,
    fontWeight: '700',
    marginBottom: spacing[2],
    textAlign: 'center',
  },
  emptyStateText: {
    ...typography.styles.body,
    color: colors.neutral[900],
    textAlign: 'center',
    marginBottom: spacing[2],
    fontWeight: '500',
  },
  emptyStateSubtext: {
    ...typography.styles.bodySmall,
    color: colors.neutral[500],
    textAlign: 'center',
  },
});
