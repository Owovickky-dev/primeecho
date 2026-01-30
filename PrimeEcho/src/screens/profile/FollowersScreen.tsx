/**
 * Followers Screen
 * Web3-inspired followers/following list with modern design
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    Image,
    ActivityIndicator,
    RefreshControl,
    useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import * as Haptics from 'react-native-haptic-feedback';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { userService, useUserStore, type FollowerUser } from '../../services';
import type { RootStackParamList } from '../../navigation/AppNavigator';

type FollowersScreenRouteProp = RouteProp<RootStackParamList, 'Followers'>;

type TabType = 'followers' | 'following';

export const FollowersScreen: React.FC = () => {
    const navigation = useNavigation();
    const route = useRoute<FollowersScreenRouteProp>();
    const { userId, initialTab = 'followers' } = route.params;

    const colorScheme = useColorScheme();
    const isDark = colorScheme === 'dark';
    const currentUser = useUserStore((s) => s.user);

    const [activeTab, setActiveTab] = useState<TabType>(initialTab);
    const [followers, setFollowers] = useState<FollowerUser[]>([]);
    const [following, setFollowing] = useState<FollowerUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [followingInProgress, setFollowingInProgress] = useState<Set<string>>(new Set());

    const fetchData = useCallback(async (showLoading = true) => {
        if (showLoading) setLoading(true);
        try {
            const [followersData, followingData] = await Promise.all([
                userService.getFollowers(userId),
                userService.getFollowing(userId),
            ]);
            setFollowers(followersData);
            setFollowing(followingData);
        } catch (error) {
            console.error('Error fetching followers:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [userId]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleRefresh = () => {
        setRefreshing(true);
        fetchData(false);
    };

    const handleTabChange = (tab: TabType) => {
        Haptics.trigger('selection');
        setActiveTab(tab);
    };

    const handleFollowToggle = async (user: FollowerUser) => {
        if (followingInProgress.has(user._id)) return;

        Haptics.trigger('impactLight');
        setFollowingInProgress((prev) => new Set(prev).add(user._id));

        try {
            if (user.isFollowing) {
                await userService.unfollowUser(user._id);
            } else {
                await userService.followUser(user._id);
            }
            // Update local state
            const updateList = (list: FollowerUser[]) =>
                list.map((u) =>
                    u._id === user._id ? { ...u, isFollowing: !u.isFollowing } : u
                );
            setFollowers(updateList);
            setFollowing(updateList);
        } catch (error) {
            console.error('Error toggling follow:', error);
        } finally {
            setFollowingInProgress((prev) => {
                const next = new Set(prev);
                next.delete(user._id);
                return next;
            });
        }
    };

    const handleMessage = (user: FollowerUser) => {
        Haptics.trigger('impactLight');
        // Navigate to chat with this user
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

    const handleUserPress = (user: FollowerUser) => {
        Haptics.trigger('impactLight');
        (navigation as any).navigate('FollowerDetail', { user });
    };

    const handleBack = () => {
        Haptics.trigger('impactLight');
        navigation.goBack();
    };

    const currentList = activeTab === 'followers' ? followers : following;

    const renderUserItem = ({ item }: { item: FollowerUser }) => {
        const isCurrentUser = item._id === currentUser?._id;
        const isFollowingInProgress = followingInProgress.has(item._id);

        return (
            <TouchableOpacity
                style={[
                    styles.userCard,
                    isDark ? styles.userCardDark : styles.userCardLight,
                ]}
                onPress={() => handleUserPress(item)}
                activeOpacity={0.7}
            >
                {/* Avatar with ring */}
                <View style={styles.avatarContainer}>
                    <View style={[styles.avatarRing, isDark ? styles.avatarRingDark : styles.avatarRingLight]}>
                        <View style={[styles.avatarInner, isDark ? styles.avatarInnerDark : styles.avatarInnerLight]}>
                            {item.avatar ? (
                                <Image source={{ uri: item.avatar }} style={styles.avatarImage} />
                            ) : (
                                <View style={[styles.avatarPlaceholder, isDark ? styles.avatarPlaceholderDark : styles.avatarPlaceholderLight]}>
                                    <Icon name="person" size={24} color={isDark ? colors.neutral[400] : colors.neutral[500]} />
                                </View>
                            )}
                        </View>
                    </View>
                </View>

                {/* User Info */}
                <View style={styles.userInfo}>
                    <View style={styles.nameRow}>
                        <Text
                            style={[styles.userName, isDark ? styles.userNameDark : styles.userNameLight]}
                            numberOfLines={1}
                        >
                            {`${item.firstName} ${item.lastName}`.trim() || item.username}
                        </Text>
                        {item.verified && (
                            <Icon name="checkmark-circle" size={16} color="#00D9FF" style={styles.verifiedIcon} />
                        )}
                    </View>
                    <Text style={[styles.userHandle, isDark ? styles.userHandleDark : styles.userHandleLight]} numberOfLines={1}>
                        @{item.username}
                    </Text>
                    {item.followsYou && !isCurrentUser && activeTab === 'following' && (
                        <View style={styles.followsYouBadge}>
                            <Text style={styles.followsYouText}>Follows you</Text>
                        </View>
                    )}
                </View>

                {/* Action Buttons */}
                <View style={styles.actionButtons}>
                    {/* Message Button */}
                    {!isCurrentUser && (
                        <TouchableOpacity
                            style={[styles.messageButton, isDark ? styles.messageButtonDark : styles.messageButtonLight]}
                            onPress={() => handleMessage(item)}
                            activeOpacity={0.7}
                        >
                            <Icon name="chatbubble-outline" size={18} color={isDark ? colors.neutral.white : colors.neutral.black} />
                        </TouchableOpacity>
                    )}

                    {/* Follow/Unfollow Button */}
                    {!isCurrentUser && (
                        <TouchableOpacity
                            style={[
                                styles.followButton,
                                item.isFollowing ? styles.followingButton : styles.notFollowingButton,
                            ]}
                            onPress={() => handleFollowToggle(item)}
                            activeOpacity={0.7}
                            disabled={isFollowingInProgress}
                        >
                            {isFollowingInProgress ? (
                                <ActivityIndicator size="small" color={colors.neutral.white} />
                            ) : (
                                <View style={[
                                    styles.followButtonInner,
                                    item.isFollowing ? styles.followButtonInnerFollowing : styles.followButtonInnerFollow,
                                ]}>
                                    <Text style={styles.followButtonText}>
                                        {item.isFollowing ? 'Following' : 'Follow'}
                                    </Text>
                                </View>
                            )}
                        </TouchableOpacity>
                    )}
                </View>
            </TouchableOpacity>
        );
    };

    const renderEmpty = () => (
        <View style={styles.emptyState}>
            <View style={[styles.emptyIcon, isDark ? styles.emptyIconDark : styles.emptyIconLight]}>
                <Icon
                    name={activeTab === 'followers' ? 'people-outline' : 'person-add-outline'}
                    size={48}
                    color={isDark ? colors.neutral[400] : colors.neutral[500]}
                />
            </View>
            <Text style={[styles.emptyTitle, isDark ? styles.emptyTitleDark : styles.emptyTitleLight]}>
                {activeTab === 'followers' ? 'No followers yet' : 'Not following anyone'}
            </Text>
            <Text style={[styles.emptySubtitle, isDark ? styles.emptySubtitleDark : styles.emptySubtitleLight]}>
                {activeTab === 'followers'
                    ? 'When people follow you, they\'ll appear here.'
                    : 'Start following people to see them here.'}
            </Text>
        </View>
    );

    return (
        <View style={[styles.container, isDark ? styles.containerDark : styles.containerLight]}>
            <SafeAreaView style={styles.safeArea} edges={['top']}>
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity style={styles.backButton} onPress={handleBack} activeOpacity={0.7}>
                        <Icon name="arrow-back" size={24} color={isDark ? colors.neutral.white : colors.neutral.black} />
                    </TouchableOpacity>
                    <Text style={[styles.headerTitle, isDark ? styles.headerTitleDark : styles.headerTitleLight]}>
                        {activeTab === 'followers' ? 'Followers' : 'Following'}
                    </Text>
                    <View style={styles.headerRight} />
                </View>

                {/* Tab Switcher */}
                <View style={[styles.tabContainer, isDark ? styles.tabContainerDark : styles.tabContainerLight]}>
                    <TouchableOpacity
                        style={[styles.tab, activeTab === 'followers' && styles.tabActive]}
                        onPress={() => handleTabChange('followers')}
                        activeOpacity={0.8}
                    >
                        {activeTab === 'followers' ? (
                            <View style={styles.tabActiveInner}>
                                <Text style={styles.tabTextActive}>Followers</Text>
                                <View style={styles.tabCount}>
                                    <Text style={styles.tabCountText}>{followers.length}</Text>
                                </View>
                            </View>
                        ) : (
                            <View style={styles.tabInactive}>
                                <Text style={[styles.tabText, isDark ? styles.tabTextDark : styles.tabTextLight]}>Followers</Text>
                                <View style={[styles.tabCountInactive, isDark ? styles.tabCountInactiveDark : styles.tabCountInactiveLight]}>
                                    <Text style={[styles.tabCountTextInactive, isDark ? styles.tabCountTextInactiveDark : styles.tabCountTextInactiveLight]}>
                                        {followers.length}
                                    </Text>
                                </View>
                            </View>
                        )}
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.tab, activeTab === 'following' && styles.tabActive]}
                        onPress={() => handleTabChange('following')}
                        activeOpacity={0.8}
                    >
                        {activeTab === 'following' ? (
                            <View style={styles.tabActiveInner}>
                                <Text style={styles.tabTextActive}>Following</Text>
                                <View style={styles.tabCount}>
                                    <Text style={styles.tabCountText}>{following.length}</Text>
                                </View>
                            </View>
                        ) : (
                            <View style={styles.tabInactive}>
                                <Text style={[styles.tabText, isDark ? styles.tabTextDark : styles.tabTextLight]}>Following</Text>
                                <View style={[styles.tabCountInactive, isDark ? styles.tabCountInactiveDark : styles.tabCountInactiveLight]}>
                                    <Text style={[styles.tabCountTextInactive, isDark ? styles.tabCountTextInactiveDark : styles.tabCountTextInactiveLight]}>
                                        {following.length}
                                    </Text>
                                </View>
                            </View>
                        )}
                    </TouchableOpacity>
                </View>

                {/* Content */}
                {loading ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="large" color="#00D9FF" />
                        <Text style={[styles.loadingText, isDark ? styles.loadingTextDark : styles.loadingTextLight]}>
                            Loading...
                        </Text>
                    </View>
                ) : (
                    <FlatList
                        data={currentList}
                        renderItem={renderUserItem}
                        keyExtractor={(item) => item._id}
                        contentContainerStyle={styles.listContent}
                        showsVerticalScrollIndicator={false}
                        ListEmptyComponent={renderEmpty}
                        refreshControl={
                            <RefreshControl
                                refreshing={refreshing}
                                onRefresh={handleRefresh}
                                tintColor="#00D9FF"
                                colors={['#00D9FF', '#8B5CF6']}
                            />
                        }
                    />
                )}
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
    headerRight: {
        width: 40,
    },
    tabContainer: {
        flexDirection: 'row',
        marginHorizontal: spacing[4],
        marginBottom: spacing[4],
        borderRadius: borderRadius.xl,
        padding: 4,
    },
    tabContainerLight: {
        backgroundColor: colors.neutral[100],
    },
    tabContainerDark: {
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
    },
    tab: {
        flex: 1,
        borderRadius: borderRadius.lg,
        overflow: 'hidden',
    },
    tabActive: {},
    tabActiveInner: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing[3],
        paddingHorizontal: spacing[3],
        gap: spacing[2],
        backgroundColor: '#00D9FF',
        borderRadius: borderRadius.lg,
    },
    tabInactive: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing[3],
        paddingHorizontal: spacing[3],
        gap: spacing[2],
    },
    tabText: {
        ...typography.styles.body,
        fontWeight: '600',
    },
    tabTextLight: {
        color: colors.neutral[600],
    },
    tabTextDark: {
        color: colors.neutral[400],
    },
    tabTextActive: {
        ...typography.styles.body,
        fontWeight: '700',
        color: colors.neutral.white,
    },
    tabCount: {
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        paddingHorizontal: spacing[2],
        paddingVertical: 2,
        borderRadius: borderRadius.full,
    },
    tabCountText: {
        ...typography.styles.caption,
        fontWeight: '700',
        color: colors.neutral.white,
        fontSize: 11,
    },
    tabCountInactive: {
        paddingHorizontal: spacing[2],
        paddingVertical: 2,
        borderRadius: borderRadius.full,
    },
    tabCountInactiveLight: {
        backgroundColor: colors.neutral[200],
    },
    tabCountInactiveDark: {
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
    },
    tabCountTextInactive: {
        ...typography.styles.caption,
        fontWeight: '600',
        fontSize: 11,
    },
    tabCountTextInactiveLight: {
        color: colors.neutral[600],
    },
    tabCountTextInactiveDark: {
        color: colors.neutral[400],
    },
    listContent: {
        paddingHorizontal: spacing[4],
        paddingBottom: spacing[8],
    },
    userCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing[3],
        marginBottom: spacing[2],
        borderRadius: borderRadius.xl,
        borderWidth: 1,
    },
    userCardLight: {
        backgroundColor: colors.neutral.white,
        borderColor: colors.neutral[200],
        ...shadows.sm,
    },
    userCardDark: {
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
        borderColor: 'rgba(255, 255, 255, 0.08)',
    },
    avatarContainer: {
        marginRight: spacing[3],
    },
    avatarRing: {
        width: 54,
        height: 54,
        borderRadius: 27,
        padding: 2,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
    },
    avatarRingLight: {
        borderColor: '#00D9FF',
    },
    avatarRingDark: {
        borderColor: 'rgba(0, 217, 255, 0.6)',
    },
    avatarInner: {
        width: 50,
        height: 50,
        borderRadius: 25,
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
    avatarImage: {
        width: 50,
        height: 50,
        borderRadius: 25,
    },
    avatarPlaceholder: {
        width: 50,
        height: 50,
        borderRadius: 25,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarPlaceholderLight: {
        backgroundColor: colors.neutral[200],
    },
    avatarPlaceholderDark: {
        backgroundColor: colors.neutral[700],
    },
    userInfo: {
        flex: 1,
    },
    nameRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    userName: {
        ...typography.styles.body,
        fontWeight: '700',
    },
    userNameLight: {
        color: colors.neutral.black,
    },
    userNameDark: {
        color: colors.neutral.white,
    },
    verifiedIcon: {
        marginLeft: 4,
    },
    userHandle: {
        ...typography.styles.caption,
        marginTop: 2,
    },
    userHandleLight: {
        color: colors.neutral[500],
    },
    userHandleDark: {
        color: colors.neutral[400],
    },
    followsYouBadge: {
        backgroundColor: 'rgba(0, 217, 255, 0.1)',
        paddingHorizontal: spacing[2],
        paddingVertical: 2,
        borderRadius: borderRadius.sm,
        marginTop: spacing[1],
        alignSelf: 'flex-start',
    },
    followsYouText: {
        ...typography.styles.caption,
        fontSize: 10,
        color: '#00D9FF',
        fontWeight: '600',
    },
    actionButtons: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[2],
    },
    messageButton: {
        width: 36,
        height: 36,
        borderRadius: borderRadius.lg,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
    },
    messageButtonLight: {
        backgroundColor: colors.neutral[100],
        borderColor: colors.neutral[200],
    },
    messageButtonDark: {
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
        borderColor: 'rgba(255, 255, 255, 0.1)',
    },
    followButton: {
        borderRadius: borderRadius.lg,
        overflow: 'hidden',
        minWidth: 80,
    },
    notFollowingButton: {},
    followingButton: {},
    followButtonInner: {
        paddingHorizontal: spacing[3],
        paddingVertical: spacing[2],
        alignItems: 'center',
        justifyContent: 'center',
    },
    followButtonInnerFollow: {
        backgroundColor: '#00D9FF',
    },
    followButtonInnerFollowing: {
        backgroundColor: '#374151',
    },
    followButtonText: {
        ...typography.styles.caption,
        fontWeight: '700',
        color: colors.neutral.white,
    },
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing[3],
    },
    loadingText: {
        ...typography.styles.body,
    },
    loadingTextLight: {
        color: colors.neutral[600],
    },
    loadingTextDark: {
        color: colors.neutral[400],
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing[16],
        paddingHorizontal: spacing[6],
    },
    emptyIcon: {
        width: 100,
        height: 100,
        borderRadius: 50,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing[4],
    },
    emptyIconLight: {
        backgroundColor: colors.neutral[100],
    },
    emptyIconDark: {
        backgroundColor: 'rgba(255, 255, 255, 0.05)',
    },
    emptyTitle: {
        ...typography.styles.h5,
        fontWeight: '700',
        marginBottom: spacing[2],
        textAlign: 'center',
    },
    emptyTitleLight: {
        color: colors.neutral.black,
    },
    emptyTitleDark: {
        color: colors.neutral.white,
    },
    emptySubtitle: {
        ...typography.styles.body,
        textAlign: 'center',
    },
    emptySubtitleLight: {
        color: colors.neutral[600],
    },
    emptySubtitleDark: {
        color: colors.neutral[400],
    },
});
