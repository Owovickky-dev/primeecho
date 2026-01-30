/**
 * Analytics Dashboard Screen
 * Creator analytics and performance metrics
 */

import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useColorScheme,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import { LineChart } from 'react-native-chart-kit';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { useUserStore } from '../../services';
import { userService } from '../../services/user/UserService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type AnalyticsScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Analytics'>;

export const AnalyticsDashboardScreen: React.FC = () => {
  const navigation = useNavigation<AnalyticsScreenNavigationProp>();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const user = useUserStore((state) => state.user);

  const [selectedPeriod, setSelectedPeriod] = useState<'7d' | '30d' | '90d' | 'all'>('30d');
  const [loading, setLoading] = useState(true);
  const [profileData, setProfileData] = useState<any>(null);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const profile = await userService.getProfile();
      setProfileData(profile);
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const userStats = profileData?.userStats || user?.userStats;
  const stats = useMemo(() => {
    const formatNumber = (num: number | undefined) => {
      if (!num) return '0';
      if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
      if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
      return num.toString();
    };

    const formatCurrency = (num: number | undefined) => {
      if (!num) return '$0';
      return `$${num.toLocaleString()}`;
    };

    return [
      { 
        label: 'Total Views', 
        value: formatNumber(userStats?.totalViews), 
        icon: 'eye-outline', 
        color: colors.primary[500] 
      },
      { 
        label: 'Total Likes', 
        value: formatNumber(userStats?.totalLikes), 
        icon: 'heart-outline', 
        color: colors.error[500] 
      },
      { 
        label: 'Total Revenue', 
        value: formatCurrency(userStats?.totalRevenue), 
        icon: 'cash-outline', 
        color: colors.success[500] 
      },
      { 
        label: 'Followers', 
        value: formatNumber(profileData?.followerCount || user?.followerCount), 
        icon: 'people-outline', 
        color: colors.secondary[500] 
      },
    ];
  }, [userStats, profileData, user]);

  // Performance chart data based on selected period
  const performanceData = useMemo(() => {
    const getLabels = () => {
      switch (selectedPeriod) {
        case '7d':
          return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        case '30d':
          return ['Wk1', 'Wk2', 'Wk3', 'Wk4'];
        case '90d':
          return ['Mo1', 'Mo2', 'Mo3'];
        default:
          return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
      }
    };

    const getData = () => {
      switch (selectedPeriod) {
        case '7d':
          return [120, 145, 180, 165, 200, 185, 220];
        case '30d':
          return [450, 520, 480, 600];
        case '90d':
          return [1800, 2100, 2400];
        default:
          return [5000, 6200, 5800, 7000, 7500, 8000];
      }
    };

    return {
      labels: getLabels(),
    datasets: [
      {
          data: getData(),
          color: (opacity = 1) => `rgba(59, 130, 246, ${opacity})`, // primary[500]
          strokeWidth: 2,
      },
    ],
  };
  }, [selectedPeriod]);

  const chartConfig = {
    backgroundColor: isDark ? colors.dark.surface : colors.neutral.white,
    backgroundGradientFrom: isDark ? colors.dark.surface : colors.neutral.white,
    backgroundGradientTo: isDark ? colors.dark.surface : colors.neutral.white,
    decimalPlaces: 0,
    color: (opacity = 1) => (isDark ? `rgba(255, 255, 255, ${opacity})` : `rgba(0, 0, 0, ${opacity})`),
    labelColor: (opacity = 1) => (isDark ? `rgba(255, 255, 255, ${opacity})` : `rgba(0, 0, 0, ${opacity})`),
    style: {
      borderRadius: borderRadius.lg,
    },
    propsForDots: {
      r: '4',
      strokeWidth: '2',
      stroke: colors.primary[500],
    },
    propsForBackgroundLines: {
      strokeDasharray: '',
      stroke: isDark ? colors.dark.border : colors.neutral[200],
      strokeWidth: 1,
    },
  };

  const MetricCard: React.FC<{
    label: string;
    value: string;
    icon: string;
    color: string;
  }> = ({ label, value, icon, color }) => (
    <View style={[styles.metricCard, isDark && styles.metricCardDark]}>
      <View style={[styles.metricIcon, { backgroundColor: `${color}20` }]}>
        <Icon name={icon} size={24} color={color} />
          </View>
      <Text style={[styles.metricValue, isDark && styles.metricValueDark]}>{value}</Text>
      <Text style={[styles.metricLabel, isDark && styles.metricLabelDark]}>{label}</Text>
        </View>
    );

  return (
    <View style={[styles.container, isDark && styles.containerDark]}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
            >
              <Icon
                name="chevron-back"
                size={24}
                color={isDark ? colors.neutral.white : colors.neutral.black}
              />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, isDark && styles.headerTitleDark]}>Analytics</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Period Selector */}
          <View style={styles.periodSelector}>
            {(['7d', '30d', '90d', 'all'] as const).map((period) => (
              <TouchableOpacity
                key={period}
                style={[
                  styles.periodButton,
                  selectedPeriod === period && styles.periodButtonActive,
                  isDark && styles.periodButtonDark,
                ]}
                onPress={() => setSelectedPeriod(period)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.periodButtonText,
                    selectedPeriod === period && styles.periodButtonTextActive,
                    isDark && styles.periodButtonTextDark,
                  ]}
                >
                  {period === '7d' ? '7 Days' : period === '30d' ? '30 Days' : period === '90d' ? '90 Days' : 'All Time'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Stats Grid */}
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={colors.primary[500]} />
            </View>
          ) : (
            <View style={styles.statsGrid}>
              {stats.map((stat, index) => (
                <MetricCard key={index} {...stat} />
              ))}
            </View>
          )}

          {/* Performance Section */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, isDark && styles.sectionTitleDark]}>
              Performance
                </Text>
            <View style={[styles.sectionContent, isDark && styles.sectionContentDark]}>
              <View style={styles.chartContainer}>
            <LineChart
                  data={performanceData}
                  width={SCREEN_WIDTH - spacing[4] * 2 - spacing[4] * 2}
              height={220}
              chartConfig={chartConfig}
              bezier
              style={styles.chart}
              withInnerLines={true}
              withOuterLines={false}
              withVerticalLabels={true}
              withHorizontalLabels={true}
                  withDots={true}
                  withShadow={false}
                  segments={4}
            />
              </View>
              <View style={styles.performanceStats}>
                <View style={[styles.performanceStatItem, isDark && styles.performanceStatItemDark]}>
                  <View style={styles.performanceLeft}>
                    <Icon name="trending-up" size={20} color={colors.success[500]} />
                    <Text style={[styles.performanceLabel, isDark && styles.performanceLabelDark]}>
                      Top Performing Content
                    </Text>
                  </View>
                  <Text style={[styles.performanceValue, isDark && styles.performanceValueDark]}>
                    24.5K views
                  </Text>
                </View>
                <View style={[styles.performanceStatItem, isDark && styles.performanceStatItemDark]}>
                  <View style={styles.performanceLeft}>
                    <Icon name="time-outline" size={20} color={colors.primary[500]} />
                    <Text style={[styles.performanceLabel, isDark && styles.performanceLabelDark]}>
                      Average Watch Time
                    </Text>
                  </View>
                  <Text style={[styles.performanceValue, isDark && styles.performanceValueDark]}>
                    2m 34s
                  </Text>
                </View>
                <View style={[styles.performanceStatItem, isDark && styles.performanceStatItemDark]}>
                  <View style={styles.performanceLeft}>
                    <Icon name="share-outline" size={20} color={colors.secondary[500]} />
                    <Text style={[styles.performanceLabel, isDark && styles.performanceLabelDark]}>
                      Shares
                    </Text>
                  </View>
                  <Text style={[styles.performanceValue, isDark && styles.performanceValueDark]}>
                    1.2K
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Revenue Section */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, isDark && styles.sectionTitleDark]}>Revenue</Text>
            <View style={[styles.revenueCard, isDark && styles.revenueCardDark]}>
              <Text style={[styles.revenueAmount, isDark && styles.revenueAmountDark]}>
                ${userStats?.totalRevenue?.toLocaleString() || '0'}
              </Text>
              <Text style={[styles.revenueLabel, isDark && styles.revenueLabelDark]}>
                Total Revenue ({selectedPeriod})
              </Text>
              <View style={styles.revenueBreakdown}>
                <View style={styles.revenueItem}>
                  <Text style={[styles.revenueItemLabel, isDark && styles.revenueItemLabelDark]}>
                    Total Sales
                  </Text>
                  <Text style={[styles.revenueItemValue, isDark && styles.revenueItemValueDark]}>
                    ${userStats?.totalSales?.toLocaleString() || '0'}
                  </Text>
                </View>
                <View style={styles.revenueItem}>
                  <Text style={[styles.revenueItemLabel, isDark && styles.revenueItemLabelDark]}>
                    Total Orders
                </Text>
                  <Text style={[styles.revenueItemValue, isDark && styles.revenueItemValueDark]}>
                    {userStats?.totalOrders?.toLocaleString() || '0'}
                </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Management Cards */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, isDark && styles.sectionTitleDark]}>Manage</Text>
            
            {/* Orders Card */}
            <TouchableOpacity
              style={[styles.managementCard, isDark && styles.managementCardDark]}
              onPress={() => {
                // @ts-ignore - Will add route
                navigation.navigate('OrdersList');
              }}
              activeOpacity={0.7}
            >
              <View style={styles.managementCardLeft}>
                <View style={[styles.managementIcon, { backgroundColor: `${colors.primary[500]}20` }]}>
                  <Icon name="cart-outline" size={24} color={colors.primary[500]} />
                </View>
                <View style={styles.managementContent}>
                  <Text style={[styles.managementTitle, isDark && styles.managementTitleDark]}>
                    Orders
                  </Text>
                  <Text style={[styles.managementSubtitle, isDark && styles.managementSubtitleDark]}>
                    View and manage all orders
            </Text>
                </View>
              </View>
              <Icon name="chevron-forward" size={24} color={isDark ? colors.dark.textSecondary : colors.neutral[500]} />
            </TouchableOpacity>

            {/* Payment History Card */}
            <TouchableOpacity
              style={[styles.managementCard, isDark && styles.managementCardDark]}
              onPress={() => {
                // @ts-ignore - Will add route
                navigation.navigate('PaymentHistory');
              }}
              activeOpacity={0.7}
            >
              <View style={styles.managementCardLeft}>
                <View style={[styles.managementIcon, { backgroundColor: `${colors.success[500]}20` }]}>
                  <Icon name="cash-outline" size={24} color={colors.success[500]} />
                  </View>
                <View style={styles.managementContent}>
                  <Text style={[styles.managementTitle, isDark && styles.managementTitleDark]}>
                    Payment History
                    </Text>
                  <Text style={[styles.managementSubtitle, isDark && styles.managementSubtitleDark]}>
                    View all transactions and payments
                    </Text>
                  </View>
              </View>
              <Icon name="chevron-forward" size={24} color={isDark ? colors.dark.textSecondary : colors.neutral[500]} />
            </TouchableOpacity>

            {/* Products Management Card */}
            <TouchableOpacity
              style={[styles.managementCard, isDark && styles.managementCardDark]}
              onPress={() => {
                // @ts-ignore - Will add route
                navigation.navigate('ProductsManagement');
              }}
              activeOpacity={0.7}
            >
              <View style={styles.managementCardLeft}>
                <View style={[styles.managementIcon, { backgroundColor: `${colors.accent.teal}20` }]}>
                  <Icon name="cube-outline" size={24} color={colors.accent.teal} />
                </View>
                <View style={styles.managementContent}>
                  <Text style={[styles.managementTitle, isDark && styles.managementTitleDark]}>
                    Products
                  </Text>
                  <Text style={[styles.managementSubtitle, isDark && styles.managementSubtitleDark]}>
                    Create, edit, and manage products
                </Text>
                </View>
              </View>
              <Icon name="chevron-forward" size={24} color={isDark ? colors.dark.textSecondary : colors.neutral[500]} />
            </TouchableOpacity>

            {/* Premium Content Management Card */}
            <TouchableOpacity
              style={[styles.managementCard, isDark && styles.managementCardDark]}
              onPress={() => {
                // @ts-ignore - Will add route
                navigation.navigate('PremiumContentManagement');
              }}
              activeOpacity={0.7}
            >
              <View style={styles.managementCardLeft}>
                <View style={[styles.managementIcon, { backgroundColor: `${colors.warning[500]}20` }]}>
                  <Icon name="lock-closed-outline" size={24} color={colors.warning[500]} />
                </View>
                <View style={styles.managementContent}>
                  <Text style={[styles.managementTitle, isDark && styles.managementTitleDark]}>
                    Premium Content
                  </Text>
                  <Text style={[styles.managementSubtitle, isDark && styles.managementSubtitleDark]}>
                    Create and manage paid/unlockable content
                </Text>
                </View>
              </View>
              <Icon name="chevron-forward" size={24} color={isDark ? colors.dark.textSecondary : colors.neutral[500]} />
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.light.background,
  },
  containerDark: {
    backgroundColor: colors.dark.background,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[4],
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...typography.styles.h5,
    color: colors.neutral.black,
    fontWeight: '700',
  },
  headerTitleDark: {
    color: colors.neutral.white,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing[4],
    paddingBottom: spacing[8],
  },
  periodSelector: {
    flexDirection: 'row',
    gap: spacing[2],
    marginBottom: spacing[6],
  },
  periodButton: {
    flex: 1,
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    borderRadius: borderRadius.lg,
    backgroundColor: colors.neutral.white,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    alignItems: 'center',
  },
  periodButtonDark: {
    backgroundColor: colors.dark.surface,
    borderColor: colors.dark.border,
  },
  periodButtonActive: {
    backgroundColor: colors.primary[500],
    borderColor: colors.primary[500],
  },
  periodButtonText: {
    ...typography.styles.bodySmall,
    color: colors.neutral[600],
    fontWeight: '600',
  },
  periodButtonTextDark: {
    color: colors.neutral[400],
  },
  periodButtonTextActive: {
    color: colors.neutral.white,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[3],
    marginBottom: spacing[6],
  },
  metricCard: {
    width: '47%',
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.xl,
    padding: spacing[4],
    ...shadows.sm,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  metricCardDark: {
    backgroundColor: colors.dark.surface,
    borderColor: colors.dark.border,
  },
  metricIcon: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[3],
  },
  metricValue: {
    ...typography.styles.h4,
    color: colors.neutral.black,
    fontWeight: '800',
    marginBottom: spacing[1],
  },
  metricValueDark: {
    color: colors.neutral.white,
  },
  metricLabel: {
    ...typography.styles.bodySmall,
    color: colors.neutral[600],
  },
  metricLabelDark: {
    color: colors.neutral[400],
  },
  section: {
    marginBottom: spacing[6],
  },
  sectionTitle: {
    ...typography.styles.h6,
    color: colors.neutral.black,
    fontWeight: '700',
    marginBottom: spacing[3],
  },
  sectionTitleDark: {
    color: colors.neutral.white,
  },
  sectionContent: {
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.xl,
    padding: spacing[4],
    ...shadows.sm,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  sectionContentDark: {
    backgroundColor: colors.dark.surface,
    borderColor: colors.dark.border,
  },
  chartContainer: {
    marginBottom: spacing[4],
    alignItems: 'center',
  },
  chart: {
    marginVertical: spacing[2],
    borderRadius: borderRadius.lg,
  },
  performanceStats: {
    marginTop: spacing[2],
  },
  performanceStatItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral[100],
  },
  performanceStatItemDark: {
    borderBottomColor: colors.dark.border,
  },
  performanceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: colors.neutral[100],
  },
  performanceLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    flex: 1,
  },
  performanceLabel: {
    ...typography.styles.body,
    color: colors.neutral.black,
    fontWeight: '600',
  },
  performanceLabelDark: {
    color: colors.neutral.white,
  },
  performanceValue: {
    ...typography.styles.body,
    color: colors.primary[500],
    fontWeight: '700',
  },
  performanceValueDark: {
    color: colors.primary[400],
  },
  revenueCard: {
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.xl,
    padding: spacing[6],
    ...shadows.md,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  revenueCardDark: {
    backgroundColor: colors.dark.surface,
    borderColor: colors.dark.border,
  },
  revenueAmount: {
    ...typography.styles.h2,
    color: colors.success[500],
    fontWeight: '800',
    marginBottom: spacing[2],
  },
  revenueAmountDark: {
    color: colors.success[500],
  },
  revenueLabel: {
    ...typography.styles.body,
    color: colors.neutral[600],
    marginBottom: spacing[4],
  },
  revenueLabelDark: {
    color: colors.neutral[400],
  },
  revenueBreakdown: {
    flexDirection: 'row',
    gap: spacing[4],
  },
  revenueItem: {
    flex: 1,
  },
  revenueItemLabel: {
    ...typography.styles.bodySmall,
    color: colors.neutral[600],
    marginBottom: spacing[1],
  },
  revenueItemLabelDark: {
    color: colors.neutral[400],
  },
  revenueItemValue: {
    ...typography.styles.h6,
    color: colors.neutral.black,
    fontWeight: '700',
  },
  revenueItemValueDark: {
    color: colors.neutral.white,
  },
  managementCard: {
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.xl,
    padding: spacing[4],
    marginBottom: spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...shadows.sm,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  managementCardDark: {
    backgroundColor: colors.dark.surface,
    borderColor: colors.dark.border,
  },
  managementCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  managementIcon: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[3],
  },
  managementContent: {
    flex: 1,
  },
  managementTitle: {
    ...typography.styles.body,
    color: colors.neutral.black,
    fontWeight: '700',
    marginBottom: spacing[1],
  },
  managementTitleDark: {
    color: colors.neutral.white,
  },
  managementSubtitle: {
    ...typography.styles.bodySmall,
    color: colors.neutral[600],
  },
  managementSubtitleDark: {
    color: colors.dark.textSecondary,
  },
  loadingContainer: {
    padding: spacing[8],
    alignItems: 'center',
    justifyContent: 'center',
  },
});
