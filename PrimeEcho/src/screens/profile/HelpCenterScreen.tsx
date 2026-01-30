/**
 * Help Center Screen
 * FAQs and help from Settings
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, useColorScheme, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import * as Haptics from 'react-native-haptic-feedback';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { RootStackParamList } from '../../navigation/AppNavigator';

type NavProp = StackNavigationProp<RootStackParamList, 'HelpCenter'>;

const HELP_ITEMS = [
  { id: '1', q: 'How do I create a product?', a: 'Go to Create > Post Product. Fill in name, price, category, and add at least one image.' },
  { id: '2', q: 'How do I go live?', a: 'Tap Create > Go Live. Add a title and products, then start your stream.' },
  { id: '3', q: 'How do I manage orders?', a: 'Open Profile > Orders to see and manage your orders.' },
  { id: '4', q: 'How do I update my payment method?', a: 'Settings > Payment Methods to add or remove cards.' },
];

export const HelpCenterScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const isDark = useColorScheme() === 'dark';

  return (
    <SafeAreaView style={[styles.safe, isDark && styles.safeDark]} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => { Haptics.trigger('impactLight'); navigation.goBack(); }} style={styles.backBtn}>
          <Icon name="chevron-back" size={24} color={isDark ? colors.neutral.white : colors.neutral[900]} />
        </TouchableOpacity>
        <Text style={[styles.title, isDark && styles.titleDark]}>Help Center</Text>
        <View style={styles.placeholder} />
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {HELP_ITEMS.map((item) => (
          <View key={item.id} style={[styles.card, isDark && styles.cardDark]}>
            <Text style={[styles.question, isDark && styles.titleDark]}>{item.q}</Text>
            <Text style={[styles.answer, isDark && styles.answerDark]}>{item.a}</Text>
          </View>
        ))}
      </ScrollView>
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
  scroll: { flex: 1 },
  scrollContent: { padding: spacing[4], paddingBottom: spacing[8] },
  card: {
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.lg,
    padding: spacing[4],
    marginBottom: spacing[3],
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  cardDark: { backgroundColor: 'rgba(255,255,255,0.06)', borderColor: 'rgba(255,255,255,0.1)' },
  question: { ...typography.styles.body, fontWeight: '700', color: colors.neutral[900], marginBottom: spacing[2] },
  answer: { ...typography.styles.bodySmall, color: colors.neutral[600], lineHeight: 20 },
  answerDark: { color: colors.neutral[400] },
});
