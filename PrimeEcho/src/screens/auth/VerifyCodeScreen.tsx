/**
 * Verify Code Screen
 * Email verification with smooth OTP input and animations
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  Keyboard,
  useColorScheme,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'react-native-linear-gradient';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { userService } from '../../services';
import * as Haptics from 'react-native-haptic-feedback';

type VerifyCodeScreenRouteProp = RouteProp<RootStackParamList, 'VerifyCode'>;
type VerifyCodeScreenNavigationProp = StackNavigationProp<RootStackParamList, 'VerifyCode'>;

const BUTTON_GRADIENT = ['#007bff', '#00c6ff'];

export const VerifyCodeScreen: React.FC = () => {
  const navigation = useNavigation<VerifyCodeScreenNavigationProp>();
  const route = useRoute<VerifyCodeScreenRouteProp>();
  const email = route.params?.email || '';
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const inputRefs = useRef<(TextInput | null)[]>([]);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const iconScale = useRef(new Animated.Value(0)).current;
  const codeAnimations = useRef(
    Array(6).fill(null).map(() => new Animated.Value(0))
  ).current;
  const buttonScale = useRef(new Animated.Value(1)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;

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
      Animated.spring(iconScale, {
        toValue: 1,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      // Staggered code inputs animation
      Animated.stagger(
        60,
        codeAnimations.map(anim =>
          Animated.spring(anim, {
            toValue: 1,
            tension: 100,
            friction: 8,
            useNativeDriver: true,
          })
        )
      ),
    ]).start();
  }, []);

  useEffect(() => {
    if (timer > 0) {
      const interval = setInterval(() => {
        setTimer((prev) => {
          if (prev <= 1) {
            setCanResend(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [timer]);

  const shakeInputs = useCallback(() => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  }, [shakeAnim]);

  const handleCodeChange = useCallback((text: string, index: number) => {
    if (text && !/^\d+$/.test(text)) {
      return;
    }

    const newCode = [...code];
    newCode[index] = text.slice(-1);
    setCode(newCode);

    if (text && index < 5) {
      inputRefs.current[index + 1]?.focus();
      setActiveIndex(index + 1);
    }

    if (text && index === 5) {
      Keyboard.dismiss();
      const fullCode = newCode.join('');
      if (fullCode.length === 6) {
        handleVerify(fullCode);
      }
    }
  }, [code]);

  const handleKeyPress = useCallback((key: string, index: number) => {
    if (key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
      setActiveIndex(index - 1);
    }
  }, [code]);

  const handleInputFocus = useCallback((index: number) => {
    setActiveIndex(index);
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

  const handleVerify = useCallback(async (verificationCode?: string) => {
    const codeToVerify = verificationCode || code.join('');
    
    if (codeToVerify.length !== 6) {
      Haptics.trigger('notificationError');
      shakeInputs();
      Alert.alert('Invalid Code', 'Please enter the complete 6-digit code');
      return;
    }

    animateButtonPress();
    setLoading(true);
    
    try {
      Haptics.trigger('impactMedium');
      
      const response = await userService.verifyEmail(email, codeToVerify);
      
      Haptics.trigger('notificationSuccess');
      navigation.replace('Interests', { email });
    } catch (error: any) {
      Alert.alert('Verification Failed', error.message || 'Invalid code. Please try again.');
      Haptics.trigger('notificationError');
      shakeInputs();
      setCode(['', '', '', '', '', '']);
      setActiveIndex(0);
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  }, [code, email, navigation, animateButtonPress, shakeInputs]);

  const handleResendCode = useCallback(async () => {
    if (!canResend) return;

    try {
      Haptics.trigger('impactLight');
      
      setTimer(60);
      setCanResend(false);
      setCode(['', '', '', '', '', '']);
      setActiveIndex(0);
      inputRefs.current[0]?.focus();
      Alert.alert('Code Sent', 'A new verification code has been sent to your email');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to resend code. Please try again.');
    }
  }, [canResend]);

  const isCodeComplete = code.every(digit => digit !== '');

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: isDark ? colors.dark.background : colors.light.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.content}>
          {/* Header */}
          <Animated.View style={{ opacity: fadeAnim }}>
            <TouchableOpacity
              style={[styles.backButton, { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.05)' }]}
              onPress={() => navigation.goBack()}
              activeOpacity={0.7}
            >
              <Icon name="arrow-back" size={24} color={isDark ? colors.neutral.white : colors.neutral[900]} />
            </TouchableOpacity>
          </Animated.View>

          <Animated.View
            style={[
              styles.header,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <Animated.View
              style={[
                styles.iconContainer,
                { transform: [{ scale: iconScale }] },
              ]}
            >
              <LinearGradient
                colors={BUTTON_GRADIENT}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.iconGradient}
              >
                <Icon name="mail" size={40} color={colors.neutral.white} />
              </LinearGradient>
            </Animated.View>
            <Text style={[styles.title, { color: isDark ? colors.neutral.white : colors.neutral[900] }]}>
              Verify Your Email
            </Text>
            <Text style={[styles.subtitle, { color: isDark ? 'rgba(255, 255, 255, 0.8)' : colors.neutral[600] }]}>
              We've sent a 6-digit code to{'\n'}
              <Text style={[styles.emailText, { color: isDark ? colors.neutral.white : '#007bff' }]}>{email}</Text>
            </Text>
          </Animated.View>

          {/* Code Input */}
          <Animated.View
            style={[
              styles.codeContainer,
              { transform: [{ translateX: shakeAnim }] },
            ]}
          >
            {code.map((digit, index) => (
              <Animated.View
                key={index}
                style={[
                  {
                    opacity: codeAnimations[index],
                    transform: [
                      {
                        scale: codeAnimations[index].interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.5, 1],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <TextInput
                  ref={(ref) => {
                    inputRefs.current[index] = ref;
                  }}
                  style={[
                    styles.codeInput,
                    {
                      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.03)',
                      borderColor: activeIndex === index
                        ? '#007bff'
                        : digit
                        ? '#00c6ff'
                        : isDark
                        ? 'rgba(255, 255, 255, 0.2)'
                        : colors.neutral[300],
                      color: isDark ? colors.neutral.white : colors.neutral[900],
                    },
                    activeIndex === index && styles.codeInputActive,
                  ]}
                  value={digit}
                  onChangeText={(text) => handleCodeChange(text, index)}
                  onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
                  onFocus={() => handleInputFocus(index)}
                  keyboardType="number-pad"
                  maxLength={1}
                  selectTextOnFocus
                  autoFocus={index === 0}
                  placeholderTextColor={isDark ? 'rgba(255, 255, 255, 0.3)' : colors.neutral[400]}
                />
              </Animated.View>
            ))}
          </Animated.View>

          {/* Resend Code */}
          <Animated.View style={[styles.resendContainer, { opacity: fadeAnim }]}>
            <Text style={[styles.resendText, { color: isDark ? 'rgba(255, 255, 255, 0.7)' : colors.neutral[500] }]}>
              Didn't receive the code?{' '}
            </Text>
            {canResend ? (
              <TouchableOpacity onPress={handleResendCode} activeOpacity={0.7}>
                <Text style={styles.resendLink}>Resend</Text>
              </TouchableOpacity>
            ) : (
              <Text style={[styles.timerText, { color: isDark ? 'rgba(255, 255, 255, 0.5)' : colors.neutral[400] }]}>
                Resend in {timer}s
              </Text>
            )}
          </Animated.View>

          {/* Verify Button */}
          <Animated.View
            style={[
              styles.buttonContainer,
              {
                opacity: fadeAnim,
                transform: [{ scale: buttonScale }],
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.verifyButton,
                (loading || !isCodeComplete) && styles.verifyButtonDisabled,
              ]}
              onPress={() => handleVerify()}
              disabled={loading || !isCodeComplete}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={isCodeComplete ? BUTTON_GRADIENT : ['#ccc', '#aaa']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.verifyButtonGradient}
              >
                {loading ? (
                  <Text style={styles.verifyButtonText}>Verifying...</Text>
                ) : (
                  <>
                    <Text style={styles.verifyButtonText}>Verify</Text>
                    <Icon name="arrow-forward" size={20} color={colors.neutral.white} />
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        </View>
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
  content: {
    flex: 1,
    paddingHorizontal: spacing[6],
    paddingTop: spacing[4],
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[6],
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing[10],
  },
  iconContainer: {
    marginBottom: spacing[6],
  },
  iconGradient: {
    width: 80,
    height: 80,
    borderRadius: borderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.styles.h1,
    fontSize: 32,
    textAlign: 'center',
    marginBottom: spacing[2],
    fontWeight: '700',
  },
  subtitle: {
    ...typography.styles.body,
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
  emailText: {
    fontWeight: '600',
  },
  codeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing[6],
    paddingHorizontal: spacing[2],
  },
  codeInput: {
    width: 50,
    height: 60,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '700',
  },
  codeInputActive: {
    borderWidth: 2.5,
  },
  resendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing[8],
  },
  resendText: {
    ...typography.styles.bodySmall,
  },
  resendLink: {
    ...typography.styles.bodySmall,
    color: '#007bff',
    fontWeight: '600',
  },
  timerText: {
    ...typography.styles.bodySmall,
  },
  buttonContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingBottom: spacing[8],
  },
  verifyButton: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  verifyButtonDisabled: {
    opacity: 0.6,
  },
  verifyButtonGradient: {
    paddingVertical: spacing[4],
    paddingHorizontal: spacing[6],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
  },
  verifyButtonText: {
    ...typography.styles.button,
    color: colors.neutral.white,
    fontSize: 18,
    fontWeight: '600',
  },
});
