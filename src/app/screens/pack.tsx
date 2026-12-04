import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { subscribeActivities, type Activity } from "@/services/activities";
import { autoPack } from "@/lib/autoPack";
import { ensureUser } from "@/lib/firebase";
import {
  getOrCreateCurrentTripId,
  subscribeTrip,
  type Trip,
} from "@/services/addtrips";
import {
  savePlacements,
  subscribeItems,
  type PackedItem,
} from "@/services/items";
import { MovePicker } from "@/components/move-picker";
import { itemLabel } from "@/lib/placement";
import { Layers, type ItemForLayers } from "../components/layers";
import { Nav } from "../components/nav";

export default function PackScreen() {
  const params = useLocalSearchParams<{ tripId?: string }>();
  const [uid, setUid] = useState<string | null>(null);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [storedItems, setStoredItems] = useState<PackedItem[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [itemsError, setItemsError] = useState<string | null>(null);
  const tripId = params.tripId;
  const [packing, setPacking] = useState(false);
  const [packError, setPackError] = useState<string | null>(null);
  // Place an unpacked item by hand before auto-packing. (Added with help from Claude, Anthropic.)
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [placeError, setPlaceError] = useState<string | null>(null);
  const placeItem = async (placement: { compartmentId: string; layer: number }) => {
    if (!uid || !tripId || !selectedId) return;
    setPlaceError(null);
    try {
      await savePlacements(uid, tripId, [{ id: selectedId, placement }]);
      setSelectedId(null);
    } catch (e) {
      console.warn("place failed", e);
      setPlaceError("Couldn't place that item. Please try again.");
    }
  };

  const packAndRehearse = async () => {
    if (!uid || !tripId || packing) return;
    setPacking(true);
    setPackError(null);
    try {
      await savePlacements(uid, tripId, autoPack(storedItems, activities));
      router.navigate({ pathname: "/screens/airport", params: { tripId } });
    } catch (e) {
      console.warn("autoPack failed", e);
      setPackError("Couldn't save the packing plan. Please try again.");
    } finally {
      setPacking(false);
    }
  };

  // No tripId in the URL (e.g. right after login): open the latest trip.
  useEffect(() => {
    let cancelled = false;
    ensureUser()
      .then(async (nextUid) => {
        if (cancelled) return;
        setUid(nextUid);
        if (!tripId) {
          const id = await getOrCreateCurrentTripId(nextUid);
          if (!cancelled) router.setParams({ tripId: id });
        }
      })
      .catch((error: Error) => {
        if (cancelled) return;
        setItemsError(error.message);
        setLoadingItems(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tripId]);

  useEffect(() => {
    if (!uid || !tripId) return;
    const onError = (error: Error) => {
      setItemsError(error.message);
      setLoadingItems(false);
    };
    const unsubTrip = subscribeTrip(uid, tripId, setTrip, onError);
    const unsubItems = subscribeItems(
      uid,
      tripId,
      (nextItems) => {
        setStoredItems(nextItems);
        setLoadingItems(false);
        setItemsError(null);
      },
      onError,
    );
    const unsubActivities = subscribeActivities(
      uid,
      tripId,
      setActivities,
      onError,
    );
    return () => {
      unsubTrip();
      unsubItems();
      unsubActivities();
    };
  }, [uid, tripId]);

  const items: ItemForLayers[] = storedItems.map((item) => ({
    id: item.id,
    name: item.name,
    category: item.category,
    quantity: item.quantity,
    flags: item.flags,
    placement: item.placement ?? null,
  }));
  const unpackedItems = items.filter((item) => item.placement === null);
  const totalWeightLb = storedItems.reduce(
    (total, item) => total + item.weightLbsEach * item.quantity,
    0,
  );
  const weightLimitLb = trip?.weightLimitLbs ?? 0;
  const weightPercent =
    weightLimitLb > 0
      ? Math.min(100, (totalWeightLb / weightLimitLb) * 100)
      : 0;

  return (
    <SafeAreaView className="flex-1 bg-[#f4f6f3]" edges={["top", "bottom"]}>
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-6 pb-6 pt-4 gap-5"
      >
        <View className="gap-1">
          <Text className="text-xs font-semibold uppercase tracking-[2px] text-[#6b8577]">
            Packing planner
          </Text>
          <Text className="mt-2 text-base text-[#6b8577]">
            {trip
              ? `${trip.name} · ${trip.numDays} ${trip.numDays === 1 ? "day" : "days"}`
              : "Loading trip…"}
          </Text>
          <Text className="text-5xl font-bold text-[#1a3d32]">Pack</Text>
        </View>

        <View className="h-px bg-[#dde3dd]" />

        {trip && <Layers trip={trip} items={items} />}

        <Text className="text-xl font-bold text-[#1a3d32]">Not packed yet</Text>
        <View className="gap-3 rounded-xl bg-white px-5 py-4">
          {loadingItems || itemsError || unpackedItems.length === 0 ? (
            <Text className="text-lg text-[#5b7568]">
              {loadingItems
                ? "Loading items…"
                : itemsError
                  ? itemsError
                  : "No unpacked items"}
            </Text>
          ) : (
            <>
              <View className="flex-row flex-wrap gap-2">
                {unpackedItems.map((item) => (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${itemLabel(item)}, tap to place`}
                    onPress={() => setSelectedId(item.id === selectedId ? null : item.id)}
                    className={`rounded-full px-4 py-2 active:opacity-70 ${
                      item.id === selectedId
                        ? "border-2 border-[#1a7259] bg-[#dfece3]"
                        : "bg-[#eef3ee]"
                    }`}
                  >
                    <Text className="text-base text-[#1a3d32]">{itemLabel(item)}</Text>
                  </Pressable>
                ))}
              </View>
              <Text className="text-sm text-[#6b8577]">
                Tap an item to place it yourself, or let auto-pack do it.
              </Text>
            </>
          )}
        </View>
        {trip && selectedId && (
          <MovePicker
            itemName={itemLabel(unpackedItems.find((i) => i.id === selectedId) ?? { name: "item", quantity: 1 })}
            current={null}
            trip={trip}
            onPick={placeItem}
            onCancel={() => setSelectedId(null)}
            error={placeError}
          />
        )}

        <Pressable
          className="gap-2 rounded-3xl border border-[#b9d6c3] bg-[#dfece3] p-5 active:opacity-80"
          disabled={!tripId}
          onPress={() =>
            tripId &&
            router.navigate({
              pathname: "/screens/takephoto",
              params: { tripId },
            })
          }
        >
          <Text className="text-xl font-bold text-[#1a3d32]">
            + Add items from a photo
          </Text>
          <Text className="text-lg leading-7 text-[#5b7568]">
            Confirm item, size (e.g. XL) and quantity. Space in the suitcase
            updates automatically.
          </Text>
          <Pressable
            className="active:opacity-70"
            disabled={!tripId}
            onPress={() =>
              tripId &&
              router.push({
                pathname: "/screens/confirmitem",
                params: { tripId },
              })
            }
          >
            <Text className="text-lg text-[#1a7259] underline">
              Or enter item details
            </Text>
          </Pressable>
        </Pressable>

        <Text className="text-base text-[#6b8577]">
          Items are placed for you. Adjust only if needed.
        </Text>

        <View className="gap-3 rounded-xl bg-white px-5 py-4">
          <View className="flex-row items-center">
            <Text className="text-base text-[#1a3d32]">Weight</Text>
            <Text className="ml-4 flex-1 text-xs font-semibold uppercase tracking-[1px] text-[#6b8577]">
              Live item total
            </Text>
            <Text className="text-base text-[#1a3d32]">
              {totalWeightLb.toFixed(1)} / {weightLimitLb} lb
            </Text>
          </View>
          <View className="h-2 overflow-hidden rounded-full bg-[#eee]">
            <View
              className="h-full rounded-full bg-[#bf8f3a]"
              style={{ width: `${weightPercent}%` }}
            />
          </View>
        </View>

        {packError && (
          <Text className="text-center text-base text-[#8a5a1c]">
            {packError}
          </Text>
        )}
        <Pressable
          className="items-center rounded-3xl bg-[#1a7259] py-5 active:opacity-80"
          disabled={packing || !uid || !tripId}
          onPress={packAndRehearse}
        >
          <Text className="text-xl font-bold text-white">
            {packing ? "Packing…" : "Auto-pack & rehearse"}
          </Text>
        </Pressable>
      </ScrollView>

      <Nav active="pack" tripId={tripId} />
    </SafeAreaView>
  );
}
