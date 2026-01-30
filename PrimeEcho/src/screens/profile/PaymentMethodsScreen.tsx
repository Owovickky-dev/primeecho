/**
 * Payment Methods Screen
 * Manage payment methods from Settings
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import * as Haptics from 'react-native-haptic-feedback';
import { colors, typography, spacing } from '../../theme';
import { RootStackParamList } from '../../navigation/AppNavigator';

type NavProp = StackNavigationProp<RootStackParamList, 'PaymentMethods'>;

export const PaymentMethodsScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const isDark = useColorScheme() === 'dark';

  return (
    <SafeAreaView style={[styles.safe, isDark && styles.safeDark]} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => { Haptics.trigger('impactLight'); navigation.goBack(); }} style={styles.backBtn}>
          <Icon name="chevron-back" size={24} color={isDark ? colors.neutral.white : colors.neutral[900]} />
        </TouchableOpacity>
        <Text style={[styles.title, isDark && styles.titleDark]}>Payment Methods</Text>
        <View style={styles.placeholder} />
      </View>
      <View style={styles.body}>
        <Icon name="card-outline" size={64} color={colors.neutral[400]} />
        <Text style={[styles.emptyTitle, isDark && styles.titleDark]}>No payment methods</Text>
        <Text style={[styles.emptySub, isDark && styles.subDark]}>Add a card or payment method to checkout faster.</Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.neutral[50] },
  safeDark: { backgroundColor: colors.neutral.black },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  backBtn: { padding: spacing[2] },
  title: { ...typography.styles.h5, fontWeight: '700', color: colors.neutral[900] },
  titleDark: { color: colors.neutral.white },
  placeholder: { width: 40 },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[6],
  },
  emptyTitle: { ...typography.styles.h6, marginTop: spacing[4], color: colors.neutral[900] },
  emptySub: { ...typography.styles.body, marginTop: spacing[2], color: colors.neutral[500] },
  subDark: { color: colors.neutral[400] },
});
