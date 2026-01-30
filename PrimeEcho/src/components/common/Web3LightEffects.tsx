/**
 * Web3 Light Effects Component
 * Animated glowing orbs and light effects for modern Web3 aesthetic
 */

import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');

interface Web3LightEffectsProps {
  color1?: string;
  color2?: string;
  color3?: string;
  intensity?: number;
}

export const Web3LightEffects: React.FC<Web3LightEffectsProps> = ({
  color1 = 'rgba(255, 140, 105, 0.4)', // Warm orange with transparency
  color2 = 'rgba(171, 100, 46, 0.3)', // Orange-brown
  color3 = 'rgba(172, 103, 51, 0.35)', // Warm brown
  intensity = 1,
}) => {
  // Animation values for multiple orbs
  const orb1X = useRef(new Animated.Value(width * 0.2)).current;
  const orb1Y = useRef(new Animated.Value(height * 0.3)).current;
  const orb1Scale = useRef(new Animated.Value(1)).current;
  const orb1Opacity = useRef(new Animated.Value(0.6)).current;

  const orb2X = useRef(new Animated.Value(width * 0.7)).current;
  const orb2Y = useRef(new Animated.Value(height * 0.6)).current;
  const orb2Scale = useRef(new Animated.Value(1)).current;
  const orb2Opacity = useRef(new Animated.Value(0.5)).current;

  const orb3X = useRef(new Animated.Value(width * 0.5)).current;
  const orb3Y = useRef(new Animated.Value(height * 0.8)).current;
  const orb3Scale = useRef(new Animated.Value(1)).current;
  const orb3Opacity = useRef(new Animated.Value(0.4)).current;

  // Light ray animations
  const ray1Rotation = useRef(new Animated.Value(0)).current;
  const ray2Rotation = useRef(new Animated.Value(45)).current;
  const ray3Rotation = useRef(new Animated.Value(90)).current;

  useEffect(() => {
    // Orb 1 - Slow floating movement
    const orb1Move = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(orb1X, {
            toValue: width * 0.3,
            duration: 8000,
            useNativeDriver: true,
          }),
          Animated.timing(orb1Y, {
            toValue: height * 0.2,
            duration: 8000,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(orb1X, {
            toValue: width * 0.2,
            duration: 8000,
            useNativeDriver: true,
          }),
          Animated.timing(orb1Y, {
            toValue: height * 0.3,
            duration: 8000,
            useNativeDriver: true,
          }),
        ]),
      ])
    );

    const orb1Pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(orb1Scale, {
          toValue: 1.3,
          duration: 4000,
          useNativeDriver: true,
        }),
        Animated.timing(orb1Scale, {
          toValue: 1,
          duration: 4000,
          useNativeDriver: true,
        }),
      ])
    );

    const orb1OpacityAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(orb1Opacity, {
          toValue: 0.8,
          duration: 3000,
          useNativeDriver: true,
        }),
        Animated.timing(orb1Opacity, {
          toValue: 0.5,
          duration: 3000,
          useNativeDriver: true,
        }),
      ])
    );

    const orb1Animation = Animated.parallel([orb1Move, orb1Pulse, orb1OpacityAnim]);

    // Orb 2 - Different pattern
    const orb2Move = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(orb2X, {
            toValue: width * 0.8,
            duration: 10000,
            useNativeDriver: true,
          }),
          Animated.timing(orb2Y, {
            toValue: height * 0.5,
            duration: 10000,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(orb2X, {
            toValue: width * 0.7,
            duration: 10000,
            useNativeDriver: true,
          }),
          Animated.timing(orb2Y, {
            toValue: height * 0.6,
            duration: 10000,
            useNativeDriver: true,
          }),
        ]),
      ])
    );

    const orb2Pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(orb2Scale, {
          toValue: 1.2,
          duration: 5000,
          useNativeDriver: true,
        }),
        Animated.timing(orb2Scale, {
          toValue: 1,
          duration: 5000,
          useNativeDriver: true,
        }),
      ])
    );

    const orb2Animation = Animated.parallel([orb2Move, orb2Pulse]);

    // Orb 3 - Gentle movement
    const orb3MoveX = Animated.loop(
      Animated.sequence([
        Animated.timing(orb3X, {
          toValue: width * 0.4,
          duration: 12000,
          useNativeDriver: true,
        }),
        Animated.timing(orb3X, {
          toValue: width * 0.5,
          duration: 12000,
          useNativeDriver: true,
        }),
      ])
    );

    const orb3MoveY = Animated.loop(
      Animated.sequence([
        Animated.timing(orb3Y, {
          toValue: height * 0.75,
          duration: 9000,
          useNativeDriver: true,
        }),
        Animated.timing(orb3Y, {
          toValue: height * 0.8,
          duration: 9000,
          useNativeDriver: true,
        }),
      ])
    );

    const orb3OpacityAnim = Animated.loop(
      Animated.sequence([
        Animated.timing(orb3Opacity, {
          toValue: 0.6,
          duration: 4000,
          useNativeDriver: true,
        }),
        Animated.timing(orb3Opacity, {
          toValue: 0.3,
          duration: 4000,
          useNativeDriver: true,
        }),
      ])
    );

    const orb3Animation = Animated.parallel([orb3MoveX, orb3MoveY, orb3OpacityAnim]);

    // Light rays rotation
    const ray1Animation = Animated.loop(
      Animated.timing(ray1Rotation, {
        toValue: 360,
        duration: 20000,
        useNativeDriver: true,
      })
    );

    const ray2Animation = Animated.loop(
      Animated.timing(ray2Rotation, {
        toValue: 405,
        duration: 25000,
        useNativeDriver: true,
      })
    );

    const ray3Animation = Animated.loop(
      Animated.timing(ray3Rotation, {
        toValue: 450,
        duration: 30000,
        useNativeDriver: true,
      })
    );

    orb1Animation.start();
    orb2Animation.start();
    orb3Animation.start();
    ray1Animation.start();
    ray2Animation.start();
    ray3Animation.start();

    return () => {
      orb1Animation.stop();
      orb2Animation.stop();
      orb3Animation.stop();
      ray1Animation.stop();
      ray2Animation.stop();
      ray3Animation.stop();
    };
  }, []);

  const ray1Interpolate = ray1Rotation.interpolate({
    inputRange: [0, 360],
    outputRange: ['0deg', '360deg'],
  });

  const ray2Interpolate = ray2Rotation.interpolate({
    inputRange: [0, 360],
    outputRange: ['45deg', '405deg'],
  });

  const ray3Interpolate = ray3Rotation.interpolate({
    inputRange: [0, 360],
    outputRange: ['90deg', '450deg'],
  });

  return (
    <View style={styles.container} pointerEvents="none">
      {/* Glowing Orbs */}
      <Animated.View
        style={[
          styles.orb,
          styles.orb1,
          {
            transform: [
              { translateX: orb1X },
              { translateY: orb1Y },
              { scale: orb1Scale },
            ],
            opacity: orb1Opacity,
          },
        ]}
      >
        <View style={[styles.orbInner, { backgroundColor: color1 }]} />
      </Animated.View>

      <Animated.View
        style={[
          styles.orb,
          styles.orb2,
          {
            transform: [
              { translateX: orb2X },
              { translateY: orb2Y },
              { scale: orb2Scale },
            ],
            opacity: orb2Opacity,
          },
        ]}
      >
        <View style={[styles.orbInner, { backgroundColor: color2 }]} />
      </Animated.View>

      <Animated.View
        style={[
          styles.orb,
          styles.orb3,
          {
            transform: [
              { translateX: orb3X },
              { translateY: orb3Y },
              { scale: orb3Scale },
            ],
            opacity: orb3Opacity,
          },
        ]}
      >
        <View style={[styles.orbInner, { backgroundColor: color3 }]} />
      </Animated.View>

      {/* Light Rays/Beams */}
      <View style={styles.rayContainer}>
        <Animated.View
          style={[
            styles.ray,
            {
              transform: [{ rotate: ray1Interpolate }],
              backgroundColor: color1,
              opacity: 0.15,
            },
          ]}
        />
        <Animated.View
          style={[
            styles.ray,
            {
              transform: [{ rotate: ray2Interpolate }],
              backgroundColor: color2,
              opacity: 0.12,
            },
          ]}
        />
        <Animated.View
          style={[
            styles.ray,
            {
              transform: [{ rotate: ray3Interpolate }],
              backgroundColor: color3,
              opacity: 0.1,
            },
          ]}
        />
      </View>

      {/* Shimmer overlay effect */}
      <View style={styles.shimmerOverlay} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  orb: {
    position: 'absolute',
    borderRadius: 200,
    justifyContent: 'center',
    alignItems: 'center',
  },
  orb1: {
    width: 250,
    height: 250,
    marginLeft: -125,
    marginTop: -125,
  },
  orb2: {
    width: 200,
    height: 200,
    marginLeft: -100,
    marginTop: -100,
  },
  orb3: {
    width: 180,
    height: 180,
    marginLeft: -90,
    marginTop: -90,
  },
  orbInner: {
    width: '100%',
    height: '100%',
    borderRadius: 200,
    // Shadow for glow effect
    shadowColor: '#FF8C69',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 60,
    elevation: 10,
  },
  rayContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ray: {
    position: 'absolute',
    width: width * 2,
    height: 2,
    borderRadius: 1,
    shadowColor: '#FF8C69',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 20,
  },
  shimmerOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
    // Subtle gradient overlay for depth
    opacity: 0.05,
  },
});

