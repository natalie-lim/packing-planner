import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useTrip } from "@/hooks/use-trip";
import { isBuried } from "@/lib/placement";
import {
  addActivity,
  deleteActivity,
  slotLabel,
  updateActivity,
  type Activity,
} from "@/services/activities";
import { ActivityModal } from "../components/activity-modal";
import { DayTabs } from "../components/day-tabs";
import { Nav } from "../components/nav";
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
  const entries = activities.filter((a) => a.day === day);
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

  const save = (value: {
    title: string;
    slot: Activity["slot"];
    itemIds: string[];
  }) =>
    run(() => {
      if (!uid || !tripId) throw new Error("Not ready");
      return editing && editing !== "new"
        ? updateActivity(uid, tripId, editing, value, activities, itemIds)
        : addActivity(uid, tripId, { ...value, day }, activities, itemIds);
    });

  return (
    <SafeAreaView className="flex-1 bg-[#f4f6f3]" edges={["top", "bottom"]}>
      <ScrollView contentContainerClassName="gap-5 px-6 pb-6 pt-4">
        <View className="gap-1">
          <Text className="text-xs font-semibold uppercase tracking-[2px] text-[#6b8577]">
            Packing planner
          </Text>
          <Text className="mt-2 text-base text-[#6b8577]">
            {trip.name} · {trip.numDays} {trip.numDays === 1 ? "day" : "days"}
          </Text>
          <Text className="text-5xl font-bold text-[#1a3d32]">Trip plan</Text>
        </View>

        <View className="h-px bg-[#dde3dd]" />

        <DayTabs days={days} day={day} onSelect={setDay} />

        <View className="gap-4">
          {entries.length === 0 && (
            <View className="rounded-xl bg-white px-5 py-4">
              <Text className="text-lg text-[#5b7568]">
                Nothing planned for day {day} yet.
              </Text>
            </View>
          )}

          {entries.map((a, idx) => {
            const night = a.slot === "night";
            const needed = items.filter((i) => a.itemIds.includes(i.id));
            const hard = needed.filter((i) => isBuried(i.placement, trip));
            return (
              <View key={a.id} className="flex-row gap-3">
                <View className="w-2 items-center">
                  <View className="mt-8 h-2 w-2 rounded-full bg-[#2a7f5f]" />
                  {idx < entries.length - 1 && (
                    <View className="-mb-4 w-px flex-1 bg-[#2a7f5f]" />
                  )}
                </View>
                <Pressable
                  onPress={() => setEditing(a)}
                  className={`flex-1 gap-1.5 rounded-3xl p-5 active:opacity-80 ${
                    night ? "bg-[#1a3d32]" : "bg-white"
                  }`}
                >
                  <Text
                    className={`text-base ${night ? "text-[#a9c4b5]" : "text-[#6b8577]"}`}
                  >
                    {slotLabel(a.slot)}
                  </Text>
                  <Text
                    className={`text-2xl font-bold ${night ? "text-white" : "text-[#1a3d32]"}`}
                  >
                    {a.title}
                  </Text>
                  <Text
                    className={`text-base ${night ? "text-[#d3e6d8]" : "text-[#5b7568]"}`}
                  >
                    {needed.length > 0
                      ? needed.map((i) => i.name).join(" · ")
                      : "No items yet · tap to add"}
                  </Text>
                  {hard.length > 0 && (
                    <View className="mt-2 self-start rounded-lg bg-[#f5dfb3] px-3 py-1.5">
                      <Text className="text-base font-bold text-[#8a5a1c]">
                        ! {hard.length}{" "}
                        {hard.length === 1 ? "item" : "items"} hard to reach
                      </Text>
                    </View>
                  )}
                </Pressable>
              </View>
            );
          })}

          <Pressable
            onPress={() => setEditing("new")}
            className="ml-5 items-center rounded-2xl bg-[#e3e8e2] py-5 active:opacity-70"
          >
            <Text className="text-lg text-[#5b7568]">+ Add activity</Text>
          </Pressable>
        </View>

        <Text className="text-base leading-6 text-[#6b8577]">
          Pick the items each activity needs. Auto-pack keeps what you need
          soonest easiest to reach.
        </Text>

        <Pressable
          className="items-center rounded-3xl bg-[#1a7259] py-5 active:opacity-80"
          onPress={() =>
            router.navigate({
              pathname: "/screens/reachability",
              params: { tripId, day: String(day) },
            })
          }
        >
          <Text className="text-xl font-bold text-white">
            See what&apos;s buried on day {day}
          </Text>
        </Pressable>
      </ScrollView>

      <Nav active="plan" tripId={tripId} />

      {editing && (
        <ActivityModal
          key={editing === "new" ? "new" : editing.id}
          initial={editing === "new" ? undefined : editing}
          items={items}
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
