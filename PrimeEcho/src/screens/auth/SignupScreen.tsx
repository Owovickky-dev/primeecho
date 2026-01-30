/**
 * Signup Screen
 * Modern registration with smooth animations and real-time validation
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
  Alert,
  Animated,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'react-native-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { Input } from '../../components/common/Input';
import { useUserStore, userService } from '../../services';
import { RootStackParamList } from '../../navigation/AppNavigator';
import * as Haptics from 'react-native-haptic-feedback';

type SignupScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Signup'>;

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const BUTTON_GRADIENT = ['#007bff', '#00c6ff'];
const GLOSSY_BLACK_GRADIENT = colors.gradients.glossyBlack;

export const SignupScreen: React.FC = () => {
  const navigation = useNavigation<SignupScreenNavigationProp>();
  const setUser = useUserStore((state) => state.setUser);
  
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const formSlideAnim = useRef(new Animated.Value(50)).current;
  const formFadeAnim = useRef(new Animated.Value(0)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;
  const checkboxScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Staggered entrance animations
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(formFadeAnim, {
          toValue: 1,
          duration: 350,
          useNativeDriver: true,
        }),
        Animated.spring(formSlideAnim, {
          toValue: 0,
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, []);

  // Real-time validation
  const validateField = useCallback((field: string, value: string) => {
    let error = '';
    
    switch (field) {
      case 'firstName':
        if (!value.trim()) error = 'First name is required';
        break;
      case 'lastName':
        if (!value.trim()) error = 'Last name is required';
        break;
      case 'email':
        if (!value.trim()) {
          error = 'Email is required';
        } else if (!/\S+@\S+\.\S+/.test(value)) {
          error = 'Please enter a valid email';
        }
        break;
      case 'password':
        if (!value) {
          error = 'Password is required';
        } else if (value.length < 8) {
          error = 'Password must be at least 8 characters';
        }
        break;
      case 'confirmPassword':
        if (value !== formData.password) {
          error = 'Passwords do not match';
        }
        break;
    }
    
    return error;
  }, [formData.password]);

  const handleFieldChange = useCallback((field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Validate on change if field was touched
    if (touched[field]) {
      const error = validateField(field, value);
      setErrors(prev => ({ ...prev, [field]: error }));
    }
  }, [touched, validateField]);

  const handleFieldBlur = useCallback((field: string) => {
    setTouched(prev => ({ ...prev, [field]: true }));
    const error = validateField(field, formData[field as keyof typeof formData]);
    setErrors(prev => ({ ...prev, [field]: error }));
  }, [formData, validateField]);

  const animateButtonPress = useCallback(() => {
    Animated.sequence([
      Animated.timing(buttonScale, {
        toValue: 0.97,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.spring(buttonScale, {
        toValue: 1,
        tension: 300,
        friction: 10,
        useNativeDriver: true,
      }),
    ]).start();
  }, [buttonScale]);

  const animateCheckbox = useCallback(() => {
    Animated.sequence([
      Animated.timing(checkboxScale, {
        toValue: 0.85,
        duration: 80,
        useNativeDriver: true,
      }),
      Animated.spring(checkboxScale, {
        toValue: 1,
        tension: 300,
        friction: 10,
        useNativeDriver: true,
      }),
    ]).start();
  }, [checkboxScale]);

  const validateForm = useCallback(() => {
    const newErrors: Record<string, string> = {};
    
    Object.keys(formData).forEach(field => {
      const error = validateField(field, formData[field as keyof typeof formData]);
      if (error) newErrors[field] = error;
    });

    if (!acceptedTerms) {
      Alert.alert('Terms Required', 'Please accept the terms and conditions');
      return false;
    }

    setErrors(newErrors);
    setTouched({
      firstName: true,
      lastName: true,
      email: true,
      password: true,
      confirmPassword: true,
    });
    
    return Object.keys(newErrors).length === 0;
  }, [formData, acceptedTerms, validateField]);

  const handleSignup = useCallback(async () => {
    if (!validateForm()) {
      Haptics.trigger('notificationError');
      return;
    }

    animateButtonPress();
    setLoading(true);
    
    try {
      Haptics.trigger('impactMedium');
      
      const response = await userService.signup({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        password: formData.password,
        confirmPassword: formData.confirmPassword,
      });

      setUser({
        id: response.user.id,
        email: response.user.email,
        fullName: `${formData.firstName} ${formData.lastName}`,
        preferences: response.user.preferences || {
          notifications: { email: true, push: true, sms: false },
          theme: 'auto',
          language: 'en',
          currency: 'USD',
        },
        createdAt: response.user.createdAt || new Date().toISOString(),
        updatedAt: response.user.updatedAt || new Date().toISOString(),
      });
      Haptics.trigger('notificationSuccess');
      navigation.replace('VerifyCode', { email: formData.email });
    } catch (error: any) {
      Alert.alert('Signup Failed', error.message || 'Please try again');
      Haptics.trigger('notificationError');
    } finally {
      setLoading(false);
    }
  }, [formData, validateForm, animateButtonPress, setUser, navigation]);

  const handleSocialSignup = useCallback((provider: string) => {
    Haptics.trigger('impactLight');
    Alert.alert('Social Signup', `${provider} signup coming soon`);
  }, []);

  const toggleTerms = useCallback(() => {
    animateCheckbox();
    Haptics.trigger('impactLight');
    setAcceptedTerms(prev => !prev);
  }, [animateCheckbox]);

  // Password strength indicator
  const passwordStrength = useMemo(() => {
    const password = formData.password;
    if (!password) return { level: 0, text: '', color: colors.neutral[300] };
    
    let strength = 0;
    if (password.length >= 8) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;
    
    const levels = [
      { level: 0, text: '', color: colors.neutral[300] },
      { level: 1, text: 'Weak', color: colors.error[500] },
      { level: 2, text: 'Fair', color: colors.warning[500] },
      { level: 3, text: 'Good', color: colors.accent.teal },
      { level: 4, text: 'Strong', color: colors.success[500] },
    ];
    
    return levels[strength];
  }, [formData.password]);

  return (
    <LinearGradient
      colors={GLOSSY_BLACK_GRADIENT}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 16 : 0}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="always"
            keyboardDismissMode="on-drag"
            bounces={false}
          >
            {/* Back button */}
            <Animated.View style={{ opacity: fadeAnim }}>
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => navigation.goBack()}
                activeOpacity={0.7}
              >
                <Icon name="arrow-back" size={24} color={colors.neutral.white} />
              </TouchableOpacity>
            </Animated.View>

            {/* Header */}
            <Animated.View
              style={[
                styles.header,
                {
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }],
                },
              ]}
            >
              <Text style={styles.title}>Create Account</Text>
              <Text style={styles.subtitle}>
                Sign up to get started in a few steps
              </Text>
            </Animated.View>

            {/* Form */}
            <Animated.View
              style={[
                styles.form,
                {
                  opacity: formFadeAnim,
                  transform: [{ translateY: formSlideAnim }],
                },
              ]}
            >
              <View style={styles.nameRow}>
                <View style={styles.nameInput}>
                  <Input
                    label="First Name"
                    placeholder="First name"
                    value={formData.firstName}
                    onChangeText={(text) => handleFieldChange('firstName', text)}
                    onBlur={() => handleFieldBlur('firstName')}
                    error={errors.firstName}
                    autoCapitalize="words"
                  />
                </View>
                <View style={styles.nameInput}>
                  <Input
                    label="Last Name"
                    placeholder="Last name"
                    value={formData.lastName}
                    onChangeText={(text) => handleFieldChange('lastName', text)}
                    onBlur={() => handleFieldBlur('lastName')}
                    error={errors.lastName}
                    autoCapitalize="words"
                  />
                </View>
              </View>

              <Input
                label="Email"
                placeholder="Enter your email"
                value={formData.email}
                onChangeText={(text) => handleFieldChange('email', text)}
                onBlur={() => handleFieldBlur('email')}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                error={errors.email}
              />

              <Input
                label="Password"
                placeholder="Create a password"
                value={formData.password}
                onChangeText={(text) => handleFieldChange('password', text)}
                onBlur={() => handleFieldBlur('password')}
                secureTextEntry={!showPassword}
                error={errors.password}
                rightIcon={
                  <TouchableOpacity 
                    onPress={() => setShowPassword(!showPassword)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Icon 
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'} 
                      size={20} 
                      color={colors.neutral[600]} 
                    />
                  </TouchableOpacity>
                }
              />

              {/* Password strength indicator */}
              {formData.password.length > 0 && (
                <View style={styles.strengthContainer}>
                  <View style={styles.strengthBars}>
                    {[1, 2, 3, 4].map((level) => (
                      <View
                        key={level}
                        style={[
                          styles.strengthBar,
                          {
                            backgroundColor:
                              level <= passwordStrength.level
                                ? passwordStrength.color
                                : colors.neutral[200],
                          },
                        ]}
                      />
                    ))}
                  </View>
                  <Text style={[styles.strengthText, { color: passwordStrength.color }]}>
                    {passwordStrength.text}
                  </Text>
                </View>
              )}

              <Input
                label="Confirm Password"
                placeholder="Confirm your password"
                value={formData.confirmPassword}
                onChangeText={(text) => handleFieldChange('confirmPassword', text)}
                onBlur={() => handleFieldBlur('confirmPassword')}
                secureTextEntry={!showConfirmPassword}
                error={errors.confirmPassword}
                rightIcon={
                  <TouchableOpacity
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Icon 
                      name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'} 
                      size={20} 
                      color={colors.neutral[600]} 
                    />
                  </TouchableOpacity>
                }
              />

              {/* Terms Checkbox */}
              <TouchableOpacity
                style={styles.termsContainer}
                onPress={toggleTerms}
                activeOpacity={0.8}
              >
                <Animated.View
                  style={[
                    styles.checkbox,
                    acceptedTerms && styles.checkboxChecked,
                    { transform: [{ scale: checkboxScale }] },
                  ]}
                >
                  {acceptedTerms && (
                    <Icon name="checkmark" size={16} color={colors.neutral.white} />
                  )}
                </Animated.View>
                <Text style={styles.termsText}>
                  I agree to the{' '}
                  <Text style={styles.termsLink}>Terms & Conditions</Text> and{' '}
                  <Text style={styles.termsLink}>Privacy Policy</Text>
                </Text>
              </TouchableOpacity>

              <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
                <TouchableOpacity
                  style={[styles.signupButton, loading && styles.signupButtonDisabled]}
                  onPress={handleSignup}
                  disabled={loading}
                  activeOpacity={0.9}
                >
                  <LinearGradient
                    colors={['#262626', '#0a0a0a', '#262626']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.signupButtonGradient}
                  >
                    {loading ? (
                      <Text style={styles.signupButtonText}>Creating account...</Text>
                    ) : (
                      <View style={styles.signupButtonContent}>
                        <Text style={styles.signupButtonText}>Create Account</Text>
                        <Icon name="arrow-forward" size={20} color={colors.neutral.white} />
                      </View>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </Animated.View>

              {/* Divider */}
              <View style={styles.divider}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>OR</Text>
                <View style={styles.dividerLine} />
              </View>

              {/* Social Signup */}
              <View style={styles.socialContainer}>
                <TouchableOpacity
                  style={styles.socialButton}
                  onPress={() => handleSocialSignup('Google')}
                  activeOpacity={0.7}
                >
                  <Icon name="logo-google" size={24} color={colors.neutral[800]} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.socialButton}
                  onPress={() => handleSocialSignup('Apple')}
                  activeOpacity={0.7}
                >
                  <Icon name="logo-apple" size={24} color={colors.neutral[800]} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.socialButton}
                  onPress={() => handleSocialSignup('Facebook')}
                  activeOpacity={0.7}
                >
                  <Icon name="logo-facebook" size={24} color="#1877F2" />
                </TouchableOpacity>
              </View>
            </Animated.View>

            {/* Login Link */}
            <Animated.View style={[styles.footer, { opacity: formFadeAnim }]}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <TouchableOpacity 
                onPress={() => navigation.navigate('Login')}
                activeOpacity={0.7}
                style={styles.footerButton}
              >
                <Text style={styles.footerLink}>Sign In</Text>
              </TouchableOpacity>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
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
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: spacing[6],
    paddingBottom: spacing[20],
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[5],
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing[6],
  },
  title: {
    ...typography.styles.h1,
    color: colors.neutral.white,
    marginBottom: spacing[2],
    textAlign: 'center',
    fontSize: 32,
    fontWeight: '700',
  },
  subtitle: {
    ...typography.styles.bodyLarge,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
  },
  form: {
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius['2xl'],
    padding: spacing[6],
    marginBottom: spacing[6],
    borderWidth: 0,
    ...shadows.lg,
    shadowOpacity: 0.08,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  nameRow: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  nameInput: {
    flex: 1,
  },
  strengthContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: -spacing[2],
    marginBottom: spacing[3],
    paddingHorizontal: spacing[1],
  },
  strengthBars: {
    flexDirection: 'row',
    gap: spacing[1],
    flex: 1,
  },
  strengthBar: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  strengthText: {
    ...typography.styles.caption,
    marginLeft: spacing[3],
    fontWeight: '600',
    minWidth: 50,
  },
  termsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing[6],
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: borderRadius.base,
    borderWidth: 2,
    borderColor: colors.neutral[300],
    marginRight: spacing[3],
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: colors.light.buttonPrimary,
    borderColor: colors.light.buttonPrimary,
  },
  termsText: {
    ...typography.styles.bodySmall,
    color: colors.neutral[600],
    flex: 1,
    lineHeight: 20,
  },
  termsLink: {
    color: colors.light.buttonPrimary,
    fontWeight: '600',
  },
  signupButton: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    marginBottom: spacing[4],
    minHeight: 44,
    alignSelf: 'stretch',
    width: '100%',
    backgroundColor: '#1a1a1a',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  signupButtonDisabled: {
    opacity: 0.7,
  },
  signupButtonGradient: {
    paddingVertical: spacing[3],
   
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    minHeight: 44,
  },
  signupButtonText: {
    ...typography.styles.button,
    color: colors.neutral.white,
    fontSize: 17,
    fontWeight: '700',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing[4],
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.neutral[200],
  },
  dividerText: {
    ...typography.styles.caption,
    color: colors.neutral[400],
    marginHorizontal: spacing[4],
    fontWeight: '500',
  },
  socialContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing[4],
  },
  socialButton: {
    width: 56,
    height: 56,
    borderRadius: borderRadius.full,
    backgroundColor: colors.neutral[50],
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.neutral[200],
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing[6],
    marginBottom: spacing[8],
  },
  footerText: {
    ...typography.styles.body,
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 15,
  },
  footerButton: {
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    borderRadius: borderRadius.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  footerLink: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '700',
    fontSize: 15,
  },
});
