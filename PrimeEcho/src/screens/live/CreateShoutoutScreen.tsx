/**
 * Create Shoutout Screen
 * Create a celebrity-style shoutout auction where fans can bid for personal video shoutouts
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  useColorScheme,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { colors, typography, spacing, borderRadius } from '../../theme';
import * as Haptics from 'react-native-haptic-feedback';
import { useUserStore } from '../../services';

export const CreateShoutoutScreen: React.FC = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const user = useUserStore((state) => state.user);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startingPrice, setStartingPrice] = useState('');
  const [maxSlots, setMaxSlots] = useState('');
  const [duration, setDuration] = useState(''); // in minutes

  const handleCreateShoutout = async () => {
    if (!title.trim()) {
      Alert.alert('Required', 'Please enter a shoutout title');
      return;
    }
    if (!startingPrice.trim()) {
      Alert.alert('Required', 'Please enter a starting price');
      return;
    }

    Haptics.trigger('notificationSuccess');
    Alert.alert(
      'Shoutout Created',
      'Your shoutout auction is ready! Fans can now bid for personal shoutouts.',
      [
        {
          text: 'Go Live',
          onPress: () => {
            // Navigate to shoutout live screen
            (navigation as any).navigate('ShoutoutLive', {
              streamId: `shoutout-${Date.now()}`,
              hostName: user?.fullName || user?.firstName || 'You',
              hostAvatar: user?.avatar,
            });
          },
        },
        { text: 'Later', style: 'cancel', onPress: () => navigation.goBack() },
      ]
    );
  };

  return (
     <SafeAreaView style={styles.safeArea} edges={['top']}>
    <View style={[styles.container, isDark ? styles.containerDark : styles.containerLight]}>
     
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={[styles.backButton, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(61,107,214,0.1)' }]}
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <Icon name="chevron-back" size={22} color={isDark ? colors.neutral.white : colors.neutral[800]} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: isDark ? colors.neutral.white : colors.neutral.black }]}>
            Create Shoutout Auction
          </Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {/* Info Card */}
          <View style={[styles.infoCard, { backgroundColor: isDark ? 'rgba(0,229,255,0.1)' : 'rgba(61,107,214,0.1)' }]}>
            <Icon name="megaphone-outline" size={32} color={colors.accent.cyan} />
            <Text style={[styles.infoTitle, { color: isDark ? colors.neutral.white : colors.neutral.black }]}>
              Shoutout Auction
            </Text>
            <Text style={[styles.infoText, { color: isDark ? colors.neutral[300] : colors.neutral.black }]}>
              Create a live auction where fans bid for personalized video shoutouts. Set your starting price and let the bidding begin!
            </Text>
          </View>

          {/* Title Input */}
          <View style={styles.inputSection}>
            <Text style={[styles.label, { color: isDark ? colors.neutral.white : colors.neutral.black }]}>Shoutout Title *</Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : colors.neutral[100],
                  color: isDark ? colors.neutral.white : colors.neutral[900],
                  borderColor: isDark ? 'rgba(0,229,255,0.3)' : colors.neutral[200],
                },
              ]}
              placeholder="e.g. Birthday Shoutout, Motivation Video"
              placeholderTextColor={colors.neutral[500]}
              value={title}
              onChangeText={setTitle}
            />
          </View>

          {/* Description Input */}
          <View style={styles.inputSection}>
            <Text style={[styles.label, { color: isDark ? colors.neutral.white : colors.neutral.black }]}>Description</Text>
            <TextInput
              style={[
                styles.input,
                styles.textArea,
                {
                  backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : colors.neutral[100],
                  color: isDark ? colors.neutral.white : colors.neutral[900],
                  borderColor: isDark ? 'rgba(0,229,255,0.3)' : colors.neutral[200],
                },
              ]}
              placeholder="Describe what fans will get in their shoutout..."
              placeholderTextColor={colors.neutral[500]}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
            />
          </View>

          {/* Starting Price */}
          <View style={styles.inputSection}>
            <Text style={[styles.label, { color: isDark ? colors.neutral.white : colors.neutral.black }]}>Starting Price (USD) *</Text>
            <View style={[
              styles.priceContainer,
              {
                backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : colors.neutral[100],
                borderColor: isDark ? 'rgba(0,229,255,0.3)' : colors.neutral[200],
              },
            ]}>
              <Text style={[styles.currencySymbol, { color: isDark ? colors.neutral.white : colors.neutral.black }]}>$</Text>
              <TextInput
                style={[styles.priceInput, { color: isDark ? colors.neutral.white : colors.neutral[900] }]}
                placeholder="50"
                placeholderTextColor={colors.neutral[500]}
                value={startingPrice}
                onChangeText={setStartingPrice}
                keyboardType="decimal-pad"
              />
            </View>
          </View>

          {/* Max Slots */}
          <View style={styles.inputSection}>
            <Text style={[styles.label, { color: isDark ? colors.neutral.white : colors.neutral.black }]}>Max Slots Available</Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : colors.neutral[100],
                  color: isDark ? colors.neutral.white : colors.neutral[900],
                  borderColor: isDark ? 'rgba(0,229,255,0.3)' : colors.neutral[200],
                },
              ]}
              placeholder="e.g. 5"
              placeholderTextColor={colors.neutral[500]}
              value={maxSlots}
              onChangeText={setMaxSlots}
              keyboardType="number-pad"
            />
          </View>

          {/* Duration */}
          <View style={styles.inputSection}>
            <Text style={[styles.label, { color: isDark ? colors.neutral.white : colors.neutral.black }]}>Shoutout Duration (minutes)</Text>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : colors.neutral[100],
                  color: isDark ? colors.neutral.white : colors.neutral[900],
                  borderColor: isDark ? 'rgba(0,229,255,0.3)' : colors.neutral[200],
                },
              ]}
              placeholder="e.g. 2"
              placeholderTextColor={colors.neutral[500]}
              value={duration}
              onChangeText={setDuration}
              keyboardType="number-pad"
            />
          </View>
        </ScrollView>

        {/* Fixed footer: Create button always fully visible */}
        <View style={[styles.footer, { paddingBottom: insets.bottom + spacing[8] }]}>
          <TouchableOpacity
            style={styles.createButton}
            onPress={handleCreateShoutout}
            activeOpacity={0.8}
            disabled={!title.trim() || !startingPrice.trim()}
          >
            <View
              style={[
                styles.createButtonInner,
                !title.trim() || !startingPrice.trim() ? styles.createButtonInnerDisabled : styles.createButtonInnerEnabled,
              ]}
            >
              <Icon name="megaphone" size={20} color={colors.neutral.black} />
              <Text style={styles.createButtonText}>Create Shoutout Auction</Text>
            </View>
          </TouchableOpacity>
        </View>
      
    </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingBottom: spacing[4],
  },
  containerLight: {
    backgroundColor: '#F5F0FF',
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
    paddingHorizontal: spacing[5],
    paddingTop: spacing[4],
    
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
    fontWeight: '800',
    textAlign: 'center',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: spacing[5],
    paddingBottom: spacing[8],
  },
  footer: {
    paddingHorizontal: spacing[5],
    paddingTop: spacing[4],
  },
  infoCard: {
    borderRadius: borderRadius['2xl'],
    padding: spacing[5],
    alignItems: 'center',
    marginBottom: spacing[6],
    borderWidth: 1,
    borderColor: 'rgba(0,229,255,0.3)',
  },
  infoTitle: {
    ...typography.styles.h6,
    fontWeight: '700',
    marginTop: spacing[2],
    marginBottom: spacing[1],
  },
  infoText: {
    ...typography.styles.bodySmall,
    textAlign: 'center',
    lineHeight: 20,
  },
  inputSection: {
    marginBottom: spacing[5],
  },
  label: {
    ...typography.styles.bodySmall,
    fontWeight: '700',
    marginBottom: spacing[2],
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontSize: 12,
  },
  input: {
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    ...typography.styles.body,
    borderWidth: 1.5,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing[4],
    borderWidth: 1.5,
  },
  currencySymbol: {
    ...typography.styles.body,
    fontWeight: '600',
    marginRight: spacing[2],
  },
  priceInput: {
    flex: 1,
    ...typography.styles.body,
    paddingVertical: spacing[3],
  },
  createButton: {
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
  },
  createButtonInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[4],
    gap: spacing[2],
  },
  createButtonInnerEnabled: {
    backgroundColor: colors.accent.cyan,
  },
  createButtonInnerDisabled: {
    backgroundColor: '#4a4a4a',
  },
  createButtonText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '700',
  },
});
