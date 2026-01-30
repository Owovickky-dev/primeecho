/**
 * Settings Screen
 * Swagicious Web3-inspired settings with glassmorphism, gradients, and neon accents
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  useColorScheme,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import * as Haptics from 'react-native-haptic-feedback';
import { useUserStore } from '../../services';
import { userService } from '../../services/user/UserService';
import type { StackNavigationProp } from '@react-navigation/stack';
import type { RootStackParamList } from '../../navigation/AppNavigator';

type SettingsScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Settings'>;

interface SettingItem {
  id: string;
  icon: string;
  label: string;
  value?: string;
  type: 'navigation' | 'toggle' | 'action';
  badge?: string;
  badgeColor?: string;
  onPress?: () => void;
  toggleValue?: boolean;
  onToggle?: (value: boolean) => void;
}

export const SettingsScreen: React.FC = () => {
  const navigation = useNavigation<SettingsScreenNavigationProp>();
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const user = useUserStore((state) => state.user);
  const logout = useUserStore((state) => state.logout);

  const [notifications, setNotifications] = useState(true);
  const [darkMode, setDarkMode] = useState(isDark);

  const isPremium = user?.accountType === 'premium';

  const handleDarkModeToggle = (value: boolean) => {
    setDarkMode(value);
    Haptics.trigger('impactLight');
    // Note: React Native doesn't support programmatic theme switching
    // This would require a theme context/provider or native module
    // For now, we'll show a message that user needs to change system settings
    if (value !== isDark) {
      Alert.alert(
        'Theme Change',
        'To change the theme, please update your device system settings.\n\nSettings > Display > Dark Mode',
        [{ text: 'OK' }]
      );
    }
  };

  const handleLogout = () => {
    Haptics.trigger('impactMedium');
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            await userService.clearToken();
            logout();
            Haptics.trigger('notificationSuccess');
          },
        },
      ],
      { cancelable: true }
    );
  };

  const handleUpgradeToPremium = () => {
    Haptics.trigger('impactLight');
    Alert.alert(
      '✨ Upgrade to Premium',
      'Get exclusive features:\n\n• Priority support\n• Advanced analytics\n• Early access to new features\n• No ads\n• Custom branding\n\nPrice: $9.99/month',
      [
        { text: 'Maybe Later', style: 'cancel' },
        { text: 'Upgrade Now', onPress: () => console.log('Upgrade to premium') },
      ]
    );
  };

  const handleAnalytics = () => {
    Haptics.trigger('selection');
    navigation.navigate('Analytics');
  };

  const settingSections: { title: string; items: SettingItem[] }[] = [
    {
      title: 'Account',
      items: [
        {
          id: 'upgrade',
          icon: 'sparkles',
          label: 'Upgrade to Premium',
          type: 'navigation',
          badge: isPremium ? 'Active' : 'Recommended',
          badgeColor: isPremium ? colors.success[500] : colors.accent.purple,
          onPress: isPremium ? undefined : handleUpgradeToPremium,
        },
        {
          id: 'analytics',
          icon: 'stats-chart',
          label: 'Analytics Dashboard',
          type: 'navigation',
          onPress: handleAnalytics,
        },
        {
          id: 'profile',
          icon: 'person-circle-outline',
          label: 'Edit Profile',
          type: 'navigation',
          onPress: () => navigation.navigate('EditProfile'),
        },
        {
          id: 'privacy',
          icon: 'shield-checkmark-outline',
          label: 'Privacy & Security',
          type: 'navigation',
          onPress: () => console.log('Privacy'),
        },
      ],
    },
    {
      title: 'Preferences',
      items: [
        {
          id: 'notifications',
          icon: 'notifications-outline',
          label: 'Push Notifications',
          type: 'toggle',
          toggleValue: notifications,
          onToggle: setNotifications,
        },
        {
          id: 'dark-mode',
          icon: 'moon-outline',
          label: 'Dark Mode',
          type: 'toggle',
          toggleValue: darkMode,
          onToggle: handleDarkModeToggle,
        },
        {
          id: 'language',
          icon: 'language-outline',
          label: 'Language',
          value: 'English',
          type: 'navigation',
          onPress: () => console.log('Language'),
        },
      ],
    },
    {
      title: 'Shopping',
      items: [
        {
          id: 'orders',
          icon: 'receipt-outline',
          label: 'My Orders',
          type: 'navigation',
          onPress: () => navigation.navigate('OrdersList'),
        },
        {
          id: 'wishlist',
          icon: 'heart-outline',
          label: 'Wishlist',
          type: 'navigation',
          onPress: () => navigation.navigate('Wishlist'),
        },
        {
          id: 'payment',
          icon: 'card-outline',
          label: 'Payment Methods',
          type: 'navigation',
          onPress: () => navigation.navigate('PaymentMethods'),
        },
        {
          id: 'shipping',
          icon: 'location-outline',
          label: 'Shipping Addresses',
          type: 'navigation',
          onPress: () => console.log('Shipping'),
        },
      ],
    },
    {
      title: 'Support',
      items: [
        {
          id: 'help',
          icon: 'help-circle-outline',
          label: 'Help Center',
          type: 'navigation',
          onPress: () => navigation.navigate('HelpCenter'),
        },
        {
          id: 'contact',
          icon: 'chatbubble-ellipses-outline',
          label: 'Contact Support',
          type: 'navigation',
          onPress: () => navigation.navigate('ContactSupport'),
        },
        {
          id: 'about',
          icon: 'information-circle-outline',
          label: 'About',
          value: 'v1.0.0',
          type: 'navigation',
          onPress: () => console.log('About'),
        },
      ],
    },
  ];

  const renderSettingItem = (item: SettingItem) => {
    const isDisabled = item.id === 'upgrade' && isPremium;
    const isPremiumItem = item.id === 'upgrade';

    return (
      <TouchableOpacity
        key={item.id}
        style={styles.settingItemWrapper}
        activeOpacity={item.type === 'toggle' ? 1 : 0.7}
        onPress={() => {
          if (item.type !== 'toggle' && !isDisabled) {
            Haptics.trigger('impactLight');
            item.onPress?.();
          }
        }}
        disabled={isDisabled && item.type !== 'toggle'}
      >
        <View
          style={[
            styles.settingItem,
            isDark
              ? { backgroundColor: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.08)' }
              : { backgroundColor: colors.neutral.white, borderColor: colors.neutral[200] },
            isPremiumItem && !isPremium && styles.premiumItem,
            isDisabled && styles.settingItemDisabled,
          ]}
        >
          <View style={styles.settingLeft}>
            <View
              style={[
                styles.settingIconContainer,
                { backgroundColor: getIconBackground(item.id, isDark) },
              ]}
            >
              <Icon
                name={item.icon}
                size={22}
                color={getIconColor(item.id)}
              />
            </View>
            <View style={styles.settingTextContainer}>
              <Text
                style={[
                  styles.settingLabel,
                  isDark ? { color: colors.neutral.white } : { color: colors.neutral.black },
                ]}
              >
                {item.label}
              </Text>
              {item.value && (
                <Text
                  style={[
                    styles.settingValue,
                    isDark ? { color: colors.neutral[500] } : { color: colors.neutral[600] },
                  ]}
                >
                  {item.value}
                </Text>
              )}
            </View>
          </View>
          <View style={styles.settingRight}>
            {item.badge && (
              <View
                style={[
                  styles.badge,
                  { backgroundColor: item.badge === 'Active' ? '#10B981' : '#8B5CF6' },
                ]}
              >
                <Text style={styles.badgeText}>{item.badge}</Text>
              </View>
            )}
            {item.type === 'toggle' ? (
              <Switch
                value={item.toggleValue}
                onValueChange={(value) => {
                  Haptics.trigger('selection');
                  item.onToggle?.(value);
                }}
                trackColor={{
                  false: isDark ? 'rgba(255,255,255,0.1)' : colors.neutral[300],
                  true: '#3B82F6',
                }}
                thumbColor={colors.neutral.white}
                ios_backgroundColor={isDark ? 'rgba(255,255,255,0.1)' : colors.neutral[300]}
              />
            ) : (
              !isDisabled && (
                <Icon
                  name="chevron-forward"
                  size={20}
                  color={isDark ? colors.neutral[600] : colors.neutral[400]}
                />
              )
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const getIconBackground = (id: string, isDark: boolean) => {
    if (id === 'upgrade') return 'rgba(139, 92, 246, 0.15)';
    if (id === 'analytics') return 'rgba(59, 130, 246, 0.15)';
    return isDark ? 'rgba(255,255,255,0.05)' : 'rgba(59, 130, 246, 0.1)';
  };

  const getIconColor = (id: string) => {
    if (id === 'upgrade') return '#A78BFA';
    if (id === 'analytics') return '#60A5FA';
    return '#60A5FA';
  };

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: isDark ? '#0A0A0F' : '#F8FAFC' },
      ]}
    >
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Web3 Header */}
        <View style={styles.headerWrapper}>
          <View
            style={[
              styles.header,
              isDark
                ? { backgroundColor: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.08)' }
                : { backgroundColor: colors.neutral.white, borderColor: colors.neutral[200] },
            ]}
          >
            <TouchableOpacity
              style={styles.backButton}
              activeOpacity={0.7}
              onPress={() => {
                Haptics.trigger('impactLight');
                navigation.goBack();
              }}
            >
              <View
                style={[
                  styles.backButtonContainer,
                  isDark
                    ? { backgroundColor: 'rgba(255,255,255,0.05)' }
                    : { backgroundColor: colors.neutral[100] },
                ]}
              >
                <Icon
                  name="chevron-back"
                  size={24}
                  color={isDark ? colors.neutral.white : colors.neutral.black}
                />
              </View>
            </TouchableOpacity>
            <View style={styles.headerTitleContainer}>
              <Text
                style={[
                  styles.headerTitle,
                  isDark ? { color: colors.neutral.white } : { color: colors.neutral.black },
                ]}
              >
                Settings
              </Text>
              <Text
                style={[
                  styles.headerSubtitle,
                  isDark ? { color: colors.neutral[500] } : { color: colors.neutral[600] },
                ]}
              >
                Customize your experience
              </Text>
            </View>
            <View style={styles.headerPlaceholder} />
          </View>
        </View>

        {/* Content */}
        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentInner}
          showsVerticalScrollIndicator={false}
        >
          {settingSections.map((section) => (
            <View key={section.title} style={styles.section}>
              <Text
                style={[
                  styles.sectionTitle,
                  isDark ? { color: colors.neutral[400] } : { color: colors.neutral[600] },
                ]}
              >
                {section.title}
              </Text>
              {section.items.map(renderSettingItem)}
            </View>
          ))}

          {/* Web3 Logout Button */}
          <TouchableOpacity
            style={styles.logoutButtonWrapper}
            activeOpacity={0.85}
            onPress={handleLogout}
          >
            <View
              style={[
                styles.logoutButton,
                isDark
                  ? { backgroundColor: 'rgba(239, 68, 68, 0.1)', borderColor: 'rgba(239, 68, 68, 0.3)' }
                  : { backgroundColor: 'rgba(239, 68, 68, 0.05)', borderColor: 'rgba(239, 68, 68, 0.2)' },
              ]}
            >
              <View style={styles.logoutIconContainer}>
                <Icon name="log-out-outline" size={22} color={colors.error[500]} />
              </View>
              <Text style={[styles.logoutText, { color: colors.error[500] }]}>Logout</Text>
            </View>
          </TouchableOpacity>
        </ScrollView>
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
  // Binance-grade Header
  headerWrapper: {
    marginBottom: spacing[3],
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[4],
    marginHorizontal: spacing[4],
    marginTop: spacing[3],
    borderRadius: borderRadius.xl,
    borderWidth: 1,
  },
  backButton: {
    zIndex: 1,
  },
  backButtonContainer: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    ...typography.styles.h5,
    fontWeight: '700',
  },
  headerSubtitle: {
    ...typography.styles.caption,
    marginTop: 2,
  },
  headerPlaceholder: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  contentInner: {
    paddingBottom: spacing[8],
  },
  section: {
    marginTop: spacing[5],
  },
  sectionTitle: {
    ...typography.styles.caption,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    paddingHorizontal: spacing[4],
    marginBottom: spacing[2],
    color: colors.neutral[500],
  },
  // Crypto-grade Setting Items
  settingItemWrapper: {
    marginHorizontal: spacing[4],
    marginBottom: spacing[2],
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderRadius: borderRadius.xl,
    borderWidth: 1,
  },
  premiumItem: {
    borderColor: 'rgba(139, 92, 246, 0.3)',
  },
  settingItemDisabled: {
    opacity: 0.5,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIconContainer: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[3],
  },
  settingTextContainer: {
    flex: 1,
  },
  settingLabel: {
    ...typography.styles.body,
    fontWeight: '600',
  },
  settingValue: {
    ...typography.styles.bodySmall,
    marginTop: 2,
  },
  settingRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  badge: {
    paddingHorizontal: spacing[2],
    paddingVertical: 4,
    borderRadius: borderRadius.md,
  },
  badgeText: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    fontWeight: '700',
    fontSize: 11,
  },
  // Clean Logout Button
  logoutButtonWrapper: {
    marginHorizontal: spacing[4],
    marginTop: spacing[6],
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[3],
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    gap: spacing[2],
  },
  logoutIconContainer: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.lg,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: {
    ...typography.styles.body,
    fontWeight: '700',
  },
});

