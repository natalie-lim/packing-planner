import { router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { HomeButton } from "@/components/home-button";

const FRONT = ["Laptop", "Liquids bag", "Passport"];
const MAIN = [
  { label: "Clothes ×6", bg: "bg-[#84ae91]", text: "text-[#1a3d32]", h: "h-20" },
  { label: "Shoes ×2", bg: "bg-[#3f6b55]", text: "text-[#e8f2ea]", h: "h-20" },
  { label: "Pajamas\nCharger", bg: "bg-[#3f6b55]", text: "text-[#e8f2ea]", h: "h-24" },
];

const CHECKS = [
  { label: "Laptop reachable", ok: true },
  { label: "Liquids reachable", ok: true },
  { label: "Under weight limit", ok: false },
];

export default function CompartmentsScreen() {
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

        <View className="h-[380px] flex-row gap-3">
          {/* Front pocket */}
          <View className="flex-1 gap-3 rounded-3xl border border-[#dde3dd] bg-white p-3">
            <Text className="text-base font-bold text-[#1a3d32]">
              Front pocket
            </Text>
            {FRONT.map((i) => (
              <Pressable
                key={i}
                className="rounded-xl bg-[#dfece3] px-3 py-4 active:opacity-70"
              >
                <Text className="text-base text-[#1a3d32]">{i}</Text>
              </Pressable>
            ))}
            <View className="flex-1" />
            <Text className="text-sm text-[#1a7259]">Just moved</Text>
          </View>

          {/* Main */}
          <View className="flex-1 gap-3 rounded-3xl bg-[#1a3d32] p-3">
            <Text className="text-base font-bold text-white">Main</Text>
            {MAIN.map((i) => (
              <Pressable
                key={i.label}
                className={`justify-center rounded-xl px-3 active:opacity-70 ${i.bg} ${i.h}`}
              >
                <Text className={`text-base ${i.text}`}>{i.label}</Text>
              </Pressable>
            ))}
          </View>

          {/* Lid pocket */}
          <View className="flex-1 gap-3 rounded-3xl border border-[#dde3dd] bg-[#e8ece6] p-3">
            <Text className="text-base font-bold text-[#1a3d32]">
              Lid pocket
            </Text>
            <Text className="text-base text-[#6b8577]">Empty</Text>
          </View>
        </View>

        <Text className="text-base text-[#6b8577]">
          Placed automatically. Tap an item to adjust if needed.
        </Text>

        <View className="overflow-hidden rounded-3xl border border-[#dde3dd] bg-white">
          {CHECKS.map((c, idx) => (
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
          onPress={() => router.navigate("/screens/weight")}
        >
          <Text className="text-xl font-bold text-white">
            Next: check weight
          </Text>
        </Pressable>
      </ScrollView>
      <HomeButton />
    </SafeAreaView>
  );
}
