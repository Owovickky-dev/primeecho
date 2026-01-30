/**
 * Create Stack Navigator
 * Stack for the Create tab: CreateScreen and CreateShoutout (tab bar hidden on CreateShoutout)
 */

import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { CreateScreen } from '../screens/create';
import { CreateShoutoutScreen } from '../screens/live/CreateShoutoutScreen';

export type CreateStackParamList = {
  CreateMain: undefined;
  CreateShoutout: undefined;
};

const Stack = createStackNavigator<CreateStackParamList>();

export const CreateStackNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
      initialRouteName="CreateMain"
    >
      <Stack.Screen name="CreateMain" component={CreateScreen} />
      <Stack.Screen
        name="CreateShoutout"
        component={CreateShoutoutScreen}
        options={{
          presentation: 'card',
        }}
      />
    </Stack.Navigator>
  );
};
