import { router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { HomeButton } from "@/components/home-button";

const TOTAL = 7.8;
const LIMIT = 7;
const OVER = +(TOTAL - LIMIT).toFixed(1);

const HEAVIEST = [
  { name: "Clothes ×6", kg: "2.4 kg" },
  { name: "Shoes ×2", kg: "1.6 kg" },
  { name: "Laptop", kg: "1.4 kg" },
];

export default function WeightScreen() {
  const withinPct = (LIMIT / TOTAL) * 100;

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

        <View className="gap-4 rounded-3xl border border-[#ecd9b0] bg-[#fff6e5] p-5">
          <View className="flex-row items-center justify-between">
            <Text className="text-lg text-[#8a6a3c]">Estimated total</Text>
            <Text className="text-xs font-semibold uppercase text-[#8a6a3c]">
              Example values
            </Text>
          </View>
          <Text className="text-7xl font-bold text-[#1a3d32]">
            {TOTAL} kg
          </Text>
          <View className="h-3 flex-row overflow-hidden rounded-full">
            <View
              className="bg-[#84ae91]"
              style={{ width: `${withinPct}%` }}
            />
            <View className="flex-1 bg-[#bf8f3a]" />
          </View>
          <View className="flex-row justify-between">
            <Text className="text-base text-[#8a6a3c]">0</Text>
            <Text className="text-base font-bold text-[#8a5a1c]">
              {OVER} kg over {LIMIT} kg
            </Text>
          </View>
        </View>

        <Text className="text-2xl font-bold text-[#1a3d32]">
          Suggested to remove
        </Text>
        <View className="gap-2 rounded-3xl border border-[#c3dccb] bg-[#e1ede4] p-5">
          <View className="flex-row items-center justify-between">
            <Text className="text-lg font-bold text-[#1a3d32]">
              Shoes — extra pair
            </Text>
            <Text className="text-lg font-semibold text-[#2a7f5f]">−0.8 kg</Text>
          </View>
          <Text className="text-base text-[#6b8577]">
            Not used on any day · suggested to leave at home
          </Text>
        </View>

        <Text className="text-2xl font-bold text-[#1a3d32]">
          Heaviest items
        </Text>
        <View className="overflow-hidden rounded-3xl border border-[#dde3dd] bg-white">
          {HEAVIEST.map((h, idx) => (
            <View
              key={h.name}
              className={`flex-row items-center justify-between px-5 py-5 ${
                idx > 0 ? "border-t border-[#e5e9e4]" : ""
              }`}
            >
              <Text className="text-lg text-[#1a3d32]">{h.name}</Text>
              <Text className="text-lg text-[#6b8577]">{h.kg}</Text>
            </View>
          ))}
        </View>

        <Text className="text-base text-[#6b8577]">
          The weight estimate updates after removal.
        </Text>

        <Pressable
          className="items-center active:opacity-70"
          onPress={() => router.navigate("/screens/pack")}
        >
          <Text className="text-lg text-[#6b8577]">Keep both pairs and finish</Text>
        </Pressable>

        <Pressable
          className="items-center rounded-3xl bg-[#1a7259] py-5 active:opacity-80"
          onPress={() => router.navigate("/screens/pack")}
        >
          <Text className="text-xl font-bold text-white">
            Remove extra pair & finish
          </Text>
        </Pressable>
      </ScrollView>
      <HomeButton />
    </SafeAreaView>
  );
}
