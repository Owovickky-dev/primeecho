/**
 * Interests Screen
 * User selects their interests with smooth animations
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'react-native-linear-gradient';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, typography, spacing, borderRadius } from '../../theme';
import { RootStackParamList } from '../../navigation/AppNavigator';
import { useUserStore } from '../../services';
import * as Haptics from 'react-native-haptic-feedback';

type InterestsScreenRouteProp = RouteProp<RootStackParamList, 'Interests'>;
type InterestsScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Interests'>;

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const BUTTON_GRADIENT = ['#007bff', '#00c6ff'];

const INTEREST_TAGS = [
  'Animals',
  'Art',
  'Books',
  'Comedy',
  'Comics',
  'Culture',
  'Software Dev',
  'Education',
  'Finance',
  'Food',
  'Video Games',
  'Journalism',
  'Films',
  'Music',
  'Nature',
  'News',
  'Pets',
  'Photography',
  'Politics',
  'Science',
  'Sports',
  'Tech',
  'TV',
  'Writers',
  'Fashion',
  'Travel',
  'Health',
  'Fitness',
  'Business',
  'Gaming',
];

export const InterestsScreen: React.FC = () => {
  const navigation = useNavigation<InterestsScreenNavigationProp>();
  const route = useRoute<InterestsScreenRouteProp>();
  const setAuthenticated = useUserStore((state) => state.setAuthenticated);
  
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const tagsContainerAnim = useRef(new Animated.Value(0)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;
  const tagAnimations = useRef(
    INTEREST_TAGS.map(() => new Animated.Value(0))
  ).current;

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
      Animated.timing(tagsContainerAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      // Staggered tags animation
      Animated.stagger(
        30,
        tagAnimations.map(anim =>
          Animated.spring(anim, {
            toValue: 1,
            tension: 100,
            friction: 10,
            useNativeDriver: true,
          })
        )
      ),
    ]).start();
  }, []);

  const toggleInterest = useCallback((interest: string, index: number) => {
    Haptics.trigger('impactLight');
    
    // Animate the tag
    Animated.sequence([
      Animated.timing(tagAnimations[index], {
        toValue: 0.9,
        duration: 80,
        useNativeDriver: true,
      }),
      Animated.spring(tagAnimations[index], {
        toValue: 1,
        tension: 300,
        friction: 10,
        useNativeDriver: true,
      }),
    ]).start();

    setSelectedInterests((prev) => {
      if (prev.includes(interest)) {
        return prev.filter((i) => i !== interest);
      } else {
        return [...prev, interest];
      }
    });
  }, [tagAnimations]);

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

  const handleContinue = useCallback(async () => {
    if (selectedInterests.length === 0) {
      Haptics.trigger('notificationError');
      return;
    }

    try {
      animateButtonPress();
      Haptics.trigger('impactMedium');
      
      // TODO: Save interests to backend
      // await userService.updateInterests(selectedInterests);
      
      // Set authenticated and navigate to main app
      setAuthenticated(true);
      navigation.replace('MainTabs');
    } catch (error: any) {
      Haptics.trigger('notificationError');
      // Even if saving fails, allow user to continue
      setAuthenticated(true);
      navigation.replace('MainTabs');
    }
  }, [selectedInterests, animateButtonPress, setAuthenticated, navigation]);

  const handleSkip = useCallback(() => {
    Haptics.trigger('impactLight');
    setAuthenticated(true);
    navigation.replace('MainTabs');
  }, [setAuthenticated, navigation]);

  return (
    <LinearGradient
      colors={BUTTON_GRADIENT}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.content}>
          {/* Header */}
          <Animated.View style={{ opacity: fadeAnim }}>
            <View style={styles.topRow}>
              <TouchableOpacity
                style={styles.backButton}
                onPress={() => navigation.goBack()}
                activeOpacity={0.7}
              >
                <Icon name="arrow-back" size={24} color={colors.neutral.white} />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.skipButton}
                onPress={handleSkip}
                activeOpacity={0.7}
              >
                <Text style={styles.skipText}>Skip</Text>
              </TouchableOpacity>
            </View>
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
            <Text style={styles.title}>What are your interests?</Text>
            <Text style={styles.subtitle}>
              Select at least one to customize your experience
            </Text>
            {selectedInterests.length > 0 && (
              <View style={styles.selectedCountContainer}>
                <Text style={styles.selectedCount}>
                  {selectedInterests.length} selected
                </Text>
              </View>
            )}
          </Animated.View>

          {/* Interests Grid */}
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.interestsContainer}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            <Animated.View
              style={[
                styles.tagsContainer,
                { opacity: tagsContainerAnim },
              ]}
            >
              {INTEREST_TAGS.map((interest, index) => {
                const isSelected = selectedInterests.includes(interest);
                return (
                  <Animated.View
                    key={interest}
                    style={{
                      opacity: tagAnimations[index],
                      transform: [
                        {
                          scale: tagAnimations[index].interpolate({
                            inputRange: [0, 1],
                            outputRange: [0.8, 1],
                          }),
                        },
                      ],
                    }}
                  >
                    <TouchableOpacity
                      style={[
                        styles.tag,
                        isSelected && styles.tagSelected,
                      ]}
                      onPress={() => toggleInterest(interest, index)}
                      activeOpacity={0.8}
                    >
                      {isSelected ? (
                        <LinearGradient
                          colors={BUTTON_GRADIENT}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={styles.tagGradient}
                        >
                          <Text style={styles.tagTextSelected}>{interest}</Text>
                          <Icon name="checkmark-circle" size={16} color={colors.neutral.white} style={styles.checkIcon} />
                        </LinearGradient>
                      ) : (
                        <Text style={styles.tagText}>{interest}</Text>
                      )}
                    </TouchableOpacity>
                  </Animated.View>
                );
              })}
            </Animated.View>
          </ScrollView>

          {/* Continue Button */}
          <Animated.View
            style={[
              styles.footer,
              {
                opacity: fadeAnim,
                transform: [{ scale: buttonScale }],
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.continueButton,
                selectedInterests.length === 0 && styles.continueButtonDisabled,
              ]}
              onPress={handleContinue}
              disabled={selectedInterests.length === 0}
              activeOpacity={0.9}
            >
              <LinearGradient
                colors={
                  selectedInterests.length > 0
                    ? ['#ffffff', '#f0f0f0']
                    : ['rgba(255, 255, 255, 0.3)', 'rgba(255, 255, 255, 0.2)']
                }
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.continueButtonGradient}
              >
                <Text
                  style={[
                    styles.continueButtonText,
                    selectedInterests.length === 0 && styles.continueButtonTextDisabled,
                  ]}
                >
                  Continue
                </Text>
                <Icon
                  name="arrow-forward"
                  size={20}
                  color={selectedInterests.length > 0 ? '#007bff' : 'rgba(255, 255, 255, 0.5)'}
                />
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        </View>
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
  content: {
    flex: 1,
    paddingHorizontal: spacing[6],
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing[4],
    marginBottom: spacing[4],
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  skipButton: {
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[4],
  },
  skipText: {
    ...typography.styles.body,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '600',
  },
  header: {
    marginBottom: spacing[6],
  },
  title: {
    ...typography.styles.h1,
    fontSize: 28,
    color: colors.neutral.white,
    fontWeight: '700',
    marginBottom: spacing[2],
  },
  subtitle: {
    ...typography.styles.body,
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.85)',
    lineHeight: 24,
  },
  selectedCountContainer: {
    marginTop: spacing[3],
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: spacing[1],
    paddingHorizontal: spacing[3],
    borderRadius: borderRadius.full,
    alignSelf: 'flex-start',
  },
  selectedCount: {
    ...typography.styles.bodySmall,
    color: colors.neutral.white,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  interestsContainer: {
    paddingBottom: spacing[4],
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[3],
  },
  tag: {
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[5],
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    minWidth: 90,
    alignItems: 'center',
  },
  tagSelected: {
    borderColor: 'transparent',
    overflow: 'hidden',
    padding: 0,
  },
  tagGradient: {
    paddingVertical: spacing[1],
    paddingHorizontal: spacing[1],
    borderRadius: borderRadius.full,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagText: {
    ...typography.styles.body,
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 15,
    fontWeight: '500',
  },
  tagTextSelected: {
    ...typography.styles.body,
    color: colors.neutral.white,
    fontSize: 15,
    fontWeight: '600',
  },
  checkIcon: {
    marginLeft: spacing[1],
  },
  footer: {
    paddingVertical: spacing[6],
    paddingBottom: spacing[8],
  },
  continueButton: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  continueButtonDisabled: {
    opacity: 0.7,
  },
  continueButtonGradient: {
    paddingVertical: spacing[4],
    paddingHorizontal: spacing[6],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
  },
  continueButtonText: {
    ...typography.styles.button,
    color: '#007bff',
    fontSize: 17,
    fontWeight: '600',
  },
  continueButtonTextDisabled: {
    color: 'rgba(255, 255, 255, 0.5)',
  },
});
