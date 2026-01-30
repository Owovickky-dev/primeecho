/**
 * Contact Support Screen
 * Reach support from Settings
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, useColorScheme, TextInput, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import * as Haptics from 'react-native-haptic-feedback';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { RootStackParamList } from '../../navigation/AppNavigator';

type NavProp = StackNavigationProp<RootStackParamList, 'ContactSupport'>;

export const ContactSupportScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const isDark = useColorScheme() === 'dark';
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const handleSend = () => {
    Haptics.trigger('impactMedium');
    if (!subject.trim() || !message.trim()) {
      Alert.alert('Required', 'Please fill in subject and message.');
      return;
    }
    Alert.alert('Message sent', 'We\'ll get back to you as soon as possible.');
    setSubject('');
    setMessage('');
  };

  return (
    <SafeAreaView style={[styles.safe, isDark && styles.safeDark]} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => { Haptics.trigger('impactLight'); navigation.goBack(); }} style={styles.backBtn}>
          <Icon name="chevron-back" size={24} color={isDark ? colors.neutral.white : colors.neutral[900]} />
        </TouchableOpacity>
        <Text style={[styles.title, isDark && styles.titleDark]}>Contact Support</Text>
        <View style={styles.placeholder} />
      </View>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={80}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <Text style={[styles.label, isDark && styles.titleDark]}>Subject</Text>
          <TextInput
            style={[styles.input, isDark && styles.inputDark]}
            placeholder="e.g. Order issue"
            placeholderTextColor={colors.neutral[500]}
            value={subject}
            onChangeText={setSubject}
          />
          <Text style={[styles.label, isDark && styles.titleDark, { marginTop: spacing[4] }]}>Message</Text>
          <TextInput
            style={[styles.input, styles.textArea, isDark && styles.inputDark]}
            placeholder="Describe your issue or question..."
            placeholderTextColor={colors.neutral[500]}
            value={message}
            onChangeText={setMessage}
            multiline
            numberOfLines={5}
          />
          <TouchableOpacity style={[styles.sendBtn, isDark && styles.sendBtnDark]} onPress={handleSend} activeOpacity={0.8}>
            <Text style={styles.sendBtnText}>Send message</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.neutral[50] },
  safeDark: { backgroundColor: colors.neutral.black },
  flex: { flex: 1 },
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
  label: { ...typography.styles.bodySmall, fontWeight: '600', color: colors.neutral[700], marginBottom: spacing[2] },
  input: {
    backgroundColor: colors.neutral.white,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    ...typography.styles.body,
    color: colors.neutral[900],
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  inputDark: { backgroundColor: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.12)', color: colors.neutral.white },
  textArea: { minHeight: 120, textAlignVertical: 'top' },
  sendBtn: {
    marginTop: spacing[6],
    backgroundColor: colors.primary[500],
    borderRadius: borderRadius.lg,
    paddingVertical: spacing[4],
    alignItems: 'center',
  },
  sendBtnDark: { backgroundColor: colors.primary[500] },
  sendBtnText: { ...typography.styles.body, fontWeight: '700', color: colors.neutral.white },
});
