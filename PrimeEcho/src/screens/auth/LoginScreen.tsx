/**
 * Login Screen
 * Modern authentication with smooth animations and great UX
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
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
  useColorScheme,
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

type LoginScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Login'>;

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const BUTTON_GRADIENT = ['#007bff', '#00c6ff'];
const GLOSSY_BLACK_GRADIENT = colors.gradients.glossyBlack;

export const LoginScreen: React.FC = () => {
  const navigation = useNavigation<LoginScreenNavigationProp>();
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  
  const setUser = useUserStore((state) => state.setUser);
  const setAuthenticated = useUserStore((state) => state.setAuthenticated);
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const formSlideAnim = useRef(new Animated.Value(50)).current;
  const formFadeAnim = useRef(new Animated.Value(0)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;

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

  const handleLogin = useCallback(async () => {
    if (!email || !password) {
      Haptics.trigger('notificationError');
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    animateButtonPress();
    setLoading(true);
    
    try {
      Haptics.trigger('impactMedium');
      
      const response = await userService.login(email, password);
      const apiUser: any = response.user;

      const fullName =
        apiUser.fullName ||
        [apiUser.firstName, apiUser.lastName].filter(Boolean).join(' ') ||
        apiUser.email;

      setUser({
        id: apiUser.id,
        email: apiUser.email,
        fullName,
        firstName: apiUser.firstName,
        lastName: apiUser.lastName,
        accountType: apiUser.accountType,
        avatar: apiUser.avatar,
        preferences: apiUser.preferences || {
          notifications: { email: true, push: true, sms: false },
          theme: 'auto',
          language: 'en',
          currency: 'USD',
        },
        createdAt: apiUser.createdAt || new Date().toISOString(),
        updatedAt: apiUser.updatedAt || new Date().toISOString(),
      });
      setAuthenticated(true);
      Haptics.trigger('notificationSuccess');
      
      // The AppNavigator will automatically navigate based on authentication state
      // The NavigationContainer key change will handle the navigation
    } catch (error: any) {
      Alert.alert('Login Failed', error.message || 'Please check your credentials and try again');
      Haptics.trigger('notificationError');
    } finally {
      setLoading(false);
    }
  }, [email, password, animateButtonPress, setUser, setAuthenticated]);

  const handleBiometricLogin = useCallback(() => {
    Haptics.trigger('impactMedium');
    Alert.alert('Biometric Login', 'Biometric authentication coming soon');
  }, []);

  const handleSocialLogin = useCallback((provider: string) => {
    Haptics.trigger('impactLight');
    Alert.alert('Social Login', `${provider} login coming soon`);
  }, []);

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
            {/* Header with animation */}
            <Animated.View
              style={[
                styles.header,
                {
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }],
                },
              ]}
            >
              <View style={styles.logoContainer}>
                <LinearGradient
                  colors={['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
                  style={styles.logoGradient}
                >
                  <Icon name="bag-handle" size={40} color={colors.neutral.white} />
                </LinearGradient>
              </View>
              <Text style={styles.title}>Welcome Back</Text>
              <Text style={styles.subtitle}>
                Sign in to your account to continue
              </Text>
            </Animated.View>

            {/* Form with animation */}
            <Animated.View
              style={[
                styles.form,
                {
                  opacity: formFadeAnim,
                  transform: [{ translateY: formSlideAnim }],
                },
              ]}
            >
              <Input
                label="Email"
                placeholder="Enter your email"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
              />

              <Input
                label="Password"
                placeholder="Enter your password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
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

              <TouchableOpacity 
                style={styles.forgotPassword}
                onPress={() => navigation.navigate('ForgotPassword')}
                activeOpacity={0.7}
              >
                <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
              </TouchableOpacity>

              <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
                <TouchableOpacity
                  style={[styles.loginButton, loading && styles.loginButtonDisabled]}
                  onPress={handleLogin}
                  disabled={loading}
                  activeOpacity={0.9}
                >
                  <LinearGradient
                    colors={['#262626', '#0a0a0a', '#262626']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.loginButtonGradient}
                  >
                    {loading ? (
                      <Text style={styles.loginButtonText}>Signing in...</Text>
                    ) : (
                      <View style={styles.loginButtonContent}>
                        <Text style={styles.loginButtonText}>Sign In</Text>
                        <Icon name="arrow-forward" size={20} color={colors.neutral.white} />
                      </View>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </Animated.View>

              {/* Biometric Login */}
              <TouchableOpacity
                style={styles.biometricButton}
                onPress={handleBiometricLogin}
                activeOpacity={0.7}
              >
                <Icon name="finger-print-outline" size={20} color={colors.light.buttonPrimary} />
                <Text style={styles.biometricText}>Use Biometric</Text>
              </TouchableOpacity>

              {/* Divider */}
              <View style={styles.divider}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>OR</Text>
                <View style={styles.dividerLine} />
              </View>

              {/* Social Login */}
              <View style={styles.socialContainer}>
                <TouchableOpacity
                  style={styles.socialButton}
                  onPress={() => handleSocialLogin('Google')}
                  activeOpacity={0.7}
                >
                  <Icon name="logo-google" size={24} color={colors.neutral[800]} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.socialButton}
                  onPress={() => handleSocialLogin('Apple')}
                  activeOpacity={0.7}
                >
                  <Icon name="logo-apple" size={24} color={colors.neutral[800]} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.socialButton}
                  onPress={() => handleSocialLogin('Facebook')}
                  activeOpacity={0.7}
                >
                  <Icon name="logo-facebook" size={24} color="#1877F2" />
                </TouchableOpacity>
              </View>
            </Animated.View>

            {/* Sign Up Link */}
            <Animated.View
              style={[
                styles.footer,
                {
                  opacity: formFadeAnim,
                },
              ]}
            >
              <Text style={styles.footerText}>Don't have an account? </Text>
              <TouchableOpacity 
                onPress={() => navigation.navigate('Signup')}
                activeOpacity={0.7}
                style={styles.footerButton}
              >
                <Text style={styles.footerLink}>Sign Up</Text>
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
    justifyContent: 'flex-start',
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing[8],
  },
  logoContainer: {
    marginBottom: spacing[6],
  },
  logoGradient: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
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
    paddingBottom: spacing[8],
    paddingTop: spacing[8],
    paddingHorizontal: spacing[6],
    marginBottom: spacing[6],
    borderWidth: 0,
    ...shadows.lg,
    shadowOpacity: 0.08,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    marginBottom: spacing[6],
    paddingVertical: spacing[1],
  },
  forgotPasswordText: {
    ...typography.styles.bodySmall,
    color: colors.primary[500],
    fontWeight: '600',
    fontSize: 14,
  },
  loginButton: {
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
  loginButtonDisabled: {
    opacity: 0.7,
  },
  loginButtonGradient: {
    flex: 1,
    width: '100%',
    minHeight: 60,
    paddingVertical: spacing[1],
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
  },
  loginButtonText: {
    ...typography.styles.button,
    color: colors.neutral.white,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  biometricButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[3],
    marginBottom: spacing[4],
  },
  biometricText: {
    ...typography.styles.body,
    color: colors.light.buttonPrimary,
    fontWeight: '600',
    marginLeft: spacing[2],
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing[2],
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
    marginTop: spacing[2],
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
