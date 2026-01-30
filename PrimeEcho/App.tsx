/**
 * Tradewave - Video Commerce App
 * https://github.com/facebook/react-native
 *
 * @format
 */

import React, { useEffect, useState } from 'react';
import { StatusBar, useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import RNBootSplash from 'react-native-bootsplash';
import { AppNavigator } from './src/navigation/AppNavigator';
import { useUserStore } from './src/services';
import { userService } from './src/services/user/UserService';
import { isOnboardingCompleted } from './src/screens/onboarding';

function App() {
  const isDarkMode = useColorScheme() === 'dark';
  const setUser = useUserStore((state) => state.setUser);
  const setAuthenticated = useUserStore((state) => state.setAuthenticated);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const init = async () => {
      try {
        // Perform async auth check while native splash is visible
        const storedAuth = await userService.checkStoredAuth();
        if (storedAuth) {
          setUser(storedAuth.user);
          setAuthenticated(true);
        }

        // Check onboarding status
        const completed = await isOnboardingCompleted();
        // Store onboarding status if needed for navigation
        // The AppNavigator will handle routing based on auth state
      } catch (error) {
        console.error('Error initializing app:', error);
      } finally {
        // Hide native splash screen only after auth check completes
        await RNBootSplash.hide({ fade: true });
        setIsReady(true);
      }
    };

    init();
  }, [setUser, setAuthenticated]);

  // Don't render navigation until splash is hidden
  if (!isReady) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <StatusBar 
        barStyle={isDarkMode ? 'light-content' : 'dark-content'}
        translucent
        backgroundColor="transparent"
      />
      <AppNavigator />
    </SafeAreaProvider>
  );
}

export default App;
