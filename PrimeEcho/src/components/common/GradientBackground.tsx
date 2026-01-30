/**
 * Gradient Background Component
 * Modern gradient backgrounds with smooth transitions
 */

import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'react-native-linear-gradient';
import { colors } from '../../theme';

interface GradientBackgroundProps {
  gradient?: string[];
  style?: ViewStyle;
  children?: React.ReactNode;
  opacity?: number;
}

export const GradientBackground: React.FC<GradientBackgroundProps> = ({
  gradient = colors.gradients.brand,
  style,
  children,
  opacity = 1,
}) => {
  return (
    <LinearGradient
      colors={gradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.gradient, style, { opacity }]}
    >
      {children}
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
});

