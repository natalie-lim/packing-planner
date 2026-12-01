import { SymbolView } from "expo-symbols";
import { Pressable } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { logOut } from "@/services/auth";

/** Tiny log-out icon pinned to the top-right corner of every signed-in screen. */
export function LogoutButton() {
  const insets = useSafeAreaInsets();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Log out"
      hitSlop={12}
      onPress={() => logOut().catch((e) => console.warn("logOut failed", e))}
      className="absolute items-center justify-center active:opacity-50"
      style={{ top: insets.top + 4, right: 16, width: 28, height: 28 }}
    >
      <SymbolView
        name={{
          ios: "rectangle.portrait.and.arrow.right",
          android: "logout",
          web: "logout",
        }}
        size={20}
        tintColor="#6b8577"
      />
    </Pressable>
  );
}
