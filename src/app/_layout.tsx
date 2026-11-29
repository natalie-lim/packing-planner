import '@/global.css';

import { DarkTheme, DefaultTheme, Stack, ThemeProvider, Redirect, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { useAuthUser } from '@/hooks/use-auth-user';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const { user, ready } = useAuthUser();
  const segments = useSegments() as string[];
  const section = segments[0];

  // Signed-out users only see the welcome/login/signup screens; signed-in users skip them.
  const isAuthPage = !section || section === 'login' || section === 'signup';
  const redirect = !ready
    ? null
    : user && isAuthPage
      ? '/screens/pack'
      : !user && section === 'screens'
        ? '/'
        : null;

  if (!ready) return null;

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" options={{ animation: 'slide_from_left' }} />
      </Stack>
      {redirect && <Redirect href={redirect} />}
    </ThemeProvider>
  );
}
