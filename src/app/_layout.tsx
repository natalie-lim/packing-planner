import "@/global.css";

import {
  DarkTheme,
  DefaultTheme,
  Redirect,
  Stack,
  ThemeProvider,
  useSegments,
} from "expo-router";
import {
  IBMPlexSans_400Regular,
  IBMPlexSans_500Medium,
  IBMPlexSans_600SemiBold,
  IBMPlexSans_700Bold,
  useFonts,
} from "@expo-google-fonts/ibm-plex-sans";
import * as SplashScreen from "expo-splash-screen";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useColorScheme } from "react-native";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { useAuthUser } from "@/hooks/use-auth-user";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const { user, ready } = useAuthUser();
  // IBM Plex Sans for the whole app. (Added with help from Claude, Anthropic.)
  const [fontsLoaded] = useFonts({
    IBMPlexSans_400Regular,
    IBMPlexSans_500Medium,
    IBMPlexSans_600SemiBold,
    IBMPlexSans_700Bold,
  });
  const segments = useSegments() as string[];
  const section = segments[0];
  const screen = segments[1];

  const isAuthPage =
    section === "screens" &&
    (!screen ||
      screen === "index" ||
      screen === "login" ||
      screen === "signup");
  const redirect = !ready
    ? null
    : user && isAuthPage
      ? "/screens/trips"
      : !user && section === "screens" && !isAuthPage
        ? "/screens"
        : null;

  if (!ready || !fontsLoaded) return null;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" options={{ animation: "slide_from_left" }} />
        {/* Bottom-nav tabs switch instantly instead of sliding. */}
        {["trips", "pack", "dayplan", "rehearse"].map((name) => (
          <Stack.Screen
            key={name}
            name={`screens/${name}`}
            options={{ animation: "none" }}
          />
        ))}
      </Stack>
      {redirect && <Redirect href={redirect} />}
    </ThemeProvider>
    </GestureHandlerRootView>
  );
}
