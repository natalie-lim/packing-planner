// Rehearse: airport security, each moment from the Plan, and weight — with status.
// Replaces the old fixed 3-step flow (security → compartments → weight).
// (Written with help from Claude, Anthropic.)
import { useLocalSearchParams } from "expo-router";
import { ChevronRight, Play } from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useTrip } from "@/hooks/use-trip";
import { dayLabel } from "@/lib/dates";
import { buildMoments, issueCount, type Moment } from "@/lib/rehearse";
import { slotLabel } from "@/services/activities";
import { Button } from "@/ui/buttons";
import { TabHeader } from "@/ui/header";
import { MomentIcon } from "@/ui/moment-icon";
import { openMoment } from "@/ui/open-moment";
import { TabBar } from "@/ui/tabbar";
import { T } from "@/ui/text";
import { C } from "@/ui/theme";
import { ScreenStatus } from "../components/screen-status";

export default function RehearseScreen() {
  const { tripId } = useLocalSearchParams<{ tripId?: string }>();
  const { trip, items, activities, loading, error } = useTrip(tripId);
  if (!trip || !tripId) return <ScreenStatus error={loading ? null : error} />;

  const moments = buildMoments(trip, items, activities);
  const subtitle = (m: Moment) =>
    m.kind === "security"
      ? "Laptop and liquids out"
      : m.kind === "weight"
        ? `Carry-on limit ${trip.weightLimitLbs} lb`
        : `${dayLabel(trip, m.activity!.day)} · ${slotLabel(m.activity!.slot)}`;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={["top"]}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, gap: 16 }}>
        <TabHeader title="Rehearse" subtitle="Walk through your trip before you zip up." />
        <View style={{ gap: 10 }}>
          {moments.map((m) => (
            <Pressable
              key={m.key}
              accessibilityRole="button"
              accessibilityLabel={`${m.title}, ${subtitle(m)}, ${m.status}`}
              onPress={() => openMoment(tripId, m)}
              style={{ backgroundColor: C.card, borderRadius: 16, padding: 14, flexDirection: "row", alignItems: "center", gap: 12 }}
            >
              <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: C.mintSoft, alignItems: "center", justifyContent: "center" }}>
                <MomentIcon moment={m} />
              </View>
              <View style={{ flex: 1, gap: 3, minWidth: 0 }}>
                <T w={600} size={16} numberOfLines={1}>{m.title}</T>
                <T size={13} color={C.muted} numberOfLines={1}>{subtitle(m)}</T>
              </View>
              <View style={{ borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4, backgroundColor: m.hasIssue ? C.sand : C.mint }}>
                <T w={600} size={12} color={m.hasIssue ? C.sandText : C.inkStrong}>{m.status}</T>
              </View>
              <ChevronRight size={18} color={C.dashed} />
            </Pressable>
          ))}
        </View>
        {activities.length === 0 && (
          <T size={13.5} color={C.muted} style={{ lineHeight: 19 }}>
            Add moments on the Plan tab, like your first night, to rehearse them here.
          </T>
        )}
      </ScrollView>
      <View style={{ paddingHorizontal: 20, paddingBottom: 12 }}>
        <Button
          label={`Rehearse all ${moments.length}`}
          icon={<Play size={16} color="#FFFFFF" fill="#FFFFFF" />}
          onPress={() => openMoment(tripId, moments[0], true)}
        />
      </View>
      <TabBar active="rehearse" tripId={tripId} badge={issueCount(moments)} />
    </SafeAreaView>
  );
}
