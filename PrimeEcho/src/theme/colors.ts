/**
 * Modern Color Palette for Video Commerce App
 * Following 2024-2025 design trends with gradients and dark mode support
 */

export const colors = {
  // Primary Brand Colors - Inspired by gradient aesthetic
  primary: {
    50: '#E6F0FF',
    100: '#CCE0FF',
    200: '#99C1FF',
    300: '#66A2FF',
    400: '#4A7FE8',
    500: '#3D6BD6', // Deep royal blue - Main brand color
    600: '#2E4FA3',
    700: '#1F3570',
    800: '#1A2B5C',
    900: '#0F1A3D',
  },
  
  // Secondary Colors - Purple/Lavender tones
  secondary: {
    50: '#F5F0FF',
    100: '#EBE0FF',
    200: '#D7C1FF',
    300: '#C3A2FF',
    400: '#AF83FF',
    500: '#9B64FF', // Vibrant purple - Main secondary
    600: '#7D4FCC',
    700: '#5F3A99',
    800: '#412566',
    900: '#231033',
  },
  
  // Accent Colors - Teal, warm tones
  accent: {
    purple: '#9B64FF',
    lavender: '#B794F6',
    teal: '#00D4AA',
    cyan: '#00E5FF',
    warmRose: '#FF6B9D',
    dustyOrange: '#FF8C69',
  },
  
  // Neutral Colors
  neutral: {
    white: '#FFFFFF',
    black: '#000000',
    50: '#FAFAFA',
    100: '#F5F5F5',
    200: '#E5E5E5',
    300: '#D4D4D4',
    400: '#A3A3A3',
    500: '#737373',
    600: '#525252',
    700: '#404040',
    800: '#262626',
    900: '#171717',
  },
  
  // Semantic Colors
  success: {
    50: '#F0FDF4',
    500: '#22C55E',
    600: '#16A34A',
    700: '#15803D',
  },
  
  error: {
    50: '#FEF2F2',
    500: '#EF4444',
    600: '#DC2626',
    700: '#B91C1C',
  },
  
  warning: {
    50: '#FFFBEB',
    500: '#F59E0B',
    600: '#D97706',
    700: '#B45309',
  },
  
  info: {
    50: '#EFF6FF',
    500: '#3B82F6',
    600: '#2563EB',
    700: '#1D4ED8',
  },
  
  // Dark Mode Colors
  dark: {
    background: '#0A0A0A',
    surface: '#141414',
    surfaceElevated: '#1F1F1F',
    border: '#2A2A2A',
    text: '#FFFFFF',
    textSecondary: '#A3A3A3',
  },
  
  // Light Mode Colors
  light: {
    background: '#d9dce1',
    surface: '#d9dce1',
    surfaceElevated: '#d9dce1',
    border: '#C5C8CD',
    text: '#171717',
    textSecondary: '#525252',
    // Glossy black for buttons
    buttonPrimary: '#000000',
    buttonText: '#FFFFFF',
  },
  
  // Gradient Presets - Inspired by brand aesthetic
  gradients: {
    primary: ['#3D6BD6', '#9B64FF'], // Deep blue to purple (dark mode)
    secondary: ['#9B64FF', '#B794F6'], // Purple to lavender
    ocean: ['#3D6BD6', '#00D4AA'], // Blue to teal
    sunset: ['#9B64FF', '#FF6B9D', '#FF8C69'], // Purple to warm tones
    twilight: ['#1F3570', '#5F3A99', '#9B64FF'], // Dark blue to purple
    aurora: ['#3D6BD6', '#9B64FF', '#00D4AA'], // Blue-purple-teal
    dark: ['#1F1F1F', '#0A0A0A'],
    light: ['#FFFFFF', '#E6F0FF'],
    brand: ['#3D6BD6', '#9B64FF', '#00D4AA'], // Main brand gradient (dark mode)
    glossyBlack: ['#1a1a1a', '#000000', '#1a1a1a'], // Glossy black for light mode buttons
    glossyBrown: ['#8B5A3C', '#A67C52', '#8B5A3C', '#A67C52'], // Glossy brown for specific pages
  },

  // Glassmorphism Colors - Warm, modern aesthetic inspired by smart home UI
  glassmorphism: {
    // Warm gradient backgrounds (blurred, warm-toned)
    warmGradient: ['#FFB88C', '#FFA07A', '#FF8C69', '#FFB8E0', '#DDA0DD'], // Peach to pink to purple
    warmGradientAlt: ['#FF6B9D', '#FF8C69', '#FFB88C', '#FFD4B3'], // Pink to peach
    warmGradientSoft: ['#FFE5CC', '#FFCCB3', '#FFB8E0', '#E6D5F0'], // Soft warm tones
    
    // Glass surface colors (translucent)
    glassWhite: 'rgba(255, 255, 255, 0.25)',
    glassWhiteSoft: 'rgba(255, 255, 255, 0.15)',
    glassWhiteLight: 'rgba(255, 255, 255, 0.1)',
    glassWhiteStrong: 'rgba(255, 255, 255, 0.35)',
    
    // Glass borders
    glassBorder: 'rgba(255, 255, 255, 0.3)',
    glassBorderLight: 'rgba(255, 255, 255, 0.2)',
    glassBorderStrong: 'rgba(255, 255, 255, 0.4)',
    
    // Warm accent colors (orange/pink for interactive elements)
    warmOrange: '#FF8C69',
    warmOrangeBright: '#FF6B35',
    warmPeach: '#FFB88C',
    warmPink: '#FFB8E0',
    warmPurple: '#DDA0DD',
    
    // Background overlay for depth
    overlayDark: 'rgba(0, 0, 0, 0.2)',
    overlayLight: 'rgba(255, 255, 255, 0.1)',
  },

  // Additional warm gradient presets for onboarding - Earthy glass tones
  // Colors: #652b1d (dark brown), #ab642e (orange-brown), #2f1b12 (deep dark), #ac6733 (warm brown)
  warmGradients: {
    onboarding1: ['#652b1d', '#ab642e', '#ac6733', '#ab642e'], // Glossy brown gradient
    onboarding2: ['#ab642e', '#ac6733', '#652b1d', '#ab642e'], // Glossy brown gradient
    onboarding3: ['#ac6733', '#652b1d', '#ab642e', '#ac6733'], // Glossy brown gradient
  },
};

export type ColorScheme = 'light' | 'dark' | 'auto';

/**
 * Get button background color based on color scheme
 * Returns glossy black for light mode, primary blue for dark mode
 */
export const getButtonBackgroundColor = (colorScheme: 'light' | 'dark' | null | undefined): string => {
  return colorScheme === 'light' ? '#000000' : colors.primary[500];
};/**
 * Get button background gradient for light/dark mode
 */
export const getButtonGradient = (colorScheme: 'light' | 'dark' | null | undefined): string[] => {
  return colorScheme === 'light' ? colors.gradients.glossyBlack : colors.gradients.primary;
};