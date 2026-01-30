/**
 * Search Screen - Enhanced with animations and modern design
 * Professional search experience with 2026 design trends
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  TouchableOpacity,
  Animated,
  Dimensions,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import * as Haptics from 'react-native-haptic-feedback';

const { width } = Dimensions.get('window');

export const SearchScreen: React.FC = () => {
  const colorScheme = useColorScheme();
  const isLightMode = colorScheme === 'light';
  const [searchQuery, setSearchQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const fadeAnim = new Animated.Value(0);
  const scaleAnim = new Animated.Value(0.9);
  const searchFocusAnim = new Animated.Value(0);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  useEffect(() => {
    Animated.timing(searchFocusAnim, {
      toValue: isFocused ? 1 : 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [isFocused]);

  const borderColor = searchFocusAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [colors.neutral[200], colors.primary[500]],
  });

  const shadowOpacity = searchFocusAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.15],
  });

  const handleClear = () => {
    Haptics.trigger('impactLight');
    setSearchQuery('');
  };

  const handleFocus = () => {
    setIsFocused(true);
    Haptics.trigger('impactLight');
  };

  const handleBlur = () => {
    setIsFocused(false);
  };

  return (
    <LinearGradient
      colors={isLightMode ? [colors.light.background, colors.light.background] : [colors.neutral.white, colors.primary[50]]}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <Animated.View
          style={[
            styles.header,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <Animated.View
            style={[
              styles.searchContainer,
              isLightMode && styles.searchContainerLight,
              {
                borderColor,
                shadowOpacity,
              },
            ]}
          >
            <Icon
              name="search"
              size={22}
              color={isFocused ? colors.primary[500] : colors.neutral[500]}
              style={styles.searchIcon}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Search products, users, creators..."
              placeholderTextColor={colors.neutral[400]}
              value={searchQuery}
              onChangeText={setSearchQuery}
              onFocus={handleFocus}
              onBlur={handleBlur}
              autoCapitalize="none"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity
                onPress={handleClear}
                style={styles.clearButton}
                activeOpacity={0.7}
              >
                <Icon name="close-circle" size={22} color={colors.neutral[400]} />
              </TouchableOpacity>
            )}
          </Animated.View>

          {/* Search Categories */}
          {searchQuery.length === 0 && (
            <Animated.View
              style={[
                styles.categoriesContainer,
                {
                  opacity: fadeAnim,
                },
              ]}
            >
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.categoriesContent}
              >
                {['Trending', 'Products', 'Creators', 'Live', 'Collections'].map(
                  (category, index) => (
                    <TouchableOpacity
                      key={category}
                      style={[
                        styles.categoryChip,
                        index === 0 && styles.categoryChipActive,
                      ]}
                      activeOpacity={0.7}
                    >
                      <LinearGradient
                        colors={
                          index === 0
                            ? colors.gradients.brand
                            : [colors.neutral.white, colors.neutral.white]
                        }
                        style={styles.categoryGradient}
                      >
                        <Text
                          style={[
                            styles.categoryText,
                            index === 0 && styles.categoryTextActive,
                          ]}
                        >
                          {category}
                        </Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  )
                )}
              </ScrollView>
            </Animated.View>
          )}
        </Animated.View>

        <Animated.View
          style={[
            styles.content,
            {
              opacity: fadeAnim,
            },
          ]}
        >
          <ScrollView
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {searchQuery.length === 0 ? (
              <View style={styles.emptyState}>
                <Animated.View
                  style={[
                    styles.emptyIconContainer,
                    {
                      opacity: fadeAnim,
                      transform: [
                        {
                          scale: scaleAnim,
                        },
                      ],
                    },
                  ]}
                >
                  <LinearGradient
                    colors={colors.gradients.brand}
                    style={styles.emptyIconGradient}
                  >
                    <Icon name="search" size={48} color={colors.neutral.white} />
                  </LinearGradient>
                </Animated.View>
                <Text style={styles.emptyStateTitle}>Discover Something Amazing</Text>
                <Text style={styles.emptyStateText}>
                  Search for products, creators, or trending content
                </Text>

                {/* Quick Actions */}
                <View style={styles.quickActions}>
                  <TouchableOpacity style={[styles.quickActionCard, isLightMode && styles.quickActionCardLight]} activeOpacity={0.8}>
                    <View style={styles.quickActionIcon}>
                      <Icon name="flash" size={24} color={colors.accent.teal} />
                    </View>
                    <Text style={styles.quickActionText}>Trending</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.quickActionCard, isLightMode && styles.quickActionCardLight]} activeOpacity={0.8}>
                    <View style={styles.quickActionIcon}>
                      <Icon name="videocam" size={24} color={colors.primary[500]} />
                    </View>
                    <Text style={styles.quickActionText}>Live</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.quickActionCard, isLightMode && styles.quickActionCardLight]} activeOpacity={0.8}>
                    <View style={styles.quickActionIcon}>
                      <Icon name="star" size={24} color={colors.secondary[500]} />
                    </View>
                    <Text style={styles.quickActionText}>Featured</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.results}>
                <View style={styles.resultsHeader}>
                  <Text style={styles.resultsCount}>
                    Results for "{searchQuery}"
                  </Text>
                </View>
                {/* Search results will go here */}
                <View style={styles.noResultsContainer}>
                  <Icon
                    name="search-outline"
                    size={48}
                    color={colors.neutral[300]}
                  />
                  <Text style={styles.noResultsText}>No results found</Text>
                  <Text style={styles.noResultsSubtext}>
                    Try a different search term
                  </Text>
                </View>
              </View>
            )}
          </ScrollView>
        </Animated.View>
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
    paddingBottom: spacing[2],
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderWidth: 2,
    ...shadows.md,
    marginBottom: spacing[3],
  },
  searchContainerLight: {
    backgroundColor: colors.light.background,
  },
  searchIcon: {
    marginRight: spacing[3],
  },
  searchInput: {
    flex: 1,
    ...typography.styles.body,
    color: colors.neutral.black,
    fontSize: 16,
  },
  clearButton: {
    padding: spacing[1],
  },
  categoriesContainer: {
    marginTop: spacing[2],
  },
  categoriesContent: {
    paddingRight: spacing[4],
    gap: spacing[2],
  },
  categoryChip: {
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    ...shadows.sm,
  },
  categoryChipActive: {
    ...shadows.md,
  },
  categoryGradient: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
  },
  categoryText: {
    ...typography.styles.bodySmall,
    color: colors.neutral[700],
    fontWeight: '600',
  },
  categoryTextActive: {
    color: colors.neutral.white,
    fontWeight: '700',
  },
  content: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[12],
    paddingHorizontal: spacing[6],
  },
  emptyIconContainer: {
    marginBottom: spacing[6],
  },
  emptyIconGradient: {
    width: 100,
    height: 100,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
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
    color: colors.neutral[600],
    textAlign: 'center',
    marginBottom: spacing[8],
  },
  quickActions: {
    flexDirection: 'row',
    gap: spacing[3],
    width: '100%',
    justifyContent: 'center',
  },
  quickActionCard: {
    flex: 1,
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.xl,
    padding: spacing[4],
    alignItems: 'center',
    ...shadows.md,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  quickActionCardLight: {
    backgroundColor: colors.light.background,
  },
  quickActionIcon: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary[50],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[2],
  },
  quickActionText: {
    ...typography.styles.bodySmall,
    color: colors.neutral[900],
    fontWeight: '600',
  },
  results: {
    flex: 1,
    padding: spacing[4],
  },
  resultsHeader: {
    marginBottom: spacing[4],
  },
  resultsCount: {
    ...typography.styles.h6,
    color: colors.neutral.black,
    fontWeight: '700',
  },
  noResultsContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[16],
  },
  noResultsText: {
    ...typography.styles.body,
    color: colors.neutral[900],
    fontWeight: '600',
    marginTop: spacing[4],
  },
  noResultsSubtext: {
    ...typography.styles.bodySmall,
    color: colors.neutral[500],
    marginTop: spacing[2],
  },
});
