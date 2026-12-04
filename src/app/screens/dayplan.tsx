// Plan: moments for each day, the items they need, and whether those are reachable.
// (Redesigned with help from Claude, Anthropic.)
import { router, useLocalSearchParams } from "expo-router";
import { ChevronRight, Plus } from "lucide-react-native";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useTrip } from "@/hooks/use-trip";
import { dayLabel } from "@/lib/dates";
import { buildMoments, issueCount } from "@/lib/rehearse";
import {
  addActivity,
  deleteActivity,
  slotLabel,
  updateActivity,
  type Activity,
} from "@/services/activities";
import { TabHeader } from "@/ui/header";
import { ItemChip, type Mark } from "@/ui/suitcase";
import { TabBar } from "@/ui/tabbar";
import { T } from "@/ui/text";
import { C } from "@/ui/theme";
import { ActivityModal } from "../components/activity-modal";
import { DayTabs } from "../components/day-tabs";
import { ScreenStatus } from "../components/screen-status";

export default function DayPlanScreen() {
  const { tripId } = useLocalSearchParams<{ tripId?: string }>();
  const { uid, trip, items, activities, loading, error } = useTrip(tripId);
  const [day, setDay] = useState(1);
  // "new" = adding; an Activity = editing it; null = closed.
  const [editing, setEditing] = useState<Activity | "new" | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  if (!trip) return <ScreenStatus error={loading ? null : error} />;

  const itemIds = items.map((i) => i.id);
  const moments = buildMoments(trip, items, activities);
  const today = moments.filter((m) => m.activity?.day === day);
  const days = Array.from({ length: trip.numDays }, (_, i) => i + 1);

  const close = () => {
    setEditing(null);
    setSaveError(null);
  };

  const run = async (action: () => Promise<unknown>) => {
    if (saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      await action();
      close();
    } catch (e) {
      console.warn("activity save failed", e);
      setSaveError("Couldn't save. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  };

  const save = (value: { title: string; slot: Activity["slot"]; itemIds: string[] }) =>
    run(() => {
      if (!uid || !tripId) throw new Error("Not ready");
      return editing && editing !== "new"
        ? updateActivity(uid, tripId, editing, value, activities, itemIds)
        : addActivity(uid, tripId, { ...value, day }, activities, itemIds);
    });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={["top"]}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 24, gap: 16 }}>
        <TabHeader title="Plan" subtitle="Add the moments that matter. Skip the rest." />
        <DayTabs days={days} day={day} onSelect={setDay} label={(d) => dayLabel(trip, d)} />

        <View style={{ gap: 10 }}>
          {today.length === 0 && (
            <View style={{ backgroundColor: C.card, borderRadius: 16, padding: 16 }}>
              <T size={14.5} color={C.muted}>Nothing planned for {dayLabel(trip, day)} yet.</T>
            </View>
          )}
          {today.map((m) => {
            const a = m.activity!;
            const marks: Record<string, Mark> = Object.fromEntries(m.buried.map((i) => [i.id, "buried" as Mark]));
            return (
              <Pressable
                key={a.id}
                accessibilityRole="button"
                accessibilityLabel={`${slotLabel(a.slot)}: ${a.title}. ${m.status}. Tap to edit.`}
                onPress={() => setEditing(a)}
                style={{ backgroundColor: C.card, borderRadius: 16, padding: 14, gap: 10 }}
              >
                <View style={{ flexDirection: "row", alignItems: "baseline", gap: 10 }}>
                  <T w={600} size={12.5} color={C.muted} style={{ width: 70 }}>{slotLabel(a.slot)}</T>
                  <T w={600} size={16} style={{ flex: 1 }}>{a.title}</T>
                </View>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, paddingLeft: 80 }}>
                  {m.needed.length === 0 ? (
                    <T size={13} color={C.muted}>No items yet · tap to add</T>
                  ) : (
                    m.needed.map((i) => <ItemChip key={i.id} item={i} mark={marks[i.id]} dashed={!i.placement} />)
                  )}
                </View>
                {m.hasIssue && (
                  <View style={{ flexDirection: "row", alignItems: "center", paddingLeft: 80, gap: 8 }}>
                    <T w={600} size={13} color={C.warnText} style={{ flex: 1 }}>{m.status}</T>
                    <Pressable
                      accessibilityRole="link"
                      onPress={() => router.navigate({ pathname: "/screens/moment", params: { tripId, key: m.key } })}
                      hitSlop={8}
                      style={{ flexDirection: "row", alignItems: "center", minHeight: 32 }}
                    >
                      <T w={600} size={13} color={C.primaryText}>Rehearse</T>
                      <ChevronRight size={15} color={C.primaryText} />
                    </Pressable>
                  </View>
                )}
              </Pressable>
            );
          })}
          <Pressable
            accessibilityRole="button"
            onPress={() => setEditing("new")}
            style={{ height: 48, borderRadius: 14, borderWidth: 1.5, borderStyle: "dashed", borderColor: C.dashed, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }}
          >
            <Plus size={18} color={C.primaryText} />
            <T w={600} size={15} color={C.primaryText}>Add a moment</T>
          </Pressable>
        </View>
      </ScrollView>

      <TabBar active="plan" tripId={tripId} badge={issueCount(moments)} />

      {editing && (
        <ActivityModal
          key={editing === "new" ? "new" : editing.id}
          initial={editing === "new" ? undefined : editing}
          items={items}
          trip={trip}
          saving={saving}
          error={saveError}
          onSave={save}
          onDelete={
            editing !== "new"
              ? () =>
                  run(() => {
                    if (!uid || !tripId) throw new Error("Not ready");
                    return deleteActivity(uid, tripId, editing, itemIds);
                  })
              : undefined
          }
          onClose={close}
        />
      )}
    </SafeAreaView>
  );
}
