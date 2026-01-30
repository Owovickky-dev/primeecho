/**
 * Edit Profile Screen
 * Clean, crypto-grade profile editing interface
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  useColorScheme,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import * as Haptics from 'react-native-haptic-feedback';
import { useUserStore, userService } from '../../services';
import { launchImageLibrary } from 'react-native-image-picker';

export const EditProfileScreen: React.FC = () => {
  const navigation = useNavigation();
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const user = useUserStore((state) => state.user);
  
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phoneNumber || '');
  const [bio, setBio] = useState('Live commerce enthusiast 🛍️');
  const [avatar, setAvatar] = useState(user?.avatar || 'https://images.pexels.com/photos/415829/pexels-photo-415829.jpeg');
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Prepare data for FormData update
      const updateData: {
        bio?: string;
        avatar?: string;
        coverImage?: string;
        categories?: string[];
      } = {};

      if (bio.trim()) {
        updateData.bio = bio.trim();
      }

      // Only include avatar if it's a local file (starts with file://)
      if (avatar && avatar.startsWith('file://')) {
        updateData.avatar = avatar;
      }

      if (coverImage) {
        updateData.coverImage = coverImage;
      }

      if (categories.length > 0) {
        updateData.categories = categories;
      }

      // Update profile with FormData
      await userService.updateProfileFormData(updateData);

      // Also update basic profile fields if needed
      if (firstName || lastName || email || phone) {
        await userService.updateProfile({
          firstName: firstName || undefined,
          lastName: lastName || undefined,
          email: email || undefined,
          phoneNumber: phone || undefined,
        });
      }

      Haptics.trigger('notificationSuccess');
      Alert.alert('Success', 'Profile updated successfully');
      navigation.goBack();
    } catch (error: any) {
      console.error('Error updating profile:', error);
      Alert.alert('Error', error.message || 'Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangeAvatar = async () => {
    Haptics.trigger('impactLight');
    const result = await launchImageLibrary({
      mediaType: 'photo',
      quality: 0.8,
    });
    
    if (result.assets && result.assets[0].uri) {
      setAvatar(result.assets[0].uri);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[
        styles.container,
        { backgroundColor: isDark ? '#0A0A0F' : '#F8FAFC' },
      ]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Header */}
        <View
          style={[
            styles.header,
            isDark
              ? { backgroundColor: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.08)' }
              : { backgroundColor: colors.neutral.white, borderColor: colors.neutral[200] },
          ]}
        >
          <TouchableOpacity
            style={styles.backButton}
            activeOpacity={0.7}
            onPress={() => {
              Haptics.trigger('impactLight');
              navigation.goBack();
            }}
          >
            <View
              style={[
                styles.iconButton,
                isDark
                  ? { backgroundColor: 'rgba(255,255,255,0.05)' }
                  : { backgroundColor: colors.neutral[100] },
              ]}
            >
              <Icon
                name="chevron-back"
                size={24}
                color={isDark ? colors.neutral.white : colors.neutral.black}
              />
            </View>
          </TouchableOpacity>
          <Text
            style={[
              styles.headerTitle,
              isDark ? { color: colors.neutral.white } : { color: colors.neutral.black },
            ]}
          >
            Edit Profile
          </Text>
          <TouchableOpacity
            style={styles.saveButton}
            activeOpacity={0.7}
            onPress={handleSave}
          >
            <View style={[styles.saveButtonInner, { backgroundColor: colors.primary[500] }]}>
              <Icon name="checkmark" size={20} color={colors.neutral.white} />
            </View>
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentInner}
          showsVerticalScrollIndicator={false}
        >
          {/* Avatar Section */}
          <View style={styles.avatarSection}>
            <TouchableOpacity
              style={styles.avatarWrapper}
              activeOpacity={0.8}
              onPress={handleChangeAvatar}
            >
              <Image source={{ uri: avatar }} style={styles.avatar} />
              <View style={styles.avatarOverlay}>
                <View style={styles.cameraIcon}>
                  <Icon name="camera" size={20} color={colors.neutral.white} />
                </View>
              </View>
            </TouchableOpacity>
            <Text
              style={[
                styles.changeAvatarText,
                isDark ? { color: colors.primary[400] } : { color: colors.primary[500] },
              ]}
            >
              Change Avatar
            </Text>
          </View>

          {/* Personal Information */}
          <View style={styles.section}>
            <Text
              style={[
                styles.sectionTitle,
                isDark ? { color: colors.neutral[500] } : { color: colors.neutral[600] },
              ]}
            >
              PERSONAL INFORMATION
            </Text>
            
            <View
              style={[
                styles.inputCard,
                isDark
                  ? { backgroundColor: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.08)' }
                  : { backgroundColor: colors.neutral.white, borderColor: colors.neutral[200] },
              ]}
            >
              <View style={styles.inputGroup}>
                <Text
                  style={[
                    styles.inputLabel,
                    isDark ? { color: colors.neutral[400] } : { color: colors.neutral[600] },
                  ]}
                >
                  First Name
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    isDark ? { color: colors.neutral.white } : { color: colors.neutral.black },
                  ]}
                  value={firstName}
                  onChangeText={setFirstName}
                  placeholder="Enter first name"
                  placeholderTextColor={colors.neutral[500]}
                />
              </View>

              <View style={styles.divider} />

              <View style={styles.inputGroup}>
                <Text
                  style={[
                    styles.inputLabel,
                    isDark ? { color: colors.neutral[400] } : { color: colors.neutral[600] },
                  ]}
                >
                  Last Name
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    isDark ? { color: colors.neutral.white } : { color: colors.neutral.black },
                  ]}
                  value={lastName}
                  onChangeText={setLastName}
                  placeholder="Enter last name"
                  placeholderTextColor={colors.neutral[500]}
                />
              </View>
            </View>
          </View>

          {/* Contact Information */}
          <View style={styles.section}>
            <Text
              style={[
                styles.sectionTitle,
                isDark ? { color: colors.neutral[500] } : { color: colors.neutral[600] },
              ]}
            >
              CONTACT INFORMATION
            </Text>
            
            <View
              style={[
                styles.inputCard,
                isDark
                  ? { backgroundColor: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.08)' }
                  : { backgroundColor: colors.neutral.white, borderColor: colors.neutral[200] },
              ]}
            >
              <View style={styles.inputGroup}>
                <Text
                  style={[
                    styles.inputLabel,
                    isDark ? { color: colors.neutral[400] } : { color: colors.neutral[600] },
                  ]}
                >
                  Email
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    isDark ? { color: colors.neutral.white } : { color: colors.neutral.black },
                  ]}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Enter email"
                  placeholderTextColor={colors.neutral[500]}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.divider} />

              <View style={styles.inputGroup}>
                <Text
                  style={[
                    styles.inputLabel,
                    isDark ? { color: colors.neutral[400] } : { color: colors.neutral[600] },
                  ]}
                >
                  Phone Number
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    isDark ? { color: colors.neutral.white } : { color: colors.neutral.black },
                  ]}
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="Enter phone number"
                  placeholderTextColor={colors.neutral[500]}
                  keyboardType="phone-pad"
                />
              </View>
            </View>
          </View>

          {/* About */}
          <View style={styles.section}>
            <Text
              style={[
                styles.sectionTitle,
                isDark ? { color: colors.neutral[500] } : { color: colors.neutral[600] },
              ]}
            >
              ABOUT
            </Text>
            
            <View
              style={[
                styles.inputCard,
                isDark
                  ? { backgroundColor: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.08)' }
                  : { backgroundColor: colors.neutral.white, borderColor: colors.neutral[200] },
              ]}
            >
              <View style={styles.inputGroup}>
                <Text
                  style={[
                    styles.inputLabel,
                    isDark ? { color: colors.neutral[400] } : { color: colors.neutral[600] },
                  ]}
                >
                  Bio
                </Text>
                <TextInput
                  style={[
                    styles.textArea,
                    isDark ? { color: colors.neutral.white } : { color: colors.neutral.black },
                  ]}
                  value={bio}
                  onChangeText={setBio}
                  placeholder="Tell us about yourself"
                  placeholderTextColor={colors.neutral[500]}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              </View>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[4],
    marginHorizontal: spacing[4],
    marginTop: spacing[3],
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    marginBottom: spacing[4],
  },
  backButton: {},
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...typography.styles.h5,
    fontWeight: '700',
  },
  saveButton: {},
  saveButtonInner: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  contentInner: {
    paddingBottom: spacing[8],
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: spacing[6],
  },
  avatarWrapper: {
    position: 'relative',
    marginBottom: spacing[2],
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  avatarOverlay: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary[500],
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.neutral.white,
  },
  cameraIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  changeAvatarText: {
    ...typography.styles.bodySmall,
    fontWeight: '600',
  },
  section: {
    marginBottom: spacing[5],
  },
  sectionTitle: {
    ...typography.styles.caption,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    paddingHorizontal: spacing[4],
    marginBottom: spacing[2],
  },
  inputCard: {
    marginHorizontal: spacing[4],
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  inputGroup: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
  },
  inputLabel: {
    ...typography.styles.bodySmall,
    fontWeight: '600',
    marginBottom: spacing[2],
  },
  input: {
    ...typography.styles.body,
    fontWeight: '500',
  },
  textArea: {
    ...typography.styles.body,
    fontWeight: '500',
    minHeight: 80,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
});

