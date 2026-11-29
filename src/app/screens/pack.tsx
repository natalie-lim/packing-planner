import { router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { HomeButton } from "@/components/home-button";

const LAYERS = [
  { n: 3, label: "Clothes ×6", pos: "top", bg: "bg-[#cce6d3]" },
  { n: 2, label: "Shoes ×2", pos: "middle", bg: "bg-[#84ae91]" },
  { n: 1, label: "Toiletries, Laptop", pos: "bottom", bg: "bg-[#f5dfb3]" },
];

const UNPACKED = ["Charger", "Pajamas", "Passport"];

const TABS = [
  { label: "Pack", href: null },
  { label: "Plan", href: "/screens/dayplan" },
  { label: "Check", href: "/screens/airport" },
] as const;

export default function PackScreen() {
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
            Your trip · 3 days
          </Text>
          <Text className="text-5xl font-bold text-[#1a3d32]">Pack</Text>
        </View>

        <View className="h-px bg-[#dde3dd]" />

        <View className="flex-row items-baseline justify-between">
          <Text className="text-xl font-bold text-[#1a3d32]">
            Suitcase layers
          </Text>
          <Text className="text-sm text-[#6b8577]">top → bottom</Text>
        </View>

        <View className="gap-3 rounded-[28px] bg-[#1a3d32] p-5">
          {LAYERS.map((l) => (
            <View
              key={l.n}
              className={`h-16 flex-row items-center justify-between rounded-xl px-4 ${l.bg}`}
            >
              <Text className="text-lg font-bold text-[#1a3d32]">
                {l.n} · {l.label}
              </Text>
              <Text className="w-20 text-sm text-[#1a3d32]">{l.pos}</Text>
            </View>
          ))}
          <View className="h-16 flex-row items-center justify-between rounded-xl bg-[#355c49] px-4">
            <Text className="text-lg text-[#cce6d3]">Front pocket — empty</Text>
            <Text className="w-20 text-sm text-[#cce6d3]">outside</Text>
          </View>
        </View>

        <Text className="text-xl font-bold text-[#1a3d32]">Not packed yet</Text>
        <View className="rounded-xl bg-white px-5 py-4">
          <Text className="text-lg text-[#5b7568]">
            {UNPACKED.join("  ·  ")}
          </Text>
        </View>

        <Pressable
          className="gap-2 rounded-3xl border border-[#b9d6c3] bg-[#dfece3] p-5 active:opacity-80"
          onPress={() => router.navigate("/screens/takephoto")}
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
            onPress={() => router.push("/screens/confirmitem")}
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
              Example estimate
            </Text>
            <Text className="text-base text-[#1a3d32]">7.8 / 7 kg</Text>
          </View>
          <View className="h-2 overflow-hidden rounded-full bg-[#eee]">
            <View className="h-full w-full rounded-full bg-[#bf8f3a]" />
          </View>
        </View>

        <Pressable
          className="items-center rounded-3xl bg-[#1a7259] py-5 active:opacity-80"
          onPress={() => router.navigate("/screens/airport")}
        >
          <Text className="text-xl font-bold text-white">
            Auto-pack & rehearse
          </Text>
        </Pressable>
      </ScrollView>

      <View className="flex-row items-center justify-around border-t border-[#dde3dd] bg-[#f4f6f3] px-4 py-3">
        {TABS.map((t) => {
          const active = t.href === null;
          return (
            <Pressable
              key={t.label}
              disabled={active}
              onPress={() => t.href && router.navigate(t.href)}
              className={`rounded-full px-8 py-4 ${active ? "bg-[#dfece3]" : ""}`}
            >
              <Text
                className={`text-lg ${active ? "font-bold text-[#1a3d32]" : "text-[#6b8577]"}`}
              >
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <HomeButton />
    </SafeAreaView>
  );
}
