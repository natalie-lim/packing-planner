import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useTrip } from "@/hooks/use-trip";
import {
  accessibleSpot,
  describePlacement,
  isBuried,
  itemLabel,
  mainLayerCount,
} from "@/lib/placement";
import { slotLabel } from "@/services/activities";
import { savePlacements } from "@/services/items";
import { ScreenStatus } from "../components/screen-status";

export default function ReachabilityScreen() {
  const { tripId, day: dayParam } = useLocalSearchParams<{
    tripId?: string;
    day?: string;
  }>();
  const day = Math.max(1, Number(dayParam) || 1);
  const { uid, trip, items, activities, loading, error } = useTrip(tripId);
  const [selected, setSelected] = useState(0);
  const [moving, setMoving] = useState(false);
  const [moveError, setMoveError] = useState<string | null>(null);

  if (!trip) return <ScreenStatus error={loading ? null : error} />;

  const periods = activities.filter((a) => a.day === day);
  const activity = periods[Math.min(selected, periods.length - 1)];
  const needed = activity
    ? items.filter((i) => activity.itemIds.includes(i.id))
    : [];
  const neededIds = new Set(needed.map((i) => i.id));
  const buried = needed.filter((i) => isBuried(i.placement, trip));
  const spot = accessibleSpot(trip);
  const spotLabel =
    trip.compartments.find((c) => c.id === spot.compartmentId)?.label ??
    "an easy spot";

  const layerCount = mainLayerCount(trip);
  const rows = [
    ...Array.from({ length: layerCount }, (_, k) => layerCount - k).map(
      (layer) => ({
        id: `main-${layer}`,
        label: `${layer} · `,
        inRow: items.filter(
          (i) =>
            i.placement?.compartmentId === "main" &&
            i.placement.layer === layer,
        ),
      }),
    ),
    ...trip.compartments
      .filter((c) => c.id !== "main")
      .map((c) => ({
        id: c.id,
        label: `${c.label} · `,
        inRow: items.filter((i) => i.placement?.compartmentId === c.id),
      })),
  ];

  const moveNeeded = async () => {
    if (!uid || !tripId || moving) return;
    setMoving(true);
    setMoveError(null);
    try {
      await savePlacements(
        uid,
        tripId,
        buried.map((i) => ({ id: i.id, placement: spot })),
      );
      router.navigate({ pathname: "/screens/dayplan", params: { tripId } });
    } catch (e) {
      console.warn("move failed", e);
      setMoveError("Couldn't move the items. Please try again.");
    } finally {
      setMoving(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#f4f6f3]">
      <ScrollView contentContainerClassName="gap-5 px-6 pb-6 pt-4">
        <Text className="text-xs font-semibold uppercase tracking-[2px] text-[#6b8577]">
          Packing planner
        </Text>

        <View className="flex-row items-center gap-4">
          <Pressable
            onPress={() => router.back()}
            className="h-14 w-14 items-center justify-center rounded-2xl border border-[#dde3dd] bg-white active:opacity-70"
          >
            <Text className="text-2xl text-[#1a3d32]">‹</Text>
          </Pressable>
          <View className="flex-1">
            <Text className="text-base text-[#6b8577]">Day {day}</Text>
            <Text className="text-4xl font-bold text-[#1a3d32]">
              What&apos;s buried
            </Text>
          </View>
        </View>

        <View className="h-px bg-[#dde3dd]" />

        {periods.length === 0 ? (
          <>
            <View className="rounded-xl bg-white px-5 py-4">
              <Text className="text-lg text-[#5b7568]">
                No activities on day {day} yet. Add some on the plan to see what
                you&apos;ll need to reach.
              </Text>
            </View>
            <Pressable
              className="items-center rounded-3xl bg-[#1a7259] py-5 active:opacity-80"
              onPress={() =>
                router.navigate({
                  pathname: "/screens/dayplan",
                  params: { tripId },
                })
              }
            >
              <Text className="text-xl font-bold text-white">Back to plan</Text>
            </Pressable>
          </>
        ) : (
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="gap-2"
            >
              {periods.map((p, i) => (
                <Pressable
                  key={p.id}
                  onPress={() => setSelected(i)}
                  className={`rounded-2xl px-4 py-3 ${
                    activity?.id === p.id ? "bg-[#1a7259]" : "bg-[#e3e8e2]"
                  }`}
                >
                  <Text
                    className={`text-sm ${
                      activity?.id === p.id
                        ? "font-bold text-white"
                        : "text-[#6b8577]"
                    }`}
                  >
                    {slotLabel(p.slot)} · {p.title}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            <View className="flex-row items-center justify-between">
              <Text className="text-2xl font-bold text-[#1a3d32]">
                Suitcase layers
              </Text>
              <View className="flex-row items-center gap-1.5">
                <View className="h-4 w-4 rounded bg-[#f5dfb3]" />
                <Text className="text-sm text-[#6b8577]">Needed, buried</Text>
              </View>
            </View>

            <View className="gap-3 rounded-[28px] bg-[#1a3d32] p-4">
              {rows.map((row) => {
                const isPocket = !row.id.startsWith("main-");
                const hasBuried = row.inRow.some(
                  (i) => neededIds.has(i.id) && isBuried(i.placement, trip),
                );
                const hasNeeded = row.inRow.some((i) => neededIds.has(i.id));
                return (
                  <View
                    key={row.id}
                    className={`min-h-14 flex-row items-center justify-between rounded-xl px-4 py-2 ${
                      hasBuried
                        ? "bg-[#f5dfb3]"
                        : isPocket
                          ? "bg-[#dfece3]"
                          : "bg-[#cce6d3]"
                    }`}
                  >
                    <Text
                      className={`flex-1 text-lg text-[#1a3d32] ${hasNeeded ? "font-bold" : ""}`}
                    >
                      {row.label}
                      {row.inRow.length > 0
                        ? row.inRow.map(itemLabel).join(", ")
                        : "Empty"}
                    </Text>
                    {hasBuried && (
                      <Text className="text-sm font-bold text-[#8a5a1c]">
                        needed
                      </Text>
                    )}
                  </View>
                );
              })}
            </View>

            <Text className="text-2xl font-bold text-[#1a3d32]">
              Needed for {activity?.title}
            </Text>
            <View className="overflow-hidden rounded-3xl border border-[#dde3dd] bg-white">
              {needed.length === 0 ? (
                <Text className="px-5 py-5 text-lg text-[#6b8577]">
                  No items picked for this activity.
                </Text>
              ) : (
                needed.map((n, idx) => {
                  const hard = isBuried(n.placement, trip);
                  return (
                    <View
                      key={n.id}
                      className={`flex-row items-center justify-between px-5 py-5 ${
                        idx > 0 ? "border-t border-[#e5e9e4]" : ""
                      }`}
                    >
                      <Text
                        className={`flex-1 text-lg text-[#1a3d32] ${hard ? "font-bold" : ""}`}
                      >
                        {itemLabel(n)}
                      </Text>
                      <Text
                        className={`text-base ${
                          hard
                            ? "font-bold text-[#a8702a]"
                            : "text-[#2a7f5f]"
                        }`}
                      >
                        {hard ? "! " : ""}
                        {describePlacement(n.placement, trip)}
                      </Text>
                    </View>
                  );
                })
              )}
            </View>

            {buried.length > 0 ? (
              <>
                <View className="gap-2 rounded-3xl border border-[#c3dccb] bg-[#e1ede4] p-5">
                  <Text className="text-xl font-bold text-[#1a3d32]">
                    Automatic fix
                  </Text>
                  <Text className="text-lg leading-7 text-[#5b7568]">
                    {buried.map((i) => i.name).join(" + ")} → {spotLabel}.{" "}
                    {buried.length === 1 ? "It becomes" : "They become"} easy to
                    reach; no dragging needed.
                  </Text>
                </View>
                {moveError && (
                  <Text className="text-center text-base text-[#8a5a1c]">
                    {moveError}
                  </Text>
                )}
                <Pressable
                  className="items-center rounded-3xl bg-[#1a7259] py-5 active:opacity-80"
                  disabled={moving}
                  onPress={moveNeeded}
                >
                  <Text className="text-xl font-bold text-white">
                    {moving ? "Moving…" : `Move to ${spotLabel}`}
                  </Text>
                </Pressable>
              </>
            ) : (
              <Pressable
                className="items-center rounded-3xl bg-[#1a7259] py-5 active:opacity-80"
                onPress={() =>
                  router.navigate({
                    pathname: "/screens/dayplan",
                    params: { tripId },
                  })
                }
              >
                <Text className="text-xl font-bold text-white">
                  Everything is easy to reach
                </Text>
              </Pressable>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
