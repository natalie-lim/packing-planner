import "@/global.css";

import {
  DarkTheme,
  DefaultTheme,
  Redirect,
  Stack,
  ThemeProvider,
  useSegments,
} from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useColorScheme } from "react-native";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { LogoutButton } from "./components/logout-button";
import { useAuthUser } from "@/hooks/use-auth-user";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const { user, ready } = useAuthUser();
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

  if (!ready) return null;

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" options={{ animation: "slide_from_left" }} />
        {/* Bottom-nav tabs switch instantly instead of sliding. */}
        {["trips", "pack", "dayplan", "airport"].map((name) => (
          <Stack.Screen
            key={name}
            name={`screens/${name}`}
            options={{ animation: "none" }}
          />
        ))}
      </Stack>
      {user && !isAuthPage && section === "screens" && <LogoutButton />}
      {redirect && <Redirect href={redirect} />}
    </ThemeProvider>
  );
}
