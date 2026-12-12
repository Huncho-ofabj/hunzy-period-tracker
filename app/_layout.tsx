import * as SplashScreen from 'expo-splash-screen';
import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DatabaseProvider } from '../components/DatabaseProvider';
import { AppProvider, useApp } from '../store/AppContext';
import { useTheme } from '../store/ThemeContext';

SplashScreen.preventAutoHideAsync().catch((error: unknown) => {
  console.error('Unable to keep the native splash screen visible while loading preferences', error);
});

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <DatabaseProvider>
        <AppProvider>
          <AppNavigation />
        </AppProvider>
      </DatabaseProvider>
    </SafeAreaProvider>
  );
}

function AppNavigation() {
  const { ready } = useApp();
  const { colors, mode } = useTheme();
  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync().catch((error: unknown) => {
        console.error('Unable to hide the native splash screen after loading preferences', error);
      });
    }
  }, [ready]);
  if (!ready) return null;
  return <>
    <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(onboarding)" />
      <Stack.Screen name="(tabs)" />
    </Stack>
  </>;
}
