import { Image } from "expo-image";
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
} from "@/lib/placement";
import { savePlacements } from "@/services/items";
import { ScreenStatus } from "../components/screen-status";

function ScannerIllustration() {
  return (
    <View className="h-64 overflow-hidden rounded-[32px] bg-[#dfece3]">
      <Image
        source={require("@/assets/packing.png")}
        style={{ width: "90%", height: "90%" }}
        contentFit="contain"
      />
    </View>
  );
}

export default function AirportScreen() {
  const { tripId } = useLocalSearchParams<{ tripId?: string }>();
  const { uid, trip, items, loading, error } = useTrip(tripId);
  const [moving, setMoving] = useState(false);
  const [moveError, setMoveError] = useState<string | null>(null);

  if (!trip) return <ScreenStatus error={loading ? null : error} />;

  // Laptop and liquids have to come out at security.
  const security = items.filter((i) => i.flags?.laptop || i.flags?.liquid);
  const buried = security.filter((i) => isBuried(i.placement, trip));
  const spot = accessibleSpot(trip);
  const spotLabel =
    trip.compartments.find((c) => c.id === spot.compartmentId)?.label ?? "";

  const goNext = () =>
    router.navigate({ pathname: "/screens/compartments", params: { tripId } });

  const moveAll = async () => {
    if (!uid || !tripId || moving) return;
    setMoving(true);
    setMoveError(null);
    try {
      await savePlacements(
        uid,
        tripId,
        buried.map((i) => ({ id: i.id, placement: spot })),
      );
      goNext();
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
            <Text className="text-base text-[#6b8577]">
              Rehearsal · step 1 of 3
            </Text>
            <Text className="text-4xl font-bold text-[#1a3d32]">
              Airport security
            </Text>
          </View>
        </View>

        <View className="h-px bg-[#dde3dd]" />

        <View className="flex-row gap-3">
          <View className="h-2 flex-1 rounded-full bg-[#2a7f5f]" />
          <View className="h-2 flex-1 rounded-full bg-[#dde3dd]" />
          <View className="h-2 flex-1 rounded-full bg-[#dde3dd]" />
        </View>

        <ScannerIllustration />

        <Text className="text-2xl font-bold text-[#1a3d32]">
          Take out your laptop and liquids
        </Text>

        {security.length === 0 ? (
          <View className="rounded-xl bg-white px-5 py-4">
            <Text className="text-lg text-[#5b7568]">
              No laptop or liquids in this trip&apos;s list.
            </Text>
          </View>
        ) : (
          <View
            className={`gap-3 rounded-3xl border p-4 ${
              buried.length > 0
                ? "border-[#ecd9b0] bg-[#faefd9]"
                : "border-[#c3dccb] bg-[#e1ede4]"
            }`}
          >
            <View className="flex-row items-center gap-3">
              <View
                className={`h-8 w-8 items-center justify-center rounded-lg ${
                  buried.length > 0 ? "bg-[#a8702a]" : "bg-[#1a7259]"
                }`}
              >
                <Text className="font-bold text-white">
                  {buried.length > 0 ? "!" : "✓"}
                </Text>
              </View>
              <Text
                className={`flex-1 text-lg font-bold ${
                  buried.length > 0 ? "text-[#8a5a1c]" : "text-[#1a3d32]"
                }`}
              >
                {buried.length > 0
                  ? `${buried.length} ${buried.length === 1 ? "item is" : "items are"} under your clothes`
                  : "Everything is easy to reach"}
              </Text>
            </View>
            {security.map((i) => (
              <View
                key={i.id}
                className="gap-1 rounded-2xl bg-[#fffaf0] px-4 py-3"
              >
                <Text className="text-lg font-bold text-[#1a3d32]">
                  {itemLabel(i)}
                </Text>
                <Text className="text-base text-[#8a6a3c]">
                  {describePlacement(i.placement, trip)}
                  {isBuried(i.placement, trip) && spotLabel
                    ? ` → ${spotLabel}`
                    : ""}
                </Text>
              </View>
            ))}
          </View>
        )}

        {buried.length > 0 && (
          <View className="gap-2">
            <Text className="text-lg font-bold text-[#1a3d32]">
              One tap moves {buried.length === 1 ? "it" : "them all"}. No
              dragging needed.
            </Text>
            <Text className="text-base text-[#6b8577]">
              You can review their placement on the next screen.
            </Text>
          </View>
        )}

        <View className="h-4" />

        {moveError && (
          <Text className="text-center text-base text-[#8a5a1c]">
            {moveError}
          </Text>
        )}
        {buried.length > 0 ? (
          <>
            <Pressable
              className="items-center rounded-3xl bg-[#1a7259] py-5 active:opacity-80"
              disabled={moving}
              onPress={moveAll}
            >
              <Text className="text-xl font-bold text-white">
                {moving
                  ? "Moving…"
                  : `Move ${buried.length === 1 ? "it" : "all"} to ${spotLabel || "an accessible spot"}`}
              </Text>
            </Pressable>
            <Pressable
              className="items-center active:opacity-70"
              onPress={() =>
                router.navigate({
                  pathname: "/screens/weight",
                  params: { tripId },
                })
              }
            >
              <Text className="text-lg text-[#6b8577]">Skip this step</Text>
            </Pressable>
          </>
        ) : (
          <Pressable
            className="items-center rounded-3xl bg-[#1a7259] py-5 active:opacity-80"
            onPress={goNext}
          >
            <Text className="text-xl font-bold text-white">Next</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
