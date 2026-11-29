import { Image } from "expo-image";
import { router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { HomeButton } from "@/components/home-button";

const ITEMS = [
  { name: "Laptop", detail: "Bottom · 2 layers down → front pocket" },
  {
    name: "Liquids (toiletries)",
    detail: "Bottom · 2 layers down → front pocket",
  },
];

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

        <View className="gap-3 rounded-3xl border border-[#ecd9b0] bg-[#faefd9] p-4">
          <View className="flex-row items-center gap-3">
            <View className="h-8 w-8 items-center justify-center rounded-lg bg-[#a8702a]">
              <Text className="font-bold text-white">!</Text>
            </View>
            <Text className="text-lg font-bold text-[#8a5a1c]">
              2 items are under your clothes
            </Text>
          </View>
          {ITEMS.map((i) => (
            <View
              key={i.name}
              className="gap-1 rounded-2xl bg-[#fffaf0] px-4 py-3"
            >
              <Text className="text-lg font-bold text-[#1a3d32]">{i.name}</Text>
              <Text className="text-base text-[#8a6a3c]">{i.detail}</Text>
            </View>
          ))}
        </View>

        <View className="gap-2">
          <Text className="text-lg font-bold text-[#1a3d32]">
            One tap moves both. No dragging needed.
          </Text>
          <Text className="text-base text-[#6b8577]">
            You can review their placement on the next screen.
          </Text>
        </View>

        <View className="h-4" />

        <Pressable
          className="items-center rounded-3xl bg-[#1a7259] py-5 active:opacity-80"
          onPress={() => router.navigate("/screens/compartments")}
        >
          <Text className="text-xl font-bold text-white">
            Move both to accessible pockets
          </Text>
        </Pressable>
        <Pressable
          className="items-center active:opacity-70"
          onPress={() => router.navigate("/screens/weight")}
        >
          <Text className="text-lg text-[#6b8577]">Skip this step</Text>
        </Pressable>
      </ScrollView>
      <HomeButton />
    </SafeAreaView>
  );
}
