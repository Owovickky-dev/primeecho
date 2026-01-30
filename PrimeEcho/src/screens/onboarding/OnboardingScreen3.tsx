/**
 * Onboarding Screen 3 - Get Started
 * Matching OnboardingScreen1 design pattern
 */

import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Dimensions, Animated } from 'react-native';
import { LinearGradient } from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { Web3LightEffects } from '../../components/common';

const { width } = Dimensions.get('window');

export const OnboardingScreen3: React.FC = () => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const iconScale = useRef(new Animated.Value(0.8)).current;
  const iconOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(iconScale, {
        toValue: 1,
        friction: 7,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(iconOpacity, {
        toValue: 1,
        duration: 800,
        delay: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <LinearGradient
      colors={colors.gradients.glossyBlack}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <Web3LightEffects
        color1="rgba(101, 43, 29, 0.3)"
        color2="rgba(172, 103, 51, 0.25)"
        color3="rgba(171, 100, 46, 0.2)"
      />

      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        {/* Central Icon with Ripple Effect */}
        <View style={styles.iconSection}>
          <Animated.View
            style={[
              styles.iconWrapper,
              {
                transform: [{ scale: iconScale }],
                opacity: iconOpacity,
              },
            ]}
          >
            {/* Outer ripple rings */}
            <View style={styles.ripple1} />
            <View style={styles.ripple2} />
            <View style={styles.ripple3} />
            
            {/* Main icon circle */}
            <View style={styles.iconCircle}>
              <Icon name="rocket" size={60} color={colors.neutral.white} />
            </View>
          </Animated.View>
        </View>

        {/* Text Content */}
        <View style={styles.textSection}>
          <Text style={styles.eyebrow}>YOU'RE ALL SET</Text>
          
          <View style={styles.titleContainer}>
            <Text style={styles.title}>Let's Get Started</Text>
            <View style={styles.titleUnderline} />
          </View>

          {/* Description - No background card */}
          <View style={styles.descriptionWrapper}>
            <Text style={styles.description}>
              Start exploring, shopping, and connecting with creators from around the world
            </Text>
          </View>
        </View>

        {/* Feature Cards - Matching Screen1 Style */}
        <View style={styles.featuresSection}>
          <View style={styles.featureCard}>
            <View style={styles.cardGlow} />
            <Icon name="checkmark-circle" size={28} color={colors.glassmorphism.warmOrangeBright} />
            <Text style={styles.featureTitle}>Personalized</Text>
            <Text style={styles.featureSubtitle}>Recommendations</Text>
          </View>

          <View style={styles.featureCard}>
            <View style={styles.cardGlow} />
            <Icon name="shield-checkmark" size={28} color={colors.glassmorphism.warmOrangeBright} />
            <Text style={styles.featureTitle}>Secure</Text>
            <Text style={styles.featureSubtitle}>Payments</Text>
          </View>

          <View style={styles.featureCard}>
            <View style={styles.cardGlow} />
            <Icon name="flash" size={28} color={colors.glassmorphism.warmOrangeBright} />
            <Text style={styles.featureTitle}>Fast &</Text>
            <Text style={styles.featureSubtitle}>Reliable</Text>
          </View>
        </View>
      </Animated.View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing[6],
    paddingTop: spacing[24],
    paddingBottom: spacing[24],
  },
  iconSection: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing[4],
    marginBottom: spacing[8],
  },
  iconWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    width: 200,
    height: 200,
  },
  ripple1: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: borderRadius.full,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    opacity: 0.6,
  },
  ripple2: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: borderRadius.full,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    opacity: 0.7,
  },
  ripple3: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: borderRadius.full,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    opacity: 0.8,
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: borderRadius.full,
    backgroundColor: colors.glassmorphism.glassWhite,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.glassmorphism.glassBorderStrong,
    shadowColor: colors.neutral.black,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  textSection: {
    alignItems: 'flex-start',
    paddingHorizontal: spacing[2],
    marginBottom: spacing[6],
  },
  eyebrow: {
    ...typography.styles.caption,
    fontSize: 11,
    color: colors.glassmorphism.glassWhiteStrong,
    fontWeight: '600',
    letterSpacing: 2,
    marginBottom: spacing[3],
    textTransform: 'uppercase',
  },
  titleContainer: {
    alignItems: 'flex-start',
    marginBottom: spacing[6],
    width: '100%',
  },
  title: {
    ...typography.styles.h1,
    fontSize: 36,
    color: colors.neutral.white,
    fontWeight: '800',
    letterSpacing: -1,
    textAlign: 'left',
    marginBottom: spacing[2],
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  titleUnderline: {
    width: 90,
    height: 3,
    backgroundColor: colors.glassmorphism.warmOrangeBright,
    borderRadius: borderRadius.full,
    marginTop: spacing[1],
  },
  descriptionWrapper: {
    width: '100%',
  },
  description: {
    ...typography.styles.bodyLarge,
    fontSize: 16,
    color: colors.neutral.white,
    lineHeight: 24,
    textAlign: 'left',
    opacity: 0.95,
  },
  featuresSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing[3],
    paddingHorizontal: spacing[2],
  },
  featureCard: {
    flex: 1,
    backgroundColor: 'rgba(63, 32, 22, 0.35)',
    borderRadius: borderRadius.xl,
    paddingVertical: spacing[4],
    paddingHorizontal: spacing[3],
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    minHeight: 100,
    minWidth: 100,
    overflow: 'hidden',
    position: 'relative',
  },
  cardGlow: {
    position: 'absolute',
    top: -20,
    right: -20,
    width: 60,
    height: 60,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255, 140, 105, 0.15)',
    opacity: 0.6,
  },
  featureTitle: {
    ...typography.styles.body,
    fontSize: 13,
    color: colors.neutral.white,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: spacing[2],
    marginBottom: spacing[1],
  },
  featureSubtitle: {
    ...typography.styles.caption,
    fontSize: 10,
    color: colors.neutral.white,
    opacity: 0.8,
    textAlign: 'center',
  },
});
