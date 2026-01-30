/**
 * Inbox Screen - Chat/Message center
 * Modern chat interface with message threads
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Animated,
  useColorScheme,
  ActivityIndicator,
  Image,
} from 'react-native';
import { LinearGradient } from 'react-native-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import * as Haptics from 'react-native-haptic-feedback';
import { chatService, storyService, useUserStore, type ChatThread, type StoryGroup, type Story } from '../../services';
import { CreateStoryModal } from './CreateStoryModal';




export const InboxScreen: React.FC = () => {
  const navigation = useNavigation();
  const colorScheme = useColorScheme();
  const isLightMode = colorScheme === 'light';
  const [searchQuery, setSearchQuery] = useState('');
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [storyGroups, setStoryGroups] = useState<StoryGroup[]>([]);
  const [myStoryGroup, setMyStoryGroup] = useState<StoryGroup | null>(null);
  const [storiesLoading, setStoriesLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [createStoryVisible, setCreateStoryVisible] = useState(false);
  const currentUser = useUserStore((s) => s.user);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  // Fetch chats from API (with caching)
  const fetchChats = async (forceRefresh: boolean = false) => {
    try {
      // Only show loading if forcing refresh or no existing threads
      if (forceRefresh || threads.length === 0) {
        setIsLoading(true);
      }
      
      const chats = await chatService.getAllChats();
      // Map API response to ChatThread format
      const formattedThreads: ChatThread[] = chats.map((chat: any, index: number) => {
        // Extract user name from nested user object
        const userName = chat.user 
          ? `${chat.user.firstName || ''} ${chat.user.lastName || ''}`.trim() || 'Unknown'
          : chat.name || chat.participantName || 'Unknown';
        
        // Extract last message content from nested lastMessage object
        let lastMessageContent = '';
        if (typeof chat.lastMessage === 'string') {
          lastMessageContent = chat.lastMessage;
        } else if (chat.lastMessage && typeof chat.lastMessage === 'object') {
          lastMessageContent = chat.lastMessage.content || '';
        }
        
        // Extract timestamp from nested lastMessage object
        const lastMessageTime = chat.lastMessage?.createdAt || chat.lastMessageTime || chat.updatedAt;
        
        // Extract avatar from sender or user object
        const avatar = chat.lastMessage?.sender?.avatar || chat.user?.avatar || chat.avatar;
        
        return {
          id: chat.chatId || chat.id || chat.threadId || chat._id || `chat-${index}-${Date.now()}`,
          name: userName,
          lastMessage: typeof lastMessageContent === 'string' ? lastMessageContent : String(lastMessageContent || ''),
          time: lastMessageTime ? formatTime(lastMessageTime) : '',
          unreadCount: chat.unreadCount || 0,
          avatar: avatar,
          isOnline: chat.isOnline || false,
          verified: chat.verified || false,
          hasStory: chat.hasStory || false,
          storyViewed: chat.storyViewed || false,
          lastSeen: chat.lastSeen,
        };
      });
      setThreads(formattedThreads);
    } catch (error: any) {
      console.error('Error fetching chats:', error);
      // Fallback to empty array if API fails
      setThreads([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Format timestamp to relative time
  const formatTime = (timestamp: string): string => {
    try {
      const date = new Date(timestamp);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      
      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins} mins`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours} hours`;
      const diffDays = Math.floor(diffHours / 24);
      return `${diffDays} days`;
    } catch (e) {
      return '';
    }
  };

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

  const myId = currentUser?._id ?? (currentUser as any)?.id ?? '';

  // Fetch my story + stories from users I'm following; "My story" first, then Following
  const fetchStories = useCallback(async () => {
    setStoriesLoading(true);
    try {
      const followingList = await storyService.getStoriesFollowing();
      const myStories = myId ? await storyService.getStoriesByUserId(myId) : [];
      if (currentUser && myId) {
        setMyStoryGroup({
          creatorId: myId,
          creatorName: 'Your story',
          creatorAvatar: currentUser.avatar,
          stories: myStories,
        });
      } else {
        setMyStoryGroup(null);
      }
      const byCreator = new Map<string, Story[]>();
      for (const s of followingList) {
        const cid = (s.creatorId || (s.creator && s.creator.id) || s._id || '') as string;
        const key = cid || 'unknown';
        if (!byCreator.has(key)) byCreator.set(key, []);
        byCreator.get(key)!.push(s);
      }
      const groups: StoryGroup[] = [];
      byCreator.forEach((stories, creatorId) => {
        const first = stories[0];
        const creator = first.creator;
        const creatorName = (creator && creator.name) ? creator.name : (creatorId === 'unknown' ? 'Someone' : 'User');
        const creatorAvatar = (creator && creator.avatar) ? creator.avatar : (first.mediaUrl || undefined);
        groups.push({ creatorId, creatorName, creatorAvatar, stories });
      });
      setStoryGroups(groups);
    } catch (_e) {
      setStoryGroups([]);
      setMyStoryGroup(null);
    } finally {
      setStoriesLoading(false);
    }
  }, [myId, currentUser?.firstName, currentUser?.lastName, currentUser?.avatar]);

  // Fetch chats and stories when screen is focused
  useFocusEffect(
    React.useCallback(() => {
      fetchChats();
      fetchStories();
    }, [fetchStories])
  );

  const handleThreadSelect = (thread: ChatThread) => {
    Haptics.trigger('impactLight');
    // @ts-ignore - Will add route
    navigation.navigate('Chat', { thread });
  };

  const allStoryGroupsForViewer: StoryGroup[] = myStoryGroup ? [myStoryGroup, ...storyGroups] : storyGroups;

  const openStoryViewer = (groupIndex: number) => {
    Haptics.trigger('impactLight');
    (navigation as any).navigate('StoryViewer', {
      storyGroups: allStoryGroupsForViewer,
      initialGroupIndex: groupIndex,
    });
  };

  const openCreateStory = () => {
    Haptics.trigger('impactLight');
    setCreateStoryVisible(true);
  };

  const handleYourStoryPress = () => {
    if (myStoryGroup && myStoryGroup.stories.length > 0) {
      openStoryViewer(0);
    } else {
      openCreateStory();
    }
  };

  return (
    <View style={[styles.container, isLightMode ? styles.containerLight : styles.containerDark]}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Header */}
        <View style={[styles.mainHeader, isLightMode ? styles.mainHeaderLight : styles.mainHeaderDark]}>
          <Text style={[styles.mainHeaderTitle, isLightMode && styles.mainHeaderTitleLight]}>Messages</Text>
          <TouchableOpacity style={styles.composeButton} activeOpacity={0.7}>
            <View style={styles.composeButtonIcon}>
              <Icon name="create-outline" size={24} color={colors.neutral.white} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <Animated.View
          style={[
            styles.searchContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={[styles.searchBar, isLightMode && styles.searchBarLight]}>
            <Icon name="search-outline" size={20} color={isLightMode ? colors.light.textSecondary : colors.neutral[400]} />
            <TextInput
              style={[styles.searchInput, isLightMode && styles.searchInputLight]}
              placeholder="Search"
              placeholderTextColor={isLightMode ? colors.light.textSecondary : colors.neutral[400]}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
          <TouchableOpacity style={styles.filterButton} activeOpacity={0.7}>
            <Icon name="options-outline" size={24} color={isLightMode ? colors.light.text : colors.neutral.black} />
          </TouchableOpacity>
        </Animated.View>

        {/* Stories - My story first, then Following */}
        <Animated.View
          style={[
            styles.storiesSection,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <Text style={[styles.storiesSectionTitle, isLightMode && styles.storiesSectionTitleLight]}>
            Stories
          </Text>
          {storiesLoading ? (
            <View style={styles.storiesRow}>
              <ActivityIndicator size="small" color={colors.primary[500]} />
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.storiesScrollContent}
            >
              {/* Add story - opens create story modal */}
              <TouchableOpacity
                style={styles.storyItem}
                onPress={openCreateStory}
                activeOpacity={0.8}
              >
                <View style={[styles.storyAvatarRing, styles.addStoryRing]}>
                  <View style={[styles.storyAvatarInner, isLightMode ? styles.storyAvatarInnerLight : styles.storyAvatarInnerDark, styles.addStoryInner]}>
                    <Icon name="add" size={32} color={isLightMode ? colors.neutral[600] : colors.neutral[400]} />
                  </View>
                </View>
                <Text style={[styles.storyItemName, isLightMode && styles.storyItemNameLight]} numberOfLines={1}>
                  Add story
                </Text>
              </TouchableOpacity>

              {/* Your story (tap to add when empty, tap to view when has stories) */}
              {myStoryGroup && (
                <TouchableOpacity
                  style={styles.storyItem}
                  onPress={handleYourStoryPress}
                  activeOpacity={0.8}
                >
                  <View style={styles.storyAvatarRing}>
                    <LinearGradient
                      colors={myStoryGroup.stories.length > 0 ? [colors.secondary[500], colors.primary[500], '#C44569'] : [colors.neutral[400], colors.neutral[500]]}
                      style={styles.storyAvatarGradient}
                      start={{ x: 0, y: 1 }}
                      end={{ x: 1, y: 0 }}
                    >
                      <View style={[styles.storyAvatarInner, isLightMode ? styles.storyAvatarInnerLight : styles.storyAvatarInnerDark]}>
                        {myStoryGroup.creatorAvatar ? (
                          <Image source={{ uri: myStoryGroup.creatorAvatar }} style={styles.storyThumb} />
                        ) : (
                          <View style={styles.storyThumbPlaceholder}>
                            <Icon name="person" size={28} color={isLightMode ? colors.neutral[600] : colors.neutral[400]} />
                          </View>
                        )}
                        {myStoryGroup.stories.length === 0 && (
                          <View style={styles.addBadge}>
                            <Icon name="add" size={20} color={colors.neutral.white} style={{ alignSelf: 'center' }} />
                          </View>
                        )}
                      </View>
                    </LinearGradient>
                  </View>
                  <Text style={[styles.storyItemName, isLightMode && styles.storyItemNameLight]} numberOfLines={1}>
                    {myStoryGroup.creatorName}
                  </Text>
                </TouchableOpacity>
              )}

              {storyGroups.map((group, index) => (
                <TouchableOpacity
                  key={group.creatorId}
                  style={styles.storyItem}
                  onPress={() => openStoryViewer(myStoryGroup ? index + 1 : index)}
                  activeOpacity={0.8}
                >
                  <View style={styles.storyAvatarRing}>
                    <LinearGradient
                      colors={[colors.secondary[500], colors.primary[500], '#C44569']}
                      style={styles.storyAvatarGradient}
                      start={{ x: 0, y: 1 }}
                      end={{ x: 1, y: 0 }}
                    >
                      <View style={[styles.storyAvatarInner, isLightMode ? styles.storyAvatarInnerLight : styles.storyAvatarInnerDark]}>
                        {group.creatorAvatar ? (
                          <Image source={{ uri: group.creatorAvatar }} style={styles.storyThumb} />
                        ) : (
                          <View style={styles.storyThumbPlaceholder}>
                            <Icon name="person" size={28} color={isLightMode ? colors.neutral[600] : colors.neutral[400]} />
                          </View>
                        )}
                      </View>
                    </LinearGradient>
                  </View>
                  <Text style={[styles.storyItemName, isLightMode && styles.storyItemNameLight]} numberOfLines={1}>
                    {group.creatorName}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </Animated.View>

        <CreateStoryModal
          visible={createStoryVisible}
          onClose={() => setCreateStoryVisible(false)}
          onSuccess={fetchStories}
        />

        {/* Messages Header */}
        <Animated.View
          style={[
            styles.messagesHeader,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <Text style={[styles.messagesHeaderTitle, isLightMode && styles.messagesHeaderTitleLight]}>
            Messages
          </Text>
        </Animated.View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary[500]} />
            <Text style={[styles.loadingText, isLightMode && styles.loadingTextLight]}>Loading chats...</Text>
          </View>
        ) : (
        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
            {threads.length === 0 ? (
            <Animated.View
              style={[
                styles.emptyState,
                {
                  opacity: fadeAnim,
                },
              ]}
            >
                <View style={styles.emptyIconContainer}>
                <Icon
                  name="chatbubbles-outline"
                  size={64}
                    color={isLightMode ? colors.neutral.black : colors.neutral.white}
                />
                </View>
                <Text style={[styles.emptyStateTitle, isLightMode && styles.emptyStateTitleLight]}>No messages yet</Text>
                <Text style={[styles.emptyStateText, isLightMode && styles.emptyStateTextLight]}>
                Start a conversation with a creator or seller
              </Text>
            </Animated.View>
          ) : (
            <View style={styles.threadsList}>
              {threads.map((thread, index) => (
                <Animated.View
                  key={thread.id || `thread-${index}`}
                  style={{
                    opacity: fadeAnim,
                    transform: [{ translateY: slideAnim }],
                  }}
                >
                  <TouchableOpacity
                    style={[styles.threadCard, isLightMode ? styles.threadCardLight : styles.threadCardDark]}
                    onPress={() => handleThreadSelect(thread)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.threadAvatarContainer}>
                      <View style={styles.storyRingWrapper}>
                        <LinearGradient
                          colors={thread.hasStory
                            ? ['#FFD93D', '#FF6B9D', '#C44569']
                            : thread.storyViewed
                              ? [colors.neutral[400], colors.neutral[500]]
                              : [colors.neutral[300], colors.neutral[400]]}
                          style={styles.storyRingGradient}
                          start={{ x: 0, y: 1 }}
                          end={{ x: 1, y: 0 }}
                        >
                          <View style={[styles.storyRingInner, isLightMode ? styles.storyRingInnerLight : styles.storyRingInnerDark]}>
                            {thread.avatar ? (
                              <Image source={{ uri: thread.avatar }} style={styles.threadAvatarImage} />
                            ) : (
                              <View style={styles.threadAvatar}>
                                <Icon
                                  name="person"
                                  size={28}
                                  color={isLightMode ? colors.neutral.black : colors.neutral.white}
                                />
                              </View>
                            )}
                          </View>
                        </LinearGradient>
                      </View>
                    </View>
                    <View style={styles.threadContent}>
                      <View style={styles.threadHeader}>
                        <View style={styles.threadNameRow}>
                          <Text style={[styles.threadName, isLightMode && styles.threadNameLight]}>{thread.name}</Text>
                          <Text style={[styles.threadTime, isLightMode && styles.threadTimeLight]}>{thread.time}</Text>
                        </View>
                      </View>
                      <View style={styles.threadFooter}>
                        <Text style={[styles.threadMessage, isLightMode && styles.threadMessageLight]} numberOfLines={1}>
                          {thread.lastMessage}
                        </Text>
                        {thread.unreadCount > 0 && (
                          <View style={styles.unreadBadge}>
                            <Text style={styles.unreadText}>
                              {thread.unreadCount}
                            </Text>
                          </View>
                        )}
                      </View>
                    </View>
                  </TouchableOpacity>
                </Animated.View>
              ))}
            </View>
          )}
        </ScrollView>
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
    backgroundColor: colors.neutral.white,
  },
  containerDark: {
    backgroundColor: colors.neutral.black,
  },
  safeArea: {
    flex: 1,
  },
  mainHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingTop: spacing[3],
    paddingBottom: spacing[2],
  },
  mainHeaderLight: {
    backgroundColor: colors.neutral.white,
  },
  mainHeaderDark: {
    backgroundColor: colors.neutral.black,
  },
  mainHeaderTitle: {
    ...typography.styles.h4,
    color: colors.neutral.black,
    fontWeight: '800',
  },
  mainHeaderTitleLight: {
    color: colors.neutral.black,
  },
  composeButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.base,
    overflow: 'hidden',
  },
  composeButtonIcon: {
    width: '100%',
    height: '100%',
    backgroundColor: colors.success[500],
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingTop: spacing[3],
    paddingBottom: spacing[3],
    gap: spacing[3],
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    gap: spacing[2],
    ...shadows.sm,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  searchBarLight: {
    backgroundColor: colors.light.surface,
    borderColor: colors.light.border,
  },
  searchInput: {
    flex: 1,
    ...typography.styles.body,
    color: colors.neutral.black,
    fontSize: 16,
  },
  searchInputLight: {
    color: colors.light.text,
  },
  filterButton: {
    padding: spacing[2],
  },
  storiesSection: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[2],
    paddingBottom: spacing[3],
  },
  storiesSectionTitle: {
    ...typography.styles.caption,
    fontWeight: '600',
    color: colors.neutral.black,
    marginBottom: spacing[2],
  },
  storiesSectionTitleLight: {
    color: colors.neutral.black,
  },
  storiesRow: {
    paddingVertical: spacing[2],
  },
  storiesScrollContent: {
    paddingRight: spacing[4],
    gap: 0,
  },
  storyItem: {
    alignItems: 'center',
    marginRight: spacing[4],
    width: 72,
  },
  storyAvatarRing: {
    padding: 3,
    borderRadius: borderRadius.full,
  },
  storyAvatarGradient: {
    padding: 2,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyAvatarInner: {
    width: 62,
    height: 62,
    borderRadius: 31,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyAvatarInnerLight: {
    backgroundColor: colors.neutral[100],
  },
  storyAvatarInnerDark: {
    backgroundColor: colors.neutral[800],
  },
  addStoryRing: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.neutral[400],
    padding: 2,
  },
  addStoryInner: {
    borderWidth: 0,
  },
  storyThumb: {
    width: 62,
    height: 62,
  },
  storyThumbPlaceholder: {
    width: 62,
    height: 62,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary[500],
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.neutral.white,
  },
  storyItemName: {
    ...typography.styles.caption,
    fontSize: 12,
    color: colors.neutral.black,
    marginTop: spacing[1],
    textAlign: 'center',
  },
  storyItemNameLight: {
    color: colors.neutral.black,
  },
  contactsContainer: {
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[3],
    gap: spacing[3],
  },
  contactItem: {
    alignItems: 'center',
    marginRight: spacing[3],
    width: 70,
  },
  contactAvatarContainer: {
    position: 'relative',
    marginBottom: spacing[2],
  },
  contactAvatar: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.neutral[200],
    borderWidth: 2,
    borderColor: colors.success[500],
  },
  contactName: {
    ...typography.styles.caption,
    color: colors.neutral.black,
    textAlign: 'center',
    fontSize: 12,
  },
  contactNameLight: {
    color: colors.light.text,
  },
  messagesHeader: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[2],
    paddingBottom: spacing[2],
  },
  messagesHeaderTitle: {
    ...typography.styles.h5,
    color: colors.neutral.black,
    fontWeight: '700',
  },
  messagesHeaderTitleLight: {
    color: colors.light.text,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 0,
  },
  threadsList: {
    gap: 0,
  },
  threadCard: {
    flexDirection: 'row',
    padding: spacing[4],
    paddingVertical: spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.neutral[200],
  },
  threadCardLight: {
    backgroundColor: colors.neutral.white,
    borderBottomColor: colors.neutral[200],
  },
  threadCardDark: {
    backgroundColor: colors.neutral[900],
    borderBottomColor: colors.neutral[700],
  },
  threadAvatarContainer: {
    marginRight: spacing[3],
    position: 'relative',
  },
  storyRingWrapper: {
    padding: 3,
    borderRadius: borderRadius.full,
  },
  storyRingGradient: {
    padding: 2,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyRingInner: {
    width: 52,
    height: 52,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyRingInnerLight: {
    backgroundColor: colors.neutral[100],
  },
  storyRingInnerDark: {
    backgroundColor: colors.neutral[800],
  },
  threadAvatarImage: {
    width: 52,
    height: 52,
    borderRadius: borderRadius.full,
  },
  threadAvatar: {
    width: 52,
    height: 52,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.neutral[200],
  },
  threadContent: {
    flex: 1,
  },
  threadHeader: {
    marginBottom: spacing[1],
  },
  threadNameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  threadName: {
    ...typography.styles.body,
    color: colors.neutral.black,
    fontWeight: '700',
    flex: 1,
  },
  threadNameLight: {
    color: colors.neutral.black,
  },
  threadTime: {
    ...typography.styles.caption,
    color: colors.neutral[400],
  },
  threadTimeLight: {
    color: colors.neutral[500],
  },
  threadFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  threadMessage: {
    ...typography.styles.bodySmall,
    color: colors.neutral[600],
    flex: 1,
    marginRight: spacing[2],
  },
  threadMessageLight: {
    color: colors.neutral[600],
  },
  unreadBadge: {
    minWidth: 24,
    height: 24,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[2],
    backgroundColor: colors.success[500],
  },
  unreadText: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    fontWeight: '700',
    fontSize: 11,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[16],
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[6],
    backgroundColor: colors.neutral[200],
  },
  emptyStateTitle: {
    ...typography.styles.h5,
    color: colors.neutral.black,
    fontWeight: '700',
    marginBottom: spacing[2],
  },
  emptyStateTitleLight: {
    color: colors.neutral.black,
  },
  emptyStateText: {
    ...typography.styles.body,
    color: colors.neutral[600],
    textAlign: 'center',
  },
  emptyStateTextLight: {
    color: colors.neutral[600],
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[3],
    paddingVertical: spacing[10],
  },
  loadingText: {
    ...typography.styles.body,
    color: colors.neutral[600],
  },
  loadingTextLight: {
    color: colors.neutral[600],
  },
});

