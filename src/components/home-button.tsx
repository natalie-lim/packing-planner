import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Floating home button, pinned top-right below the status bar / notch. */
export function HomeButton() {
  const insets = useSafeAreaInsets();

  // replace() mounts a fresh home screen on top, which animates in using the
  // "slide_from_left" animation set on the index screen in the root layout.
  const goHome = () => router.replace("/");

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Go to home"
      onPress={goHome}
      style={{ top: insets.top + 4 }}
      className="absolute right-5 z-10 h-12 w-12 items-center justify-center rounded-2xl border border-[#b9d6c3] bg-[#dfece3] active:opacity-70"
    >
      <Image
        source={require("@/assets/icons/Home.png")}
        tintColor="#1a3d32"
        style={{ width: 26, height: 26 }}
        contentFit="contain"
      />
    </Pressable>
  );
}
