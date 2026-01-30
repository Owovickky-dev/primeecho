/**
 * Payment History Screen
 * Display all payment transactions and history
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  useColorScheme,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { RootStackParamList } from '../../navigation/AppNavigator';

type PaymentHistoryScreenNavigationProp = StackNavigationProp<RootStackParamList, 'PaymentHistory'>;

interface Payment {
  id: string;
  transactionId: string;
  type: 'sale' | 'commission' | 'payout' | 'refund';
  amount: number;
  status: 'completed' | 'pending' | 'failed';
  date: string;
  description: string;
  orderId?: string;
}

const mockPayments: Payment[] = [
  {
    id: '1',
    transactionId: 'TXN-001',
    type: 'sale',
    amount: 139.97,
    status: 'completed',
    date: '2024-01-15',
    description: 'Order ORD-001 payment',
    orderId: 'ORD-001',
  },
  {
    id: '2',
    transactionId: 'TXN-002',
    type: 'commission',
    amount: 25.50,
    status: 'completed',
    date: '2024-01-14',
    description: 'Commission from affiliate sale',
  },
  {
    id: '3',
    transactionId: 'TXN-003',
    type: 'sale',
    amount: 129.99,
    status: 'pending',
    date: '2024-01-14',
    description: 'Order ORD-002 payment',
    orderId: 'ORD-002',
  },
  {
    id: '4',
    transactionId: 'TXN-004',
    type: 'payout',
    amount: -500.00,
    status: 'completed',
    date: '2024-01-12',
    description: 'Monthly payout to bank account',
  },
  {
    id: '5',
    transactionId: 'TXN-005',
    type: 'sale',
    amount: 99.97,
    status: 'completed',
    date: '2024-01-13',
    description: 'Order ORD-003 payment',
    orderId: 'ORD-003',
  },
  {
    id: '6',
    transactionId: 'TXN-006',
    type: 'refund',
    amount: -49.99,
    status: 'completed',
    date: '2024-01-11',
    description: 'Refund for cancelled order',
  },
];

export const PaymentHistoryScreen: React.FC = () => {
  const navigation = useNavigation<PaymentHistoryScreenNavigationProp>();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';

  const [selectedFilter, setSelectedFilter] = useState<'all' | 'sale' | 'commission' | 'payout' | 'refund'>('all');

  const filteredPayments =
    selectedFilter === 'all'
      ? mockPayments
      : mockPayments.filter((payment) => payment.type === selectedFilter);

  const getTypeIcon = (type: Payment['type']) => {
    switch (type) {
      case 'sale':
        return 'cart-outline';
      case 'commission':
        return 'cash-outline';
      case 'payout':
        return 'arrow-down-outline';
      case 'refund':
        return 'arrow-back-outline';
      default:
        return 'card-outline';
    }
  };

  const getTypeColor = (type: Payment['type']) => {
    switch (type) {
      case 'sale':
        return colors.success[500];
      case 'commission':
        return colors.primary[500];
      case 'payout':
        return colors.info[500];
      case 'refund':
        return colors.error[500];
      default:
        return colors.neutral[500];
    }
  };

  const getStatusColor = (status: Payment['status']) => {
    switch (status) {
      case 'completed':
        return colors.success[500];
      case 'pending':
        return colors.warning[500];
      case 'failed':
        return colors.error[500];
      default:
        return colors.neutral[500];
    }
  };

  const totalBalance = mockPayments
    .filter((p) => p.status === 'completed')
    .reduce((sum, p) => sum + p.amount, 0);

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
          <Text style={[styles.headerTitle, isDark && styles.headerTitleDark]}>
            Payment History
          </Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Balance Card */}
          <View style={[styles.balanceCard, isDark && styles.balanceCardDark]}>
            <Text style={[styles.balanceLabel, isDark && styles.balanceLabelDark]}>
              Total Balance
            </Text>
            <Text style={[styles.balanceAmount, isDark && styles.balanceAmountDark]}>
              ${totalBalance.toFixed(2)}
            </Text>
          </View>

          {/* Filter Tabs */}
          <View style={styles.filterContainer}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {(['all', 'sale', 'commission', 'payout', 'refund'] as const).map((filter) => (
                <TouchableOpacity
                  key={filter}
                  style={[
                    styles.filterButton,
                    selectedFilter === filter && styles.filterButtonActive,
                    isDark && styles.filterButtonDark,
                  ]}
                  onPress={() => setSelectedFilter(filter)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.filterButtonText,
                      selectedFilter === filter && styles.filterButtonTextActive,
                      isDark && styles.filterButtonTextDark,
                    ]}
                  >
                    {filter.charAt(0).toUpperCase() + filter.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Payments List */}
          {filteredPayments.length === 0 ? (
            <View style={styles.emptyState}>
              <Icon name="card-outline" size={64} color={colors.neutral[500]} />
              <Text style={[styles.emptyStateText, isDark && styles.emptyStateTextDark]}>
                No payments found
              </Text>
            </View>
          ) : (
            filteredPayments.map((payment) => (
              <View key={payment.id} style={[styles.paymentCard, isDark && styles.paymentCardDark]}>
                <View style={styles.paymentHeader}>
                  <View style={styles.paymentLeft}>
                    <View
                      style={[
                        styles.paymentIcon,
                        { backgroundColor: `${getTypeColor(payment.type)}20` },
                      ]}
                    >
                      <Icon
                        name={getTypeIcon(payment.type)}
                        size={24}
                        color={getTypeColor(payment.type)}
                      />
                    </View>
                    <View style={styles.paymentInfo}>
                      <Text style={[styles.paymentDescription, isDark && styles.paymentDescriptionDark]}>
                        {payment.description}
                      </Text>
                      <Text style={[styles.paymentTransactionId, isDark && styles.paymentTransactionIdDark]}>
                        {payment.transactionId}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.paymentRight}>
                    <Text
                      style={[
                        styles.paymentAmount,
                        { color: payment.amount < 0 ? colors.error[500] : colors.success[500] },
                        isDark && styles.paymentAmountDark,
                      ]}
                    >
                      {payment.amount < 0 ? '-' : '+'}${Math.abs(payment.amount).toFixed(2)}
                    </Text>
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: `${getStatusColor(payment.status)}20` },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusText,
                          { color: getStatusColor(payment.status) },
                        ]}
                      >
                        {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                      </Text>
                    </View>
                  </View>
                </View>
                <View style={styles.paymentFooter}>
                  <Text style={[styles.paymentDate, isDark && styles.paymentDateDark]}>
                    {new Date(payment.date).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </Text>
                  {payment.orderId && (
                    <TouchableOpacity
                      style={styles.orderLink}
                      onPress={() => {
                        // Navigate to order detail if needed
                      }}
                      activeOpacity={0.7}
                    >
                      <Icon name="link-outline" size={14} color={colors.primary[500]} />
                      <Text style={[styles.orderLinkText, { color: colors.primary[500] }]}>
                        {payment.orderId}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            ))
          )}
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
  balanceCard: {
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.xl,
    padding: spacing[6],
    marginBottom: spacing[4],
    alignItems: 'center',
    ...shadows.md,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  balanceCardDark: {
    backgroundColor: colors.dark.surface,
    borderColor: colors.dark.border,
  },
  balanceLabel: {
    ...typography.styles.body,
    color: colors.neutral[600],
    marginBottom: spacing[2],
  },
  balanceLabelDark: {
    color: colors.neutral[400],
  },
  balanceAmount: {
    ...typography.styles.h2,
    color: colors.success[500],
    fontWeight: '800',
  },
  balanceAmountDark: {
    color: colors.success[500],
  },
  filterContainer: {
    marginBottom: spacing[4],
  },
  filterButton: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.lg,
    backgroundColor: colors.neutral.white,
    borderWidth: 1,
    borderColor: colors.neutral[200],
    marginRight: spacing[2],
  },
  filterButtonDark: {
    backgroundColor: colors.dark.surface,
    borderColor: colors.dark.border,
  },
  filterButtonActive: {
    backgroundColor: colors.primary[500],
    borderColor: colors.primary[500],
  },
  filterButtonText: {
    ...typography.styles.bodySmall,
    color: colors.neutral[600],
    fontWeight: '600',
  },
  filterButtonTextDark: {
    color: colors.dark.textSecondary,
  },
  filterButtonTextActive: {
    color: colors.neutral.white,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[12],
  },
  emptyStateText: {
    ...typography.styles.body,
    color: colors.neutral[600],
    marginTop: spacing[4],
  },
  emptyStateTextDark: {
    color: colors.dark.textSecondary,
  },
  paymentCard: {
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.xl,
    padding: spacing[4],
    marginBottom: spacing[3],
    ...shadows.sm,
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  paymentCardDark: {
    backgroundColor: colors.dark.surface,
    borderColor: colors.dark.border,
  },
  paymentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing[3],
  },
  paymentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  paymentIcon: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[3],
  },
  paymentInfo: {
    flex: 1,
  },
  paymentDescription: {
    ...typography.styles.body,
    color: colors.neutral.black,
    fontWeight: '600',
    marginBottom: spacing[1],
  },
  paymentDescriptionDark: {
    color: colors.neutral.white,
  },
  paymentTransactionId: {
    ...typography.styles.bodySmall,
    color: colors.neutral[600],
  },
  paymentTransactionIdDark: {
    color: colors.dark.textSecondary,
  },
  paymentRight: {
    alignItems: 'flex-end',
  },
  paymentAmount: {
    ...typography.styles.h6,
    fontWeight: '800',
    marginBottom: spacing[2],
  },
  paymentAmountDark: {
    opacity: 0.9,
  },
  statusBadge: {
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.md,
  },
  statusText: {
    ...typography.styles.bodySmall,
    fontWeight: '600',
    fontSize: 11,
  },
  paymentFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing[3],
    borderTopWidth: 1,
    borderTopColor: colors.neutral[100],
  },
  paymentDate: {
    ...typography.styles.bodySmall,
    color: colors.neutral[600],
  },
  paymentDateDark: {
    color: colors.dark.textSecondary,
  },
  orderLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
  },
  orderLinkText: {
    ...typography.styles.bodySmall,
    fontWeight: '600',
  },
});

