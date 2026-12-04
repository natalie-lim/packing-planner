// Bottom tabs: Pack · Plan · Rehearse. Trips is reached from the "‹ Trips" link.
// (Written with help from Claude, Anthropic.)
import { router } from "expo-router";
import { CalendarDays, CirclePlay, Luggage, type LucideIcon } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { T } from "./text";
import { C } from "./theme";

export type Tab = "pack" | "plan" | "rehearse";

const TABS: { key: Tab; label: string; pathname: "/screens/pack" | "/screens/dayplan" | "/screens/rehearse"; Icon: LucideIcon }[] = [
  { key: "pack", label: "Pack", pathname: "/screens/pack", Icon: Luggage },
  { key: "plan", label: "Plan", pathname: "/screens/dayplan", Icon: CalendarDays },
  { key: "rehearse", label: "Rehearse", pathname: "/screens/rehearse", Icon: CirclePlay },
];

export function TabBar({ active, tripId, badge = 0 }: { active: Tab; tripId?: string; badge?: number }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      accessibilityRole="tablist"
      style={{
        flexDirection: "row",
        backgroundColor: C.card,
        borderTopWidth: 1,
        borderColor: C.line,
        paddingTop: 8,
        paddingBottom: Math.max(insets.bottom, 12),
        paddingHorizontal: 16,
      }}
    >
      {TABS.map(({ key, label, pathname, Icon }) => {
        const on = key === active;
        const showBadge = key === "rehearse" && badge > 0;
        return (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={showBadge ? `${label}, ${badge} to check` : label}
            onPress={() => !on && router.navigate({ pathname, params: tripId ? { tripId } : {} })}
            style={{ flex: 1, alignItems: "center", gap: 3 }}
          >
            <View style={{ width: 60, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: on ? C.mint : "transparent" }}>
              <Icon size={22} color={on ? C.primaryText : C.muted} strokeWidth={2} />
              {showBadge && (
                <View style={{ position: "absolute", top: -3, right: 6, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: C.sand, borderWidth: 1.5, borderColor: C.card, alignItems: "center", justifyContent: "center" }}>
                  <T w={700} size={11} color={C.sandText}>{badge}</T>
                </View>
              )}
            </View>
            <T w={on ? 700 : 500} size={12} color={on ? C.primaryText : C.muted}>{label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}
