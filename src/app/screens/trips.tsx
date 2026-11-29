import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ensureUser } from "@/lib/firebase";
import { createTrip, subscribeTrips, type Trip } from "@/services/addtrips";

const DEFAULT_WEIGHT_LIMIT_LBS = "50";

export default function TripsScreen() {
  const [uid, setUid] = useState<string | null>(null);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [numDays, setNumDays] = useState("3");
  const [weightLimit, setWeightLimit] = useState(DEFAULT_WEIGHT_LIMIT_LBS);
  const [saving, setSaving] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;

    ensureUser()
      .then((userId) => {
        if (cancelled) return;
        setUid(userId);
        unsubscribe = subscribeTrips(
          userId,
          (nextTrips) => {
            setTrips(nextTrips);
            setLoading(false);
            setLoadError(null);
          },
          (error) => {
            setLoadError(error.message);
            setLoading(false);
          },
        );
      })
      .catch((error: Error) => {
        setLoadError(error.message);
        setLoading(false);
      });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  const openTrip = (trip: Trip) => {
    router.navigate({ pathname: "/screens/pack", params: { tripId: trip.id } });
  };

  const addTrip = async () => {
    if (!uid || saving) return;
    const parsedDays = Number(numDays);
    const parsedWeight = Number(weightLimit);
    if (!name.trim()) {
      setCreateError("Enter a name for this trip.");
      return;
    }
    if (!Number.isFinite(parsedDays) || parsedDays < 1) {
      setCreateError("Trip length must be at least one day.");
      return;
    }
    if (!Number.isFinite(parsedWeight) || parsedWeight <= 0) {
      setCreateError("Enter a weight limit greater than zero.");
      return;
    }

    setSaving(true);
    setCreateError(null);
    try {
      const tripId = await createTrip(uid, {
        name,
        numDays: parsedDays,
        weightLimitLbs: parsedWeight,
      });
      setCreateOpen(false);
      setName("");
      setNumDays("3");
      setWeightLimit(DEFAULT_WEIGHT_LIMIT_LBS);
      openTrip({
        id: tripId,
        name: name.trim(),
        numDays: parsedDays,
        weightLimitLbs: parsedWeight,
        totalWeightLbs: 0,
        compartments: [],
      });
    } catch (error) {
      setCreateError(
        error instanceof Error ? error.message : "Couldn't create this trip.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-[#f4f6f3]" edges={["top", "bottom"]}>
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-5 px-6 pb-6 pt-4"
        showsVerticalScrollIndicator={false}
      >
        <View className="gap-1">
          <Text className="text-xs font-semibold uppercase tracking-[2px] text-[#6b8577]">
            Packing planner
          </Text>
          <Text className="mt-2 text-base text-[#6b8577]">
            Your packing lists and plans, all in one place.
          </Text>
          <Text className="text-5xl font-bold text-[#1a3d32]">My trips</Text>
        </View>

        <View className="h-px bg-[#dde3dd]" />

        <View className="flex-row items-center justify-between">
          <Text className="text-xl font-bold text-[#1a3d32]">Saved trips</Text>
          <Text className="text-base text-[#6b8577]">
            {trips.length} {trips.length === 1 ? "trip" : "trips"}
          </Text>
        </View>

        {loading ? (
          <View className="items-center py-10">
            <ActivityIndicator color="#1a7259" />
          </View>
        ) : loadError ? (
          <View className="rounded-xl bg-white px-5 py-4">
            <Text className="text-lg text-[#8a5a1c]">{loadError}</Text>
          </View>
        ) : trips.length === 0 ? (
          <View className="gap-2 rounded-xl bg-white px-5 py-6">
            <Text className="text-lg font-bold text-[#1a3d32]">
              No trips yet
            </Text>
            <Text className="text-lg text-[#5b7568]">
              Create a trip to start a packing list and day plan.
            </Text>
          </View>
        ) : (
          trips.map((trip) => (
            <Pressable
              key={trip.id}
              accessibilityRole="button"
              onPress={() => openTrip(trip)}
              className="gap-3 rounded-3xl border border-[#b9d6c3] bg-[#dfece3] p-5 active:opacity-80"
            >
              <View className="flex-row items-start justify-between gap-3">
                <Text className="flex-1 text-2xl font-bold text-[#1a3d32]">
                  {trip.name}
                </Text>
                <View className="rounded-xl bg-[#1a7259] px-3 py-1">
                  <Text className="text-sm font-bold text-white">
                    {trip.numDays} {trip.numDays === 1 ? "day" : "days"}
                  </Text>
                </View>
              </View>
              <View className="h-px bg-[#b9d6c3]" />
              <View className="flex-row items-center justify-between">
                <Text className="text-xs font-semibold uppercase tracking-[1px] text-[#6b8577]">
                  Weight limit
                </Text>
                <Text className="text-lg text-[#1a3d32]">
                  {trip.weightLimitLbs} lb
                </Text>
              </View>
              <Text className="text-lg text-[#1a7259] underline">
                Open packing list & plan
              </Text>
            </Pressable>
          ))
        )}
      </ScrollView>

      <View className="gap-2 px-6 pb-4 pt-2">
        <Text className="text-center text-base text-[#6b8577]">
          A new adventure starts with a new trip.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setCreateError(null);
            setCreateOpen(true);
          }}
          className="items-center rounded-3xl bg-[#1a7259] py-5 active:opacity-80"
        >
          <Text className="text-xl font-bold text-white">+ Add trip</Text>
        </Pressable>
      </View>

      <Modal
        visible={createOpen}
        transparent
        animationType="slide"
        onRequestClose={() => {
          if (!saving) setCreateOpen(false);
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          className="flex-1 justify-end bg-black/35"
        >
          <View className="gap-5 rounded-t-[32px] bg-[#f4f6f3] px-6 pb-8 pt-6">
            <View className="flex-row items-center justify-between">
              <Text className="text-3xl font-bold text-[#1a3d32]">
                Add a trip
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                disabled={saving}
                onPress={() => setCreateOpen(false)}
                className="h-12 w-12 items-center justify-center rounded-xl bg-[#e8f1ea] active:opacity-70"
              >
                <Text className="text-2xl text-[#1a3d32]">×</Text>
              </Pressable>
            </View>

            <View className="gap-2">
              <Text className="text-base font-bold text-[#1a3d32]">
                Trip name
              </Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Weekend trip"
                placeholderTextColor="#8b9b91"
                maxLength={60}
                className="rounded-2xl border border-[#c3dccb] bg-[#eef3ee] px-4 py-4 text-lg text-[#1a3d32]"
              />
            </View>

            <View className="flex-row gap-4">
              <View className="flex-1 gap-2">
                <Text className="text-base font-bold text-[#1a3d32]">Days</Text>
                <TextInput
                  value={numDays}
                  onChangeText={setNumDays}
                  keyboardType="number-pad"
                  className="rounded-2xl border border-[#c3dccb] bg-[#eef3ee] px-4 py-4 text-lg text-[#1a3d32]"
                />
              </View>
              <View className="flex-1 gap-2">
                <Text className="text-base font-bold text-[#1a3d32]">
                  Weight limit
                </Text>
                <View className="flex-row items-center rounded-2xl border border-[#c3dccb] bg-[#eef3ee] px-4">
                  <TextInput
                    value={weightLimit}
                    onChangeText={setWeightLimit}
                    keyboardType="decimal-pad"
                    className="flex-1 py-4 text-lg text-[#1a3d32]"
                  />
                  <Text className="text-base text-[#5b7568]">lb</Text>
                </View>
              </View>
            </View>

            {createError && (
              <Text className="text-center text-base text-[#8a5a1c]">
                {createError}
              </Text>
            )}

            <Pressable
              disabled={saving || !uid}
              onPress={addTrip}
              className="items-center rounded-3xl bg-[#1a7259] py-5 active:opacity-80 disabled:opacity-50"
            >
              {saving ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text className="text-xl font-bold text-white">
                  Create trip
                </Text>
              )}
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}
