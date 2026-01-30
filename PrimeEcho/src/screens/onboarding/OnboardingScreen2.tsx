/**
 * Onboarding Screen 2 - Shop Live
 * Matching OnboardingScreen1 design pattern
 */

import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Dimensions, Animated } from 'react-native';
import { LinearGradient } from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { Web3LightEffects } from '../../components/common';

const { width } = Dimensions.get('window');

export const OnboardingScreen2: React.FC = () => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const iconScale = useRef(new Animated.Value(0.8)).current;
  const iconOpacity = useRef(new Animated.Value(0)).current;
  const livePulse = useRef(new Animated.Value(1)).current;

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

    // Live badge pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(livePulse, {
          toValue: 1.15,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(livePulse, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <LinearGradient
      colors={colors.warmGradients.onboarding2}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <Web3LightEffects
        color1="rgba(171, 100, 46, 0.3)"
        color2="rgba(101, 43, 29, 0.25)"
        color3="rgba(47, 27, 18, 0.2)"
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
              <Icon name="phone-portrait" size={60} color={colors.neutral.white} />
            </View>

            {/* Live Badge */}
            <Animated.View
              style={[
                styles.liveBadge,
                {
                  transform: [{ scale: livePulse }],
                },
              ]}
            >
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>LIVE</Text>
            </Animated.View>
          </Animated.View>
        </View>

        {/* Text Content */}
        <View style={styles.textSection}>
          <Text style={styles.eyebrow}>REAL-TIME</Text>
          
          <View style={styles.titleContainer}>
            <Text style={styles.title}>Shop in Real-Time</Text>
            <View style={styles.titleUnderline} />
          </View>

          {/* Description - No background card */}
          <View style={styles.descriptionWrapper}>
            <Text style={styles.description}>
              Join live streams, interact with creators, and purchase products instantly while watching
            </Text>
          </View>
        </View>

        {/* Feature Cards - Matching Screen1 Style */}
        <View style={styles.featuresSection}>
          <View style={styles.featureCard}>
            <View style={styles.cardGlow} />
            <Icon name="chatbubbles" size={28} color={colors.glassmorphism.warmOrangeBright} />
            <Text style={styles.featureTitle}>Live Chat</Text>
          </View>

          <View style={styles.featureCard}>
            <View style={styles.cardGlow} />
            <Icon name="cash" size={28} color={colors.glassmorphism.warmOrangeBright} />
            <Text style={styles.featureTitle}>Instant Checkout</Text>
          </View>

          <View style={styles.featureCard}>
            <View style={styles.cardGlow} />
            <Icon name="people" size={28} color={colors.glassmorphism.warmOrangeBright} />
            <Text style={styles.featureTitle}>Connect</Text>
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
  liveBadge: {
    position: 'absolute',
    top: -10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.glassmorphism.warmOrangeBright,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.full,
    gap: spacing[1],
    borderWidth: 2,
    borderColor: colors.neutral.white,
    shadowColor: colors.error[500],
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: borderRadius.full,
    backgroundColor: colors.neutral.white,
  },
  liveText: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    fontWeight: '700',
    fontSize: 12,
    letterSpacing: 1.5,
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
});
