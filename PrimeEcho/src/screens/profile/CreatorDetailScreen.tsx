/**
 * Creator Detail Screen - Web3-inspired profile with catalog
 */
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  StatusBar,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { RootStackParamList } from '../../navigation/AppNavigator';

type CreatorDetailRoute = RouteProp<RootStackParamList, 'CreatorDetail'>;
type CreatorDetailNav = StackNavigationProp<RootStackParamList>;

export const CreatorDetailScreen: React.FC = () => {
  const { params } = useRoute<CreatorDetailRoute>();
  const navigation = useNavigation<CreatorDetailNav>();
  const creator = params?.creator;

  const stats = [
    { label: 'Posts', value: creator.posts ?? 214 },
    { label: 'Followers', value: creator.followers ?? 13000 },
    { label: 'Following', value: creator.following ?? 134 },
    { label: 'Sales', value: creator.sales ?? 842 },
  ];

  const catalog = [
    { id: 'c1', name: 'Vintage Hoodie', price: 79, image: 'https://picsum.photos/300/300?random=40' },
    { id: 'c2', name: 'Glow Serum', price: 39, image: 'https://picsum.photos/300/300?random=41' },
    { id: 'c3', name: 'Wireless Buds', price: 129, image: 'https://picsum.photos/300/300?random=42' },
    { id: 'c4', name: 'Art Print', price: 59, image: 'https://picsum.photos/300/300?random=43' },
  ];

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.card}>
            <View style={styles.cover}>
              <View style={styles.coverGlow} />
              <View style={styles.coverGradient} />
            </View>

            <View style={styles.avatarWrapper}>
              {creator.avatar ? (
                <Image source={{ uri: creator.avatar }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Icon name="person" size={42} color={colors.neutral.white} />
                </View>
              )}
            </View>

            <View style={styles.info}>
              <View style={styles.nameRow}>
                <View>
                  <Text style={styles.name}>{creator.name}</Text>
                  <Text style={styles.handle}>@{creator.name?.toLowerCase().replace(/\s+/g, '')}</Text>
                </View>
                <TouchableOpacity style={styles.followButton} activeOpacity={0.85}>
                  <Text style={styles.followText}>Follow</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.statChipsRow}>
                <View style={styles.statChip}>
                  <Icon name="shield-checkmark" size={14} color={colors.primary[400]} />
                  <Text style={styles.statChipText}>Trusted Seller</Text>
                </View>
  
              </View>

              <View style={styles.statsRow}>
                {stats.map((s) => (
                  <View key={s.label} style={styles.statCard}>
                    <Text style={styles.statValue}>
                      {s.value > 1000 ? `${(s.value / 1000).toFixed(1)}k` : s.value}
                    </Text>
                    <Text style={styles.statLabel}>{s.label}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.bio}>
                <Text style={styles.bioText}>
                  Product designer crafting premium live-commerce drops. Sharing stories, behind-the-scenes,
                  and exclusive releases with the community.
                </Text>
              </View>

              <View style={styles.catalogSection}>
                <View style={styles.catalogHeader}>
                  <Text style={styles.sectionTitle}>Catalog</Text>
                  <Text style={styles.sectionSub}>Tap to view & buy</Text>
                </View>
                <View style={styles.catalogGrid}>
                  {catalog.map((item) => (
                    <TouchableOpacity
                      key={item.id}
                      style={styles.catalogCard}
                      activeOpacity={0.9}
                      onPress={() =>
                        navigation.navigate('ProductDetail', {
                          product: {
                            id: item.id,
                            name: item.name,
                            price: item.price,
                            image: item.image,
                            description: creator.name,
                            isLive: true,
                          },
                        })
                      }
                    >
                      <View style={styles.catalogImageWrapper}>
                        <Image source={{ uri: item.image }} style={styles.catalogImage} />
                        <View style={styles.catalogBadge}>
                          <View style={styles.liveDot} />
                          <Text style={styles.catalogBadgeText}>Live-ready</Text>
                        </View>
                      </View>
                      <View style={styles.catalogInfo}>
                        <Text style={styles.catalogName} numberOfLines={1}>
                          {item.name}
                        </Text>
                        <Text style={styles.catalogPrice}>${item.price}</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
      <TouchableOpacity style={styles.closeFab} onPress={() => navigation.goBack()} activeOpacity={0.8}>
        <Icon name="close" size={22} color={colors.neutral.white} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.neutral.black,
    padding: spacing[3],
  },
  scroll: {
    paddingBottom: spacing[8],
  },
  card: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: borderRadius['2xl'],
    overflow: 'hidden',
    ...shadows.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  cover: {
    height: 220,
    backgroundColor: colors.neutral[900],
    overflow: 'hidden',
  },
  coverGlow: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(90,120,255,0.25)',
    top: 30,
    right: -70,
  },
  coverGradient: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  avatarWrapper: {
    position: 'absolute',
    top: 150,
    left: spacing[4],
    width: 88,
    height: 88,
    borderRadius: borderRadius.full,
    borderWidth: 4,
    borderColor: colors.neutral.white,
    overflow: 'hidden',
    ...shadows.md,
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  avatarPlaceholder: {
    flex: 1,
    backgroundColor: colors.primary[500],
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    padding: spacing[4],
    paddingTop: spacing[10],
    gap: spacing[4],
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  name: {
    ...typography.styles.h5,
    color: colors.neutral.white,
    fontWeight: '800',
  },
  handle: {
    ...typography.styles.bodySmall,
    color: colors.neutral[400],
    marginTop: spacing[1],
  },
  followButton: {
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.full,
    backgroundColor: colors.primary[500],
  },
  followText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '800',
  },
  statChipsRow: {
    flexDirection: 'row',
    gap: spacing[2],
  },
  statChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  statChipText: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing[2],
  },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.04)',
    paddingVertical: spacing[3],
    borderRadius: borderRadius.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  statValue: {
    ...typography.styles.h6,
    color: colors.neutral.white,
    fontWeight: '800',
  },
  statLabel: {
    ...typography.styles.bodySmall,
    color: colors.neutral[400],
  },
  bio: {
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: borderRadius.xl,
    padding: spacing[3],
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  bioText: {
    ...typography.styles.body,
    color: colors.neutral[200],
    lineHeight: 20,
  },
  catalogSection: {
    gap: spacing[2],
  },
  catalogHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    ...typography.styles.h6,
    color: colors.neutral.white,
    fontWeight: '800',
  },
  sectionSub: {
    ...typography.styles.bodySmall,
    color: colors.neutral[500],
  },
  catalogGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  catalogCard: {
    width: '48%',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: borderRadius.xl,
    ...shadows.sm,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  catalogImageWrapper: {
    position: 'relative',
  },
  catalogImage: {
    width: '100%',
    height: 120,
  },
  catalogBadge: {
    position: 'absolute',
    top: spacing[2],
    left: spacing[2],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.full,
  },
  catalogBadgeText: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary[500],
  },
  catalogInfo: {
    padding: spacing[3],
    gap: spacing[1],
  },
  catalogName: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    fontWeight: '700',
  },
  catalogPrice: {
    ...typography.styles.bodySmall,
    color: colors.primary[500],
    fontWeight: '800',
  },
  closeFab: {
    position: 'absolute',
    top: spacing[4],
    right: spacing[4],
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    backgroundColor: colors.neutral.black,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
});


