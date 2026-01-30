/**
 * Bottom Tab Navigator
 * Main tab navigation for authenticated users
 */

import React from 'react';
import { useColorScheme, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/Ionicons';
import { colors, spacing } from '../theme';
import { VideoFeedScreen } from '../screens/feed';
import { ExploreScreen } from '../screens/explore';
import { CreateScreen } from '../screens/create';
import { InboxScreen } from '../screens/inbox';
import { UserProfileScreen } from '../screens/profile';

export type BottomTabParamList = {
  Feed: undefined;
  Explore: undefined;
  Create: undefined;
  Inbox: undefined;
  Profile: undefined;
};

const Tab = createBottomTabNavigator<BottomTabParamList>();

export const BottomTabNavigator: React.FC = () => {
  const colorScheme = useColorScheme();
  const isLightMode = colorScheme === 'light';

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: string;

          if (route.name === 'Feed') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Explore') {
            iconName = focused ? 'compass' : 'compass-outline';
          } else if (route.name === 'Create') {
            iconName = focused ? 'add-circle' : 'add-circle-outline';
          } else if (route.name === 'Inbox') {
            iconName = focused ? 'chatbubbles' : 'chatbubbles-outline';
          } else if (route.name === 'Profile') {
            iconName = focused ? 'person' : 'person-outline';
          } else {
            iconName = 'ellipse-outline';
          }

          // In light mode, use black for active icons, gray for inactive
          const iconColor = focused 
            ? (isLightMode ? colors.neutral.black : colors.accent.teal)
            : (isLightMode ? colors.neutral[400] : colors.neutral[400]);

          return <Icon name={iconName} size={route.name === 'Create' ? size + 4 : size} color={iconColor} />;
        },
        tabBarActiveTintColor: isLightMode ? colors.neutral.black : colors.accent.teal, // Black in light mode, teal in dark
        tabBarInactiveTintColor: isLightMode ? colors.neutral[400] : colors.neutral[400],
        tabBarStyle: {
          backgroundColor: isLightMode ? colors.light.surface : colors.neutral.black,
          borderTopWidth: isLightMode ? StyleSheet.hairlineWidth : 0,
          borderTopColor: isLightMode ? colors.light.border : 'transparent',
          height: 90,
          paddingBottom: spacing[3],
          paddingTop: spacing[4],
          elevation: 20,
          shadowColor: isLightMode ? colors.neutral.black : colors.primary[500],
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: isLightMode ? 0.05 : 0.1,
          shadowRadius: 8,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '500',
          color: isLightMode ? colors.light.textSecondary : colors.neutral[400],
        },
        tabBarHideOnKeyboard: true,
      })}
    >
      <Tab.Screen
        name="Feed"
        component={VideoFeedScreen}
        options={{
          tabBarLabel: '',
        }}
      />
      <Tab.Screen
        name="Explore"
        component={ExploreScreen}
        options={{
          tabBarLabel: '',
        }}
      />
      <Tab.Screen
        name="Create"
        component={CreateScreen}
        options={{
          tabBarLabel: '',
        }}
      />
      <Tab.Screen
        name="Inbox"
        component={InboxScreen}
        options={{
          tabBarLabel: '',
        }}
      />
      <Tab.Screen
        name="Profile"
        component={UserProfileScreen}
        options={{
          tabBarLabel: '',
        }}
      />
    </Tab.Navigator>
  );
};

