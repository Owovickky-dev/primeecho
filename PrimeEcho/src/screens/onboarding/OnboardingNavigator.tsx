/**
 * Onboarding Navigator
 * Main onboarding flow with pagination and navigation
 */

import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Dimensions,
  TouchableOpacity,
  NativeScrollEvent,
  NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, spacing, borderRadius, shadows } from '../../theme';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { OnboardingScreen1 } from './OnboardingScreen1';
import { OnboardingScreen2 } from './OnboardingScreen2';
import { OnboardingScreen3 } from './OnboardingScreen3';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'react-native-haptic-feedback';

const { width } = Dimensions.get('window');

type OnboardingNavigationProp = StackNavigationProp<RootStackParamList, 'Login'>;

const ONBOARDING_KEY = '@TradeWave:onboarding_completed';

const onboardingScreens = [
  { id: 1, component: OnboardingScreen1 },
  { id: 2, component: OnboardingScreen2 },
  { id: 3, component: OnboardingScreen3 },
];

export const OnboardingNavigator: React.FC = () => {
  const navigation = useNavigation<OnboardingNavigationProp>();
  const flatListRef = useRef<FlatList>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const scrollPosition = event.nativeEvent.contentOffset.x;
    const index = Math.round(scrollPosition / width);
    setCurrentIndex(index);
  };

  const handleNext = () => {
    if (currentIndex < onboardingScreens.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1 });
      Haptics.trigger('impactLight');
    } else {
      handleGetStarted();
    }
  };

  const handleSkip = async () => {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
    Haptics.trigger('impactMedium');
    navigation.replace('Login');
  };

  const handleGetStarted = async () => {
    await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
    Haptics.trigger('notificationSuccess');
    navigation.replace('Login');
  };

  const renderItem = ({ item }: { item: typeof onboardingScreens[0] }) => {
    const ScreenComponent = item.component;
    return (
      <View style={styles.screenContainer}>
        <ScreenComponent />
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Skip Button */}
        {currentIndex < onboardingScreens.length - 1 && (
          <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
            <Icon name="star" size={16} color={colors.glassmorphism.warmOrangeBright} />
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>
        )}

        {/* Pagination Dots */}
        <View style={styles.paginationContainer}>
          {onboardingScreens.map((_, index) => (
            <View
              key={index}
              style={[
                styles.paginationDot,
                currentIndex === index && styles.paginationDotActive,
              ]}
            />
          ))}
        </View>
      </SafeAreaView>

      {/* Screen Content */}
      <FlatList
        ref={flatListRef}
        data={onboardingScreens}
        renderItem={renderItem}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        keyExtractor={(item) => item.id.toString()}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
        style={styles.flatList}
        contentContainerStyle={styles.flatListContent}
      />

      {/* Bottom Navigation */}
      <SafeAreaView style={styles.bottomSafeArea} edges={['bottom']}>
        <View style={styles.bottomContainer}>
          {currentIndex > 0 && (
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => {
                flatListRef.current?.scrollToIndex({ index: currentIndex - 1 });
                Haptics.trigger('impactLight');
              }}
            >
              <Icon name="chevron-back" size={24} color={colors.neutral.white} />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.nextButton}
            onPress={handleNext}
            activeOpacity={0.8}
          >
            <Text style={styles.nextButtonText}>
              {currentIndex === onboardingScreens.length - 1
                ? 'Get Started'
                : 'Next'}
            </Text>
            <Icon
              name={
                currentIndex === onboardingScreens.length - 1
                  ? 'checkmark'
                  : 'chevron-forward'
              }
              size={24}
              color={colors.neutral.white}
            />
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.neutral.black,
  },
  safeArea: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing[6],
    paddingVertical: spacing[1],
  },
  skipButton: {
    backgroundColor: colors.glassmorphism.glassWhite,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[4],
    borderWidth: 1.5,
    borderColor: colors.glassmorphism.glassBorder,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  skipText: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontWeight: '600',
    fontSize: 14,
  },
  skipBadge: {
    ...typography.styles.caption,
    color: colors.neutral.white,
    fontSize: 10,
    fontWeight: '700',
    opacity: 0.8,
  },
  paginationContainer: {
    flexDirection: 'row',
    gap: spacing[2],
    alignItems: 'center',
    marginLeft: 'auto',
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  paginationDotActive: {
    width: 24,
    backgroundColor: colors.neutral.white,
  },
  flatList: {
    flex: 1,
  },
  flatListContent: {
    flexGrow: 1,
  },
  screenContainer: {
    width,
    height: '100%',
  },
  bottomSafeArea: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  bottomContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing[6],
    paddingTop: spacing[4],
    paddingBottom: spacing[6],
    backgroundColor: 'transparent',
  },
  backButton: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center', 
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4a2d25',
    paddingHorizontal: spacing[8],
    paddingVertical: spacing[4],
    borderRadius: borderRadius.full,
    gap: spacing[2],
    flex: 1,
    marginLeft: spacing[4],
    borderWidth: 1.5,
    borderColor: colors.glassmorphism.glassBorder,
    shadowColor: colors.neutral.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  nextButtonText: {
    ...typography.styles.button,
    color: colors.neutral.white,
    fontWeight: '700',
    fontSize: 16,
  },
});

// Export function to check if onboarding is completed
export const isOnboardingCompleted = async (): Promise<boolean> => {
  try {
    const value = await AsyncStorage.getItem(ONBOARDING_KEY);
    return value === 'true';
  } catch (error) {
    return false;
  }
};

