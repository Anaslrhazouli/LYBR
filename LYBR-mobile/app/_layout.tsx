import '../global.css';
import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { View, ActivityIndicator } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAuthStore } from '../src/stores/authStore';
import { colors } from '../src/theme';
import { Logo } from '../src/components/ui/Logo';

// Prevent splash screen from auto-hiding
SplashScreen.preventAutoHideAsync();

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 2,
    },
  },
});

export default function RootLayout() {
  const { initialize, status } = useAuthStore();
  const [fontError, setFontError] = useState(false);

  // Load fonts with error handling
  const [fontsLoaded, fontLoadError] = useFonts({
    'Satoshi-Regular': require('../assets/fonts/Satoshi-Regular.otf'),
    'Satoshi-Medium': require('../assets/fonts/Satoshi-Medium.otf'),
    'Satoshi-Bold': require('../assets/fonts/Satoshi-Bold.otf'),
    'KaushanScript-Regular': require('../assets/fonts/KaushanScript-Regular.ttf'),
    'Poppins-SemiBold': require('@expo-google-fonts/poppins/600SemiBold/Poppins_600SemiBold.ttf'),
    'Poppins-Bold': require('@expo-google-fonts/poppins/700Bold/Poppins_700Bold.ttf'),
  });

  // Handle font loading errors
  useEffect(() => {
    if (fontLoadError) {
      console.warn('Font loading error:', fontLoadError);
      setFontError(true);
    }
  }, [fontLoadError]);

  // Initialize auth
  useEffect(() => {
    initialize();
  }, []);

  // Hide splash screen when ready
  useEffect(() => {
    const ready = (fontsLoaded || fontError) && status !== 'loading';
    if (ready) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError, status]);

  // Show loading while fonts load or auth initializes
  if ((!fontsLoaded && !fontError) || status === 'loading') {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.dark,
        }}
      >
        <Logo size={72} color={colors.primary} style={{ marginBottom: 8 }} />
        <ActivityIndicator
          size="small"
          color={colors.primary}
          style={{ marginTop: 16 }}
        />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        </Stack>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
