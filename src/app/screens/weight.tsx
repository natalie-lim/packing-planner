import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { deadline } from "@/lib/autoPack";
import { useTrip } from "@/hooks/use-trip";
import { itemLabel } from "@/lib/placement";
import { removeItems } from "@/services/items";
import { ScreenStatus } from "../components/screen-status";

const lb = (n: number) => `${n.toFixed(1)} lb`;

export default function WeightScreen() {
  const { tripId } = useLocalSearchParams<{ tripId?: string }>();
  const { uid, trip, items, activities, loading, error } = useTrip(tripId);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  if (!trip) return <ScreenStatus error={loading ? null : error} />;

  const totalOf = (i: (typeof items)[number]) => i.weightLbsEach * i.quantity;
  const total = items.reduce((t, i) => t + totalOf(i), 0);
  const limit = trip.weightLimitLbs;
  const over = Math.max(0, total - limit);

  // Heaviest items that aren't needed at security or tied to a day, until the overage is covered.
  const suggested: typeof items = [];
  if (over > 0) {
    let saved = 0;
    const candidates = items
      .filter((i) => deadline(i, activities) === 99)
      .sort((a, b) => totalOf(b) - totalOf(a));
    for (const item of candidates) {
      if (saved >= over) break;
      suggested.push(item);
      saved += totalOf(item);
    }
  }
  const heaviest = [...items].sort((a, b) => totalOf(b) - totalOf(a)).slice(0, 3);

  const barWithinPct =
    total > limit ? (limit / total) * 100 : limit > 0 ? (total / limit) * 100 : 0;

  const finish = () =>
    router.navigate({ pathname: "/screens/pack", params: { tripId } });

  const removeAndFinish = async () => {
    if (!uid || !tripId || removing) return;
    setRemoving(true);
    setRemoveError(null);
    try {
      await removeItems(uid, tripId, suggested, activities);
      finish();
    } catch (e) {
      console.warn("removeItems failed", e);
      setRemoveError("Couldn't remove the items. Please try again.");
    } finally {
      setRemoving(false);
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
            <Text className="text-base text-[#6b8577]">
              Rehearsal · step 3 of 3
            </Text>
            <Text className="text-4xl font-bold text-[#1a3d32]">Weight</Text>
          </View>
        </View>

        <View className="h-px bg-[#dde3dd]" />

        <View className="flex-row gap-3">
          <View className="h-2 flex-1 rounded-full bg-[#2a7f5f]" />
          <View className="h-2 flex-1 rounded-full bg-[#2a7f5f]" />
          <View className="h-2 flex-1 rounded-full bg-[#2a7f5f]" />
        </View>

        <View
          className={`gap-4 rounded-3xl border p-5 ${
            over > 0
              ? "border-[#ecd9b0] bg-[#fff6e5]"
              : "border-[#c3dccb] bg-[#e1ede4]"
          }`}
        >
          <Text
            className={`text-lg ${over > 0 ? "text-[#8a6a3c]" : "text-[#5b7568]"}`}
          >
            Estimated total
          </Text>
          <Text className="text-7xl font-bold text-[#1a3d32]">
            {total.toFixed(1)} lb
          </Text>
          <View className="h-3 flex-row overflow-hidden rounded-full bg-[#eee]">
            <View
              className="bg-[#84ae91]"
              style={{ width: `${barWithinPct}%` }}
            />
            {over > 0 && <View className="flex-1 bg-[#bf8f3a]" />}
          </View>
          <View className="flex-row justify-between">
            <Text className="text-base text-[#6b8577]">0</Text>
            <Text
              className={`text-base font-bold ${over > 0 ? "text-[#8a5a1c]" : "text-[#2a7f5f]"}`}
            >
              {over > 0
                ? `${over.toFixed(1)} lb over ${limit} lb`
                : `${(limit - total).toFixed(1)} lb under ${limit} lb`}
            </Text>
          </View>
        </View>

        {suggested.length > 0 && (
          <>
            <Text className="text-2xl font-bold text-[#1a3d32]">
              Suggested to remove
            </Text>
            {suggested.map((i) => (
              <View
                key={i.id}
                className="gap-2 rounded-3xl border border-[#c3dccb] bg-[#e1ede4] p-5"
              >
                <View className="flex-row items-center justify-between">
                  <Text className="flex-1 text-lg font-bold text-[#1a3d32]">
                    {itemLabel(i)}
                  </Text>
                  <Text className="text-lg font-semibold text-[#2a7f5f]">
                    −{lb(totalOf(i))}
                  </Text>
                </View>
                <Text className="text-base text-[#6b8577]">
                  Not needed at security or on any day · suggested to leave
                  at home
                </Text>
              </View>
            ))}
          </>
        )}

        <Text className="text-2xl font-bold text-[#1a3d32]">
          Heaviest items
        </Text>
        <View className="overflow-hidden rounded-3xl border border-[#dde3dd] bg-white">
          {heaviest.length === 0 ? (
            <Text className="px-5 py-5 text-lg text-[#6b8577]">
              No items yet
            </Text>
          ) : (
            heaviest.map((h, idx) => (
              <View
                key={h.id}
                className={`flex-row items-center justify-between px-5 py-5 ${
                  idx > 0 ? "border-t border-[#e5e9e4]" : ""
                }`}
              >
                <Text className="text-lg text-[#1a3d32]">{itemLabel(h)}</Text>
                <Text className="text-lg text-[#6b8577]">{lb(totalOf(h))}</Text>
              </View>
            ))
          )}
        </View>

        {suggested.length > 0 && (
          <Text className="text-base text-[#6b8577]">
            The weight estimate updates after removal.
          </Text>
        )}

        {removeError && (
          <Text className="text-center text-base text-[#8a5a1c]">
            {removeError}
          </Text>
        )}

        {suggested.length > 0 ? (
          <>
            <Pressable
              className="items-center active:opacity-70"
              onPress={finish}
            >
              <Text className="text-lg text-[#6b8577]">
                Keep everything and finish
              </Text>
            </Pressable>
            <Pressable
              className="items-center rounded-3xl bg-[#1a7259] py-5 active:opacity-80"
              disabled={removing}
              onPress={removeAndFinish}
            >
              <Text className="text-xl font-bold text-white">
                {removing
                  ? "Removing…"
                  : `Remove ${suggested.length === 1 ? "this item" : `these ${suggested.length} items`} & finish`}
              </Text>
            </Pressable>
          </>
        ) : (
          <Pressable
            className="items-center rounded-3xl bg-[#1a7259] py-5 active:opacity-80"
            onPress={finish}
          >
            <Text className="text-xl font-bold text-white">Finish</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
