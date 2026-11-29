import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

export type NavTab = "trips" | "pack" | "plan" | "check";

const TABS = [
  { key: "trips", label: "Trips", pathname: "/screens/trips", needsTrip: false },
  { key: "pack", label: "Pack", pathname: "/screens/pack", needsTrip: true },
  { key: "plan", label: "Plan", pathname: "/screens/dayplan", needsTrip: true },
  { key: "check", label: "Check", pathname: "/screens/airport", needsTrip: true },
] as const;

type NavProps = {
  active: NavTab;
  /** Carried to the trip-specific tabs so they stay on the same trip. */
  tripId?: string;
};

export function Nav({ active, tripId }: NavProps) {
  return (
    <View className="flex-row items-center justify-around border-t border-[#dde3dd] bg-[#f4f6f3] px-2 py-3">
      {TABS.map((tab) => {
        const isActive = tab.key === active;
        return (
          <Pressable
            key={tab.key}
            disabled={isActive}
            onPress={() =>
              router.navigate({
                pathname: tab.pathname,
                params: tab.needsTrip && tripId ? { tripId } : {},
              })
            }
            className={`rounded-full px-5 py-4 ${isActive ? "bg-[#dfece3]" : ""}`}
          >
            <Text
              className={`text-lg ${
                isActive ? "font-bold text-[#1a3d32]" : "text-[#6b8577]"
              }`}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
