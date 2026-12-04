import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useTrip } from "@/hooks/use-trip";
import { describePlacement, isBuried, itemLabel } from "@/lib/placement";
import { savePlacements } from "@/services/items";
import { ScreenStatus } from "../components/screen-status";

const LAYER_STYLES = [
  { bg: "bg-[#f5dfb3]", text: "text-[#1a3d32]" }, // layer 1 (bottom)
  { bg: "bg-[#a9cdb5]", text: "text-[#1a3d32]" },
  { bg: "bg-white", text: "text-[#1a3d32]" },
];

export default function CompartmentsScreen() {
  const { tripId } = useLocalSearchParams<{ tripId?: string }>();
  const { uid, trip, items, loading, error } = useTrip(tripId);
  // Manual adjustment: tap an item, then pick where it goes.
  // (Added with help from Claude, Anthropic.)
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [moveError, setMoveError] = useState<string | null>(null);

  if (!trip) return <ScreenStatus error={loading ? null : error} />;

  const pockets = trip.compartments.filter((c) => c.id !== "main");
  const [leftPocket, ...otherPockets] = pockets;
  const itemsIn = (compartmentId: string, layer?: number) =>
    items.filter(
      (i) =>
        i.placement?.compartmentId === compartmentId &&
        (layer === undefined || i.placement.layer === layer),
    );

  // Every main item gets its own box, top layer first, so none can be dropped.
  const mainItems = items
    .filter((i) => i.placement?.compartmentId === "main")
    .sort((a, b) => (b.placement?.layer ?? 0) - (a.placement?.layer ?? 0));

  const totalWeightLb = items.reduce(
    (t, i) => t + i.weightLbsEach * i.quantity,
    0,
  );
  const laptops = items.filter((i) => i.flags?.laptop);
  const liquids = items.filter((i) => i.flags?.liquid);
  const reachable = (list: typeof items) =>
    list.every((i) => i.placement && !isBuried(i.placement, trip));
  const checks = [
    laptops.length > 0 && { label: "Laptop reachable", ok: reachable(laptops) },
    liquids.length > 0 && {
      label: "Liquids reachable",
      ok: reachable(liquids),
    },
    {
      label: "Under weight limit",
      ok: totalWeightLb <= trip.weightLimitLbs,
    },
  ].filter((c): c is { label: string; ok: boolean } => !!c);

  const selected = items.find((i) => i.id === selectedId) ?? null;
  const spots = trip.compartments.flatMap((c) =>
    c.id === "main"
      ? (c.layers ?? []).map((_, idx, arr) => {
          const layer = arr.length - idx; // top layer first
          return {
            key: `main:${layer}`,
            label: describePlacement({ compartmentId: "main", layer }, trip),
            placement: { compartmentId: "main", layer },
          };
        })
      : [{ key: `${c.id}:1`, label: c.label, placement: { compartmentId: c.id, layer: 1 } }],
  );
  const moveTo = async (placement: { compartmentId: string; layer: number }) => {
    if (!uid || !tripId || !selected) return;
    setMoveError(null);
    try {
      await savePlacements(uid, tripId, [{ id: selected.id, placement }]);
      setSelectedId(null);
    } catch (e) {
      console.warn("move failed", e);
      setMoveError("Couldn't move that item. Please try again.");
    }
  };
  const itemBox = (i: (typeof items)[number], bg: string) => (
    <Pressable
      key={i.id}
      accessibilityRole="button"
      accessibilityLabel={`${itemLabel(i)}, tap to move`}
      onPress={() => setSelectedId(i.id === selectedId ? null : i.id)}
      className={`rounded-xl px-3 py-4 active:opacity-70 ${bg} ${
        i.id === selectedId ? "border-2 border-[#1a7259]" : ""
      }`}
    >
      <Text className="text-base text-[#1a3d32]" numberOfLines={3}>
        {itemLabel(i)}
      </Text>
    </Pressable>
  );

  const renderPocket = (c: { id: string; label: string }) => {
    const list = itemsIn(c.id);
    return (
      <View
        key={c.id}
        className="flex-1 gap-3 rounded-3xl border border-[#dde3dd] bg-white p-3"
      >
        <Text className="text-base font-bold text-[#1a3d32]">{c.label}</Text>
        {list.length === 0 ? (
          <Text className="text-base text-[#6b8577]">Empty</Text>
        ) : (
          list.map((i) => itemBox(i, "bg-[#dfece3]"))
        )}
      </View>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-[#f4f6f3]">
      <ScrollView contentContainerClassName="gap-5 px-5 pb-6 pt-4">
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
            <Text className="text-base text-[#6b8577]">
              Rehearsal · step 2 of 3
            </Text>
            <Text className="text-4xl font-bold text-[#1a3d32]">
              Compartments
            </Text>
          </View>
        </View>

        <View className="h-px bg-[#dde3dd]" />

        <View className="flex-row gap-3">
          <View className="h-2 flex-1 rounded-full bg-[#2a7f5f]" />
          <View className="h-2 flex-1 rounded-full bg-[#2a7f5f]" />
          <View className="h-2 flex-1 rounded-full bg-[#dde3dd]" />
        </View>

        <Text className="text-2xl font-bold text-[#1a3d32]">Side view</Text>

        <View className="min-h-[380px] flex-row gap-3">
          {leftPocket && renderPocket(leftPocket)}

          {/* Main: one box per item, top layer first */}
          <View className="flex-1 gap-3 rounded-3xl border border-[#b9d6c3] bg-[#dfece3] p-3">
            <Text className="text-base font-bold text-[#1a3d32]">Main</Text>
            {mainItems.length === 0 ? (
              <Text className="text-base text-[#5b7568]">Empty</Text>
            ) : (
              mainItems.map((i) => {
                const style =
                  LAYER_STYLES[
                    Math.min(Math.max(i.placement?.layer ?? 1, 1), 3) - 1
                  ];
                return itemBox(i, style.bg);
              })
            )}
          </View>

          {otherPockets.length > 0 && (
            <View className="flex-1 gap-3">{otherPockets.map(renderPocket)}</View>
          )}
        </View>

        {selected ? (
          <View className="gap-3 rounded-3xl border border-[#b9d6c3] bg-white p-4">
            <Text className="text-lg font-bold text-[#1a3d32]">
              Move {itemLabel(selected)} to…
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {spots.map((spot) => {
                const current =
                  selected.placement?.compartmentId === spot.placement.compartmentId &&
                  selected.placement?.layer === spot.placement.layer;
                return (
                  <Pressable
                    key={spot.key}
                    disabled={current}
                    onPress={() => moveTo(spot.placement)}
                    className={`rounded-full px-4 py-3 active:opacity-70 ${
                      current ? "bg-[#dde3dd]" : "bg-[#dfece3]"
                    }`}
                  >
                    <Text className="text-base text-[#1a3d32]">
                      {spot.label}
                      {current ? " (here)" : ""}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {moveError && (
              <Text className="text-base text-[#8a5a1c]">{moveError}</Text>
            )}
            <Pressable onPress={() => setSelectedId(null)} className="active:opacity-70">
              <Text className="text-base text-[#1a7259] underline">Cancel</Text>
            </Pressable>
          </View>
        ) : (
          <Text className="text-base text-[#6b8577]">
            Placed automatically from your list. Tap an item to adjust if needed.
          </Text>
        )}

        <View className="overflow-hidden rounded-3xl border border-[#dde3dd] bg-white">
          {checks.map((c, idx) => (
            <View
              key={c.label}
              className={`flex-row items-center justify-between px-5 py-5 ${
                idx > 0 ? "border-t border-[#e5e9e4]" : ""
              }`}
            >
              <Text className="text-lg text-[#1a3d32]">{c.label}</Text>
              <Text
                className={`text-xl font-bold ${c.ok ? "text-[#2a7f5f]" : "text-[#a8702a]"}`}
              >
                {c.ok ? "✓" : "?"}
              </Text>
            </View>
          ))}
        </View>

        <View className="h-4" />

        <Pressable
          className="items-center rounded-3xl bg-[#1a7259] py-5 active:opacity-80"
          onPress={() =>
            router.navigate({ pathname: "/screens/weight", params: { tripId } })
          }
        >
          <Text className="text-xl font-bold text-white">
            Next: check weight
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
