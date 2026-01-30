/**
 * App Navigator
 * Main navigation structure for the app
 */

import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { useUserStore, type ChatThread, type StoryGroup } from '../services';
import { LoginScreen, SignupScreen, ForgotPasswordScreen, VerifyCodeScreen, InterestsScreen } from '../screens/auth';
import { OnboardingNavigator, isOnboardingCompleted } from '../screens/onboarding';
import { BottomTabNavigator } from './BottomTabNavigator';
import { CheckoutScreen } from '../screens/payment/CheckoutScreen';
import { CreateContentScreen } from '../screens/create/CreateContentScreen';
import { AddContentScreen } from '../screens/create/AddContentScreen';
import { CreateProductScreen } from '../screens/create/CreateProductScreen';
import { ProductDetailScreen } from '../screens/product/ProductDetailScreen';
import { CartScreen } from '../screens/cart/CartScreen';
import { CreatorDetailScreen } from '../screens/profile/CreatorDetailScreen';
import { SettingsScreen } from '../screens/profile/SettingsScreen';
import { AnalyticsDashboardScreen } from '../screens/profile/AnalyticsDashboardScreen';
import { EditProfileScreen } from '../screens/profile/EditProfileScreen';
import { OrdersListScreen } from '../screens/profile/OrdersListScreen';
import { PaymentHistoryScreen } from '../screens/profile/PaymentHistoryScreen';
import { ProductsManagementScreen } from '../screens/profile/ProductsManagementScreen';
import { PremiumContentManagementScreen } from '../screens/profile/PremiumContentManagementScreen';
import { PremiumContentDetailScreen } from '../screens/premium/PremiumContentDetailScreen';
import { WishlistScreen } from '../screens/profile/WishlistScreen';
import { PaymentMethodsScreen } from '../screens/profile/PaymentMethodsScreen';
import { HelpCenterScreen } from '../screens/profile/HelpCenterScreen';
import { ContactSupportScreen } from '../screens/profile/ContactSupportScreen';
import { FollowersScreen } from '../screens/profile/FollowersScreen';
import { LivePlayerScreen } from '../screens/live/LivePlayerScreen';
import { CreateLiveSessionScreen } from '../screens/live/CreateLiveSessionScreen';
import { CreateShoutoutScreen } from '../screens/live/CreateShoutoutScreen';
import { ShoutoutLiveScreen } from '../screens/live/ShoutoutLiveScreen';
import { AudioCallScreen, VideoCallScreen } from '../screens/call';
import { ChatScreen } from '../screens/inbox/ChatScreen';
import { StoryViewerScreen } from '../screens/inbox/StoryViewerScreen';
import { colors, typography } from '../theme';

export type RootStackParamList = {
  Onboarding: undefined;
  Login: undefined;
  Signup: undefined;
  ForgotPassword: undefined;
  VerifyCode: { email: string };
  Interests: { email: string };
  MainTabs: undefined;
  Checkout: { orderId?: string } | undefined;
  CreateContent: undefined;
  AddContent: { content?: { _id?: string; id?: string; title?: string; description?: string; category?: string; tags?: string[]; products?: string[]; type?: 'video' | 'image'; thumbnail?: string; videoUrl?: string; contentUrl?: string } } | undefined;
  CreateProduct: undefined;
  Settings: undefined;
  Analytics: undefined;
  EditProfile: undefined;
  OrdersList: undefined;
  Followers: { userId: string; initialTab?: 'followers' | 'following' };
  PaymentHistory: undefined;
  Wishlist: undefined;
  PaymentMethods: undefined;
  HelpCenter: undefined;
  ContactSupport: undefined;
  ProductsManagement: undefined;
  PremiumContentManagement: undefined;
  PremiumContentDetail: {
    contentId: string;
  };
  ProductDetail: {
    product: {
      id: string;
      name: string;
      price: number;
      image: string;
      description?: string;
      isLive?: boolean;
      category?: string;
      originalPrice?: number;
      featured?: boolean;
      images?: string[];
      tags?: string[];
      stock?: number;
      clickCount?: number;
      purchaseCount?: number;
      rating?: number;
      totalRatings?: number;
      averageRating?: number;
      reviewCount?: number;
    };
    isMyProduct?: boolean;
  };
  Cart: undefined;
  CreatorDetail: {
    creator: {
      id: string;
      name: string;
      avatar?: string;
      verified?: boolean;
      followers?: number;
      following?: number;
      sales?: number;
      posts?: number;
    };
  };
  LivePlayer: {
    streamId: string;
    videoUrl?: string;
    product?: {
      id: string;
      name: string;
      price: number;
      image: string;
      description?: string;
      isLive?: boolean;
    };
    hostId?: string;
    hostName?: string;
    hostAvatar?: string;
  };
  CreateLiveSession: undefined;
  CreateShoutout: undefined;
  ShoutoutLive: {
    streamId: string;
    hostName?: string;
    hostAvatar?: string;
  };
  AudioCall: {
    user: {
      id: string;
      name: string;
      avatar?: string;
      verified?: boolean;
    };
    callId?: string;
  };
  VideoCall: {
    user: {
      id: string;
      name: string;
      avatar?: string;
      verified?: boolean;
    };
    callId?: string;
  };
  Chat: {
    thread: ChatThread;
  };
  StoryViewer: {
    storyGroups: StoryGroup[];
    initialGroupIndex: number;
  };
};

const Stack = createStackNavigator<RootStackParamList>();

export const AppNavigator: React.FC = () => {
  // Get authentication status from store (auth check is done in App.tsx)
  const isAuthenticated = useUserStore((state) => state.isAuthenticated);
  const [isOnboardingDone, setIsOnboardingDone] = useState<boolean | null>(null);

  useEffect(() => {
    // Check onboarding status (auth check is done in App.tsx)
    const checkOnboarding = async () => {
      try {
        const completed = await isOnboardingCompleted();
        setIsOnboardingDone(completed);
      } catch (error) {
        console.error('Error checking onboarding:', error);
        setIsOnboardingDone(false);
      }
    };

    checkOnboarding();
  }, []);

  // Wait for onboarding check to complete
  if (isOnboardingDone === null) {
    return null;
  }

  return (
    <NavigationContainer key={isAuthenticated ? 'authenticated' : 'unauthenticated'}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          cardStyle: { backgroundColor: colors.neutral.black },
        }}
        initialRouteName={
          isAuthenticated
            ? 'MainTabs'
            : isOnboardingDone
            ? 'Login'
            : 'Onboarding'
        }
      >
        <Stack.Screen name="Onboarding" component={OnboardingNavigator} />
        {!isAuthenticated ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Signup" component={SignupScreen} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
            <Stack.Screen name="VerifyCode" component={VerifyCodeScreen} />
            <Stack.Screen name="Interests" component={InterestsScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="MainTabs" component={BottomTabNavigator} />
            <Stack.Screen
              name="Checkout"
              component={CheckoutScreen}
              options={{
                presentation: 'modal',
                animationTypeForReplace: 'push',
              }}
            />
            <Stack.Screen
              name="CreateContent"
              component={CreateContentScreen}
              options={{
                presentation: 'card',
                animationTypeForReplace: 'push',
              }}
            />
            <Stack.Screen
              name="AddContent"
              component={AddContentScreen}
              options={{
                presentation: 'card',
                animationTypeForReplace: 'push',
              }}
            />
            <Stack.Screen
              name="CreateProduct"
              component={CreateProductScreen}
              options={{
                presentation: 'card',
                headerShown: false,
                animationTypeForReplace: 'push',
              }}
            />
            <Stack.Screen
              name="ProductDetail"
              component={ProductDetailScreen}
              options={{
                presentation: 'card',
                animationTypeForReplace: 'push',
              }}
            />
            <Stack.Screen
              name="Cart"
              component={CartScreen}
              options={{
                presentation: 'card',
                animationTypeForReplace: 'push',
              }}
            />
            <Stack.Screen
              name="CreatorDetail"
              component={CreatorDetailScreen}
              options={{
                presentation: 'card',
                animationTypeForReplace: 'push',
              }}
            />
            <Stack.Screen
              name="LivePlayer"
              component={LivePlayerScreen}
              options={{
                presentation: 'card',
                animationTypeForReplace: 'push',
              }}
            />
            <Stack.Screen
              name="CreateLiveSession"
              component={CreateLiveSessionScreen}
              options={{
                presentation: 'card',
                headerShown: false,
                animationTypeForReplace: 'push',
              }}
            />
            <Stack.Screen
              name="CreateShoutout"
              component={CreateShoutoutScreen}
              options={{
                presentation: 'card',
                headerShown: false,
                animationTypeForReplace: 'push',
              }}
            />
            <Stack.Screen
              name="ShoutoutLive"
              component={ShoutoutLiveScreen}
              options={{
                headerShown: false,
                presentation: 'card',
                animationTypeForReplace: 'push',
              }}
            />
            <Stack.Screen
              name="AudioCall"
              component={AudioCallScreen}
              options={{
                headerShown: false,
                presentation: 'modal',
              }}
            />
            <Stack.Screen
              name="VideoCall"
              component={VideoCallScreen}
              options={{
                headerShown: false,
                presentation: 'modal',
              }}
            />
            <Stack.Screen
              name="Chat"
              component={ChatScreen}
              options={{
                presentation: 'card',
                animationTypeForReplace: 'push',
              }}
            />
            <Stack.Screen
              name="StoryViewer"
              component={StoryViewerScreen}
              options={{
                presentation: 'card',
                animationTypeForReplace: 'push',
              }}
            />
            <Stack.Screen
              name="Settings"
              component={SettingsScreen}
              options={{
                presentation: 'card',
                animationTypeForReplace: 'push',
              }}
            />
            <Stack.Screen
              name="Analytics"
              component={AnalyticsDashboardScreen}
              options={{
                presentation: 'card',
                animationTypeForReplace: 'push',
              }}
            />
            <Stack.Screen
              name="EditProfile"
              component={EditProfileScreen}
              options={{
                presentation: 'card',
                animationTypeForReplace: 'push',
              }}
            />
            <Stack.Screen
              name="OrdersList"
              component={OrdersListScreen}
              options={{
                presentation: 'card',
                animationTypeForReplace: 'push',
              }}
            />
            <Stack.Screen
              name="Followers"
              component={FollowersScreen}
              options={{
                presentation: 'card',
                headerShown: false,
                animationTypeForReplace: 'push',
              }}
            />
            <Stack.Screen
              name="Wishlist"
              component={WishlistScreen}
              options={{ presentation: 'card', animationTypeForReplace: 'push' }}
            />
            <Stack.Screen
              name="PaymentMethods"
              component={PaymentMethodsScreen}
              options={{ presentation: 'card', animationTypeForReplace: 'push' }}
            />
            <Stack.Screen
              name="HelpCenter"
              component={HelpCenterScreen}
              options={{ presentation: 'card', animationTypeForReplace: 'push' }}
            />
            <Stack.Screen
              name="ContactSupport"
              component={ContactSupportScreen}
              options={{ presentation: 'card', animationTypeForReplace: 'push' }}
            />
            <Stack.Screen
              name="PaymentHistory"
              component={PaymentHistoryScreen}
              options={{
                presentation: 'card',
                animationTypeForReplace: 'push',
              }}
            />
            <Stack.Screen
              name="ProductsManagement"
              component={ProductsManagementScreen}
              options={{
                presentation: 'card',
                animationTypeForReplace: 'push',
              }}
            />
            <Stack.Screen
              name="PremiumContentManagement"
              component={PremiumContentManagementScreen}
              options={{
                presentation: 'card',
                animationTypeForReplace: 'push',
                title: 'Premium Content',
              }}
            />
            <Stack.Screen
              name="PremiumContentDetail"
              component={PremiumContentDetailScreen}
              options={{
                presentation: 'card',
                animationTypeForReplace: 'push',
                headerShown: false,
              }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

