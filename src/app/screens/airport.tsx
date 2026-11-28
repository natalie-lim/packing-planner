import { router } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const ITEMS = [
  { name: "Laptop", detail: "Bottom · 2 layers down → front pocket" },
  { name: "Liquids (toiletries)", detail: "Bottom · 2 layers down → front pocket" },
];

function ScannerIllustration() {
  return (
    <View className="h-64 items-center justify-center rounded-[32px] bg-[#dfece3]">
      <View className="h-32 w-64">
        {/* scanner machine */}
        <View className="absolute bottom-3 right-0 h-28 w-14 rounded-lg bg-[#1a3d32]">
          <View className="mx-2 mt-3 h-1.5 rounded bg-[#a9c4b5]" />
          <View className="mx-2 mt-2 h-14 rounded bg-[#a9c4b5]" />
        </View>
        {/* belt */}
        <View className="absolute bottom-0 left-0 right-2 h-5 rounded-lg bg-[#1a3d32]" />
        {/* tray */}
        <View className="absolute bottom-4 left-2 right-10 h-3 rounded bg-[#e8f2ea]" />
        {/* laptop */}
        <View className="absolute bottom-6 left-8 h-20 w-32 rounded-t-md border-2 border-[#1a3d32] bg-[#3f8a6b]" />
        <View className="absolute bottom-[26px] left-6 h-2 w-36 rounded bg-[#1a3d32]" />
        {/* liquids bag */}
        <View className="absolute bottom-7 right-[72px] h-14 w-10 items-center justify-end rounded-md border border-[#1a3d32] bg-[#e8f2ea] pb-1">
          <View className="h-7 w-5 rounded-sm bg-[#a9c4b5]" />
        </View>
      </View>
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
            <View key={i.name} className="gap-1 rounded-2xl bg-[#fffaf0] px-4 py-3">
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
    </SafeAreaView>
  );
}
