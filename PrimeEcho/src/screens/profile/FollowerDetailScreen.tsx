/**
 * Follower Detail Screen
 * Web3-inspired profile screen showing detailed user information
 */

import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Image,
    ActivityIndicator,
    useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { LinearGradient } from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/Ionicons';
import * as Haptics from 'react-native-haptic-feedback';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { userService, useUserStore, type FollowerUser } from '../../services';
import type { RootStackParamList } from '../../navigation/AppNavigator';

type FollowerDetailRouteProp = RouteProp<RootStackParamList, 'FollowerDetail'>;

export const FollowerDetailScreen: React.FC = () => {
    const navigation = useNavigation();
    const route = useRoute<FollowerDetailRouteProp>();
    const { user } = route.params;

    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const currentUser = useUserStore((s) => s.user);

    const [isFollowing, setIsFollowing] = useState(user.isFollowing);
    const [followLoading, setFollowLoading] = useState(false);
    const [followerCount, setFollowerCount] = useState(user.followerCount);

    const isCurrentUser = user._id === currentUser?._id;

    const handleBack = () => {
        Haptics.trigger('impactLight');
        navigation.goBack();
    };

    const handleFollowToggle = async () => {
        if (followLoading) return;

        Haptics.trigger('impactLight');
        setFollowLoading(true);

        try {
            if (isFollowing) {
                await userService.unfollowUser(user._id);
                setIsFollowing(false);
                setFollowerCount((prev) => Math.max(0, prev - 1));
            } else {
                await userService.followUser(user._id);
                setIsFollowing(true);
                setFollowerCount((prev) => prev + 1);
            }
        } catch (error) {
            console.error('Error toggling follow:', error);
        } finally {
            setFollowLoading(false);
        }
    };

    const handleMessage = () => {
        Haptics.trigger('impactLight');
        (navigation as any).navigate('Chat', {
            thread: {
                id: user._id,
                name: `${user.firstName} ${user.lastName}`.trim() || user.username,
                avatar: user.avatar,
                verified: user.verified,
                lastMessage: '',
                time: '',
                unreadCount: 0,
                isOnline: false,
            },
        });
    };

    const handleViewProfile = () => {
        Haptics.trigger('impactLight');
        (navigation as any).navigate('CreatorDetail', {
            creator: {
                id: user._id,
                name: `${user.firstName} ${user.lastName}`.trim() || user.username,
                avatar: user.avatar,
                verified: user.verified,
                followers: followerCount,
            },
        });
    };

    return (
        <View style={[styles.container, isDark ? styles.containerDark : styles.containerLight]}>
            <SafeAreaView style={styles.safeArea} edges={['top']}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity style={styles.backButton} onPress={handleBack} activeOpacity={0.7}>
                        <Icon name="arrow-back" size={24} color={isDark ? colors.neutral.white : colors.neutral.black} />
                    </TouchableOpacity>
                    <Text style={[styles.headerTitle, isDark ? styles.headerTitleDark : styles.headerTitleLight]}>
                        Profile
                    </Text>
                    <TouchableOpacity style={styles.moreButton} activeOpacity={0.7}>
                        <Icon name="ellipsis-horizontal" size={24} color={isDark ? colors.neutral.white : colors.neutral.black} />
                    </TouchableOpacity>
                </View>

                <ScrollView
                    style={styles.content}
                    contentContainerStyle={styles.contentInner}
                    showsVerticalScrollIndicator={false}
                >
                    {/* Profile Hero */}
                    <View style={styles.profileHero}>
                        {/* Avatar with Large Gradient Ring */}
                        <View style={styles.avatarSection}>
                            <LinearGradient
                                colors={['#00D9FF', '#8B5CF6', '#EC4899']}
                                style={styles.avatarGradientLarge}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                            >
                                <View style={[styles.avatarInnerLarge, isDark ? styles.avatarInnerDark : styles.avatarInnerLight]}>
                                    {user.avatar ? (
                                        <Image source={{ uri: user.avatar }} style={styles.avatarImageLarge} />
                                    ) : (
                                        <View style={[styles.avatarPlaceholderLarge, isDark ? styles.avatarPlaceholderDark : styles.avatarPlaceholderLight]}>
                                            <Icon name="person" size={48} color={isDark ? colors.neutral[400] : colors.neutral[500]} />
                                        </View>
                                    )}
                                </View>
                            </LinearGradient>
                        </View>

                        {/* Name and Username */}
                        <View style={styles.nameSection}>
                            <View style={styles.nameRow}>
                                <Text style={[styles.displayName, isDark ? styles.displayNameDark : styles.displayNameLight]}>
                                    {`${user.firstName} ${user.lastName}`.trim() || user.username}
                                </Text>
                                {user.verified && (
                                    <Icon name="checkmark-circle" size={20} color="#00D9FF" style={styles.verifiedBadge} />
                                )}
                            </View>
                            <Text style={[styles.username, isDark ? styles.usernameDark : styles.usernameLight]}>
                                @{user.username}
                            </Text>
                        </View>

                        {/* Follows You Badge */}
                        {user.followsYou && !isCurrentUser && (
                            <View style={styles.followsYouContainer}>
                                <LinearGradient
                                    colors={['rgba(0, 217, 255, 0.15)', 'rgba(139, 92, 246, 0.15)']}
                                    style={styles.followsYouBadge}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 0 }}
                                >
                                    <Icon name="people" size={14} color="#00D9FF" />
                                    <Text style={styles.followsYouText}>Follows you</Text>
                                </LinearGradient>
                            </View>
                        )}

                        {/* Bio */}
                        {user.bio && (
                            <View style={styles.bioSection}>
                                <Text style={[styles.bioText, isDark ? styles.bioTextDark : styles.bioTextLight]}>
                                    {user.bio}
                                </Text>
                            </View>
                        )}

                        {/* Stats Card */}
                        <View style={[styles.statsCard, isDark ? styles.statsCardDark : styles.statsCardLight]}>
                            <View style={styles.statItem}>
                                <Text style={[styles.statNumber, isDark ? styles.statNumberDark : styles.statNumberLight]}>
                                    {followerCount.toLocaleString()}
                                </Text>
                                <Text style={[styles.statLabel, isDark ? styles.statLabelDark : styles.statLabelLight]}>
                                    Followers
                                </Text>
                            </View>
                            <View style={[styles.statDivider, isDark ? styles.statDividerDark : styles.statDividerLight]} />
                            <View style={styles.statItem}>
                                <Text style={[styles.statNumber, isDark ? styles.statNumberDark : styles.statNumberLight]}>
                                    {isFollowing ? 'Yes' : 'No'}
                                </Text>
                                <Text style={[styles.statLabel, isDark ? styles.statLabelDark : styles.statLabelLight]}>
                                    Following
                                </Text>
                            </View>
                        </View>

                        {/* Action Buttons */}
                        {!isCurrentUser && (
                            <View style={styles.actionButtons}>
                                {/* Follow/Unfollow Button */}
                                <TouchableOpacity
                                    style={styles.primaryButton}
                                    onPress={handleFollowToggle}
                                    activeOpacity={0.8}
                                    disabled={followLoading}
                                >
                                    {followLoading ? (
                                        <View style={styles.loadingButton}>
                                            <ActivityIndicator size="small" color={colors.neutral.white} />
                                        </View>
                                    ) : (
                                        <LinearGradient
                                            colors={isFollowing ? ['#374151', '#1F2937'] : ['#00D9FF', '#8B5CF6']}
                                            style={styles.primaryButtonGradient}
                                            start={{ x: 0, y: 0 }}
                                            end={{ x: 1, y: 1 }}
                                        >
                                            <Icon
                                                name={isFollowing ? 'checkmark' : 'person-add-outline'}
                                                size={18}
                                                color={colors.neutral.white}
                                            />
                                            <Text style={styles.primaryButtonText}>
                                                {isFollowing ? 'Following' : 'Follow'}
                                            </Text>
                                        </LinearGradient>
                                    )}
                                </TouchableOpacity>

                                {/* Message Button */}
                                <TouchableOpacity
                                    style={[styles.secondaryButton, isDark ? styles.secondaryButtonDark : styles.secondaryButtonLight]}
                                    onPress={handleMessage}
                                    activeOpacity={0.8}
                                >
                                    <Icon
                                        name="chatbubble-outline"
                                        size={18}
                                        color={isDark ? colors.neutral.white : colors.neutral.black}
                                    />
                                    <Text style={[styles.secondaryButtonText, isDark ? styles.secondaryButtonTextDark : styles.secondaryButtonTextLight]}>
                                        Message
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        )}

                        {/* View Full Profile Link */}
                        <TouchableOpacity
                            style={styles.viewProfileLink}
                            onPress={handleViewProfile}
                            activeOpacity={0.7}
                        >
                            <Text style={styles.viewProfileText}>View Full Profile</Text>
                            <Icon name="arrow-forward" size={16} color="#00D9FF" />
                        </TouchableOpacity>
                    </View>

                    {/* Info Cards */}
                    <View style={styles.infoSection}>
                        <Text style={[styles.sectionTitle, isDark ? styles.sectionTitleDark : styles.sectionTitleLight]}>
                            About
                        </Text>

                        {/* Username Card */}
                        <View style={[styles.infoCard, isDark ? styles.infoCardDark : styles.infoCardLight]}>
                            <View style={[styles.infoIconContainer, { backgroundColor: 'rgba(0, 217, 255, 0.1)' }]}>
                                <Icon name="at" size={20} color="#00D9FF" />
                            </View>
                            <View style={styles.infoContent}>
                                <Text style={[styles.infoLabel, isDark ? styles.infoLabelDark : styles.infoLabelLight]}>
                                    Username
                                </Text>
                                <Text style={[styles.infoValue, isDark ? styles.infoValueDark : styles.infoValueLight]}>
                                    @{user.username}
                                </Text>
                            </View>
                        </View>

                        {/* Name Card */}
                        <View style={[styles.infoCard, isDark ? styles.infoCardDark : styles.infoCardLight]}>
                            <View style={[styles.infoIconContainer, { backgroundColor: 'rgba(139, 92, 246, 0.1)' }]}>
                                <Icon name="person-outline" size={20} color="#8B5CF6" />
                            </View>
                            <View style={styles.infoContent}>
                                <Text style={[styles.infoLabel, isDark ? styles.infoLabelDark : styles.infoLabelLight]}>
                                    Full Name
                                </Text>
                                <Text style={[styles.infoValue, isDark ? styles.infoValueDark : styles.infoValueLight]}>
                                    {`${user.firstName} ${user.lastName}`.trim() || 'Not provided'}
                                </Text>
                            </View>
                        </View>

                        {/* Verification Status */}
                        <View style={[styles.infoCard, isDark ? styles.infoCardDark : styles.infoCardLight]}>
                            <View style={[styles.infoIconContainer, { backgroundColor: user.verified ? 'rgba(16, 185, 129, 0.1)' : 'rgba(156, 163, 175, 0.1)' }]}>
                                <Icon
                                    name={user.verified ? 'shield-checkmark' : 'shield-outline'}
                                    size={20}
                                    color={user.verified ? '#10B981' : colors.neutral[500]}
                                />
                            </View>
                            <View style={styles.infoContent}>
                                <Text style={[styles.infoLabel, isDark ? styles.infoLabelDark : styles.infoLabelLight]}>
                                    Verification
                                </Text>
                                <Text style={[styles.infoValue, isDark ? styles.infoValueDark : styles.infoValueLight]}>
                                    {user.verified ? 'Verified Account' : 'Not Verified'}
                                </Text>
                            </View>
                            {user.verified && (
                                <Icon name="checkmark-circle" size={20} color="#10B981" />
                            )}
                        </View>

                        {/* Followers Card */}
                        <View style={[styles.infoCard, isDark ? styles.infoCardDark : styles.infoCardLight]}>
                            <View style={[styles.infoIconContainer, { backgroundColor: 'rgba(236, 72, 153, 0.1)' }]}>
                                <Icon name="people-outline" size={20} color="#EC4899" />
                            </View>
                            <View style={styles.infoContent}>
                                <Text style={[styles.infoLabel, isDark ? styles.infoLabelDark : styles.infoLabelLight]}>
                                    Followers
                                </Text>
                                <Text style={[styles.infoValue, isDark ? styles.infoValueDark : styles.infoValueLight]}>
                                    {followerCount.toLocaleString()} followers
                                </Text>
                            </View>
                        </View>
                    </View>
                </ScrollView>
            </SafeAreaView>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    containerLight: {
        backgroundColor: '#F8FAFC',
    },
    containerDark: {
        backgroundColor: '#0A0A0F',
    },
    safeArea: {
        flex: 1,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing[4],
        paddingVertical: spacing[3],
    },
    backButton: {
        width: 40,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: {
        ...typography.styles.h5,
        fontWeight: '700',
    },
    headerTitleLight: {
        color: colors.neutral.black,
    },
    headerTitleDark: {
        color: colors.neutral.white,
    },
    moreButton: {
        width: 40,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    content: {
        flex: 1,
    },
    contentInner: {
        paddingBottom: spacing[8],
    },
    profileHero: {
        alignItems: 'center',
        paddingTop: spacing[4],
        paddingHorizontal: spacing[4],
    },
    avatarSection: {
        marginBottom: spacing[4],
    },
    avatarGradientLarge: {
        width: 124,
        height: 124,
        borderRadius: 62,
        padding: 4,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarInnerLarge: {
        width: 116,
        height: 116,
        borderRadius: 58,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarInnerLight: {
        backgroundColor: colors.neutral[100],
    },
    avatarInnerDark: {
        backgroundColor: colors.neutral[800],
    },
    avatarImageLarge: {
        width: 116,
        height: 116,
        borderRadius: 58,
    },
    avatarPlaceholderLarge: {
        width: 116,
        height: 116,
        borderRadius: 58,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarPlaceholderLight: {
        backgroundColor: colors.neutral[200],
    },
    avatarPlaceholderDark: {
        backgroundColor: colors.neutral[700],
    },
    nameSection: {
        alignItems: 'center',
        marginBottom: spacing[2],
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    displayName: {
        ...typography.styles.h4,
        fontWeight: '800',
    },
    displayNameLight: {
        color: colors.neutral.black,
    },
    displayNameDark: {
        color: colors.neutral.white,
    },
    verifiedBadge: {
        marginLeft: 6,
    },
    username: {
        ...typography.styles.body,
        marginTop: spacing[1],
    },
    usernameLight: {
        color: colors.neutral[500],
    },
    usernameDark: {
        color: colors.neutral[400],
    },
    followsYouContainer: {
        marginTop: spacing[2],
        marginBottom: spacing[3],
    },
    followsYouBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing[3],
        paddingVertical: spacing[1],
        borderRadius: borderRadius.full,
        gap: spacing[1],
    },
    followsYouText: {
        ...typography.styles.caption,
        fontWeight: '600',
        color: '#00D9FF',
    },
    bioSection: {
        marginVertical: spacing[3],
        paddingHorizontal: spacing[4],
    },
    bioText: {
        ...typography.styles.body,
        textAlign: 'center',
        lineHeight: 22,
    },
    bioTextLight: {
        color: colors.neutral[700],
    },
    bioTextDark: {
        color: colors.neutral[300],
    },
    statsCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing[4],
        paddingHorizontal: spacing[6],
        marginVertical: spacing[3],
        borderRadius: borderRadius.xl,
        borderWidth: 1,
    },
    statsCardLight: {
        backgroundColor: colors.neutral.white,
        borderColor: colors.neutral[200],
        ...shadows.sm,
    },
    statsCardDark: {
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
        borderColor: 'rgba(255, 255, 255, 0.08)',
    },
    statItem: {
        alignItems: 'center',
        paddingHorizontal: spacing[4],
    },
    statNumber: {
        ...typography.styles.h5,
        fontWeight: '800',
    },
    statNumberLight: {
        color: colors.neutral.black,
    },
    statNumberDark: {
        color: colors.neutral.white,
    },
    statLabel: {
        ...typography.styles.caption,
        marginTop: 2,
    },
    statLabelLight: {
        color: colors.neutral[500],
    },
    statLabelDark: {
        color: colors.neutral[400],
    },
    statDivider: {
        width: 1,
        height: 40,
    },
    statDividerLight: {
        backgroundColor: colors.neutral[200],
    },
    statDividerDark: {
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
    },
    actionButtons: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[3],
        marginTop: spacing[3],
        width: '100%',
        paddingHorizontal: spacing[2],
    },
    primaryButton: {
        flex: 1,
        borderRadius: borderRadius.xl,
        overflow: 'hidden',
    },
    primaryButtonGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing[3],
        gap: spacing[2],
    },
    loadingButton: {
        paddingVertical: spacing[3],
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.neutral[600],
        borderRadius: borderRadius.xl,
    },
    primaryButtonText: {
        ...typography.styles.body,
        fontWeight: '700',
        color: colors.neutral.white,
    },
    secondaryButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing[3],
        borderRadius: borderRadius.xl,
        borderWidth: 1,
        gap: spacing[2],
    },
    secondaryButtonLight: {
        backgroundColor: colors.neutral.white,
        borderColor: colors.neutral[200],
    },
    secondaryButtonDark: {
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderColor: 'rgba(255, 255, 255, 0.1)',
    },
    secondaryButtonText: {
        ...typography.styles.body,
        fontWeight: '700',
    },
    secondaryButtonTextLight: {
        color: colors.neutral.black,
    },
    secondaryButtonTextDark: {
        color: colors.neutral.white,
    },
    viewProfileLink: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing[4],
        gap: spacing[1],
    },
    viewProfileText: {
        ...typography.styles.body,
        fontWeight: '600',
        color: '#00D9FF',
    },
    infoSection: {
        marginTop: spacing[6],
        paddingHorizontal: spacing[4],
    },
    sectionTitle: {
        ...typography.styles.h6,
        fontWeight: '700',
        marginBottom: spacing[3],
    },
    sectionTitleLight: {
        color: colors.neutral.black,
    },
    sectionTitleDark: {
        color: colors.neutral.white,
    },
    infoCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing[4],
        marginBottom: spacing[2],
        borderRadius: borderRadius.xl,
        borderWidth: 1,
    },
    infoCardLight: {
        backgroundColor: colors.neutral.white,
        borderColor: colors.neutral[200],
        ...shadows.sm,
    },
    infoCardDark: {
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
        borderColor: 'rgba(255, 255, 255, 0.08)',
    },
    infoIconContainer: {
        width: 44,
        height: 44,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: spacing[3],
    },
    infoContent: {
        flex: 1,
    },
    infoLabel: {
        ...typography.styles.caption,
        marginBottom: 2,
    },
    infoLabelLight: {
        color: colors.neutral[500],
    },
    infoLabelDark: {
        color: colors.neutral[400],
    },
    infoValue: {
        ...typography.styles.body,
        fontWeight: '600',
    },
    infoValueLight: {
        color: colors.neutral.black,
    },
    infoValueDark: {
        color: colors.neutral.white,
    },
});
