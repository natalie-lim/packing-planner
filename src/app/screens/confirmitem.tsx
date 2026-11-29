import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ensureUser } from "@/lib/firebase";
import { addItem } from "@/services/items";

const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "N/A"];
const CLOTHING = ["clothes", "shoes"];

export default function ConfirmItemScreen() {
  // Prefilled from the photo analysis (see takephoto.tsx); blank when entering manually.
  const params = useLocalSearchParams<{
    tripId: string;
    name?: string;
    category?: string;
    laptop?: string;
    liquid?: string;
    size?: string;
    quantity?: string;
    weightLbsEach?: string;
  }>();
  const [item, setItem] = useState(params.name ?? "");
  const [size, setSize] = useState(
    params.size ?? (CLOTHING.includes(params.category ?? "") ? "M" : "N/A"),
  );
  const [sizeOpen, setSizeOpen] = useState(false);
  const [qty, setQty] = useState(Math.max(1, Number(params.quantity) || 1));
  const [weight, setWeight] = useState(params.weightLbsEach ?? "0.44");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const confirm = async () => {
    if (saving) return;
    if (!params.tripId) {
      setSaveError("No trip selected. Go back and try again.");
      return;
    }
    setSaving(true);
    setSaveError(null);
    try {
      const uid = await ensureUser();
      await addItem(uid, params.tripId, {
        name: item.trim() || "Item",
        size,
        quantity: qty,
        weightLbsEach: Number.isFinite(parseFloat(weight))
          ? parseFloat(weight)
          : 0,
        category: params.category,
        flags: {
          laptop: params.laptop === "true",
          liquid: params.liquid === "true",
        },
      });
      router.navigate({
        pathname: "/screens/pack",
        params: { tripId: params.tripId },
      });
    } catch (e) {
      console.warn("addItem failed", e);
      setSaveError(
        "Couldn't save the item. Check your connection and try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  const perItem = parseFloat(weight);
  const total = Number.isFinite(perItem) ? perItem * qty : 0;

  return (
    <SafeAreaView className="flex-1 bg-[#f4f6f3]">
      <ScrollView
        contentContainerClassName="grow gap-5 px-6 pb-6 pt-4"
        keyboardShouldPersistTaps="handled"
      >
        <View className="flex-row items-center gap-4">
          <Pressable
            onPress={() => router.back()}
            className="h-12 w-12 items-center justify-center rounded-xl bg-[#e8f1ea] active:opacity-70"
          >
            <Text className="text-2xl text-[#1a3d32]">‹</Text>
          </Pressable>
          <Text className="text-3xl font-bold text-[#1a3d32]">
            Confirm item
          </Text>
        </View>

        <Text className="text-base text-[#5b7568]">
          Check the details before adding it to your suitcase.
        </Text>

        <View className="gap-2">
          <Text className="text-base font-bold text-[#1a3d32]">Item</Text>
          <TextInput
            value={item}
            onChangeText={setItem}
            className="rounded-2xl border border-[#c3dccb] bg-[#eef3ee] px-4 py-4 text-lg text-[#1a3d32]"
          />
        </View>

        <View className="flex-row gap-4">
          <View className="flex-1 gap-2">
            <Text className="text-base font-bold text-[#1a3d32]">Size</Text>
            <Pressable
              onPress={() => setSizeOpen((o) => !o)}
              className="flex-row items-center justify-between rounded-2xl border border-[#c3dccb] bg-[#eef3ee] px-4 py-4"
            >
              <Text className="text-lg text-[#1a3d32]">{size}</Text>
              <Text className="text-[#2a7f5f]">{sizeOpen ? "⌃" : "⌄"}</Text>
            </Pressable>
          </View>

          <View className="flex-1 gap-2">
            <Text className="text-base font-bold text-[#1a3d32]">Quantity</Text>
            <View className="flex-row items-center justify-between rounded-2xl border border-[#c3dccb] bg-[#eef3ee] px-4 py-2">
              <Pressable
                onPress={() => setQty((q) => Math.max(1, q - 1))}
                className="px-2 py-2 active:opacity-60"
              >
                <Text className="text-2xl text-[#2a7f5f]">−</Text>
              </Pressable>
              <Text className="text-lg font-bold text-[#1a3d32]">{qty}</Text>
              <Pressable
                onPress={() => setQty((q) => q + 1)}
                className="px-2 py-2 active:opacity-60"
              >
                <Text className="text-2xl text-[#2a7f5f]">+</Text>
              </Pressable>
            </View>
          </View>
        </View>

        {sizeOpen && (
          <View className="flex-row flex-wrap gap-2">
            {SIZES.map((s) => (
              <Pressable
                key={s}
                onPress={() => {
                  setSize(s);
                  setSizeOpen(false);
                }}
                className={`rounded-xl px-4 py-2 ${
                  s === size ? "bg-[#1a7259]" : "bg-[#dfece3]"
                }`}
              >
                <Text
                  className={
                    s === size ? "font-bold text-white" : "text-[#1a3d32]"
                  }
                >
                  {s}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        <View className="gap-2">
          <Text className="text-base font-bold text-[#1a3d32]">
            Estimated weight
          </Text>
          <View className="flex-row items-center rounded-2xl border border-[#c3dccb] bg-[#eef3ee] px-4">
            <TextInput
              value={weight}
              onChangeText={setWeight}
              keyboardType="decimal-pad"
              className="flex-1 py-4 text-lg text-[#1a3d32]"
            />
            <Text className="text-base text-[#5b7568]">lb</Text>
          </View>
          <Text className="text-sm text-[#5b7568]">
            Per item · adjust the estimate if needed.
          </Text>
        </View>

        <View className="h-px bg-[#c3dccb]" />

        <View className="flex-row items-center justify-between">
          <Text className="text-base text-[#5b7568]">
            Total weight · {qty} {qty === 1 ? "item" : "items"}
          </Text>
          <Text className="text-2xl font-bold text-[#1a3d32]">
            {total.toFixed(2)} lb
          </Text>
        </View>

        <View className="min-h-8 flex-1" />

        {saveError && (
          <Text className="text-center text-base text-[#8a5a1c]">
            {saveError}
          </Text>
        )}
        <Pressable
          className="items-center rounded-3xl bg-[#1a7259] py-5 active:opacity-80"
          onPress={confirm}
          disabled={saving}
        >
          <Text className="text-xl font-bold text-white">
            {saving ? "Saving…" : "Confirm & add to suitcase"}
          </Text>
        </Pressable>
        <Pressable
          className="items-center active:opacity-70"
          onPress={() => router.back()}
        >
          <Text className="text-base text-[#1a7259]">Retake photo</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
