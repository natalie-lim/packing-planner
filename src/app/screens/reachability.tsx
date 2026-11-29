import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { HomeButton } from "@/components/home-button";

const PERIODS = ["Day 1 AM", "Night 1", "Day 2", "Night 2"];

const LAYERS = [
  { label: "3 · Clothes ×5", bg: "bg-[#cce6d3]", bold: false },
  { label: "2 · Shoes ×1", bg: "bg-[#8fb59d]", bold: false },
  {
    label: "1 · Pajamas, Charger",
    bg: "bg-[#f5dfb3]",
    bold: true,
    tag: "needed tonight",
  },
  { label: "Front · Laptop, Toiletries", bg: "bg-[#dfece3]", bold: false },
];

const NEEDED = [
  { name: "Pajamas", status: "! Buried · 2 layers", buried: true },
  { name: "Charger", status: "! Buried · 2 layers", buried: true },
  { name: "Toiletries", status: "Easy · front", buried: false },
];

export default function ReachabilityScreen() {
  const [period, setPeriod] = useState(1);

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
            <Text className="text-base text-[#6b8577]">Day 1</Text>
            <Text className="text-4xl font-bold text-[#1a3d32]">
              Tonight&apos;s reach
            </Text>
          </View>
        </View>

        <View className="h-px bg-[#dde3dd]" />

        <View className="flex-row gap-2">
          {PERIODS.map((p, i) => (
            <Pressable
              key={p}
              onPress={() => setPeriod(i)}
              className={`flex-1 items-center rounded-2xl py-3 ${
                i === period ? "bg-[#1a7259]" : "bg-[#e3e8e2]"
              }`}
            >
              <Text
                className={`text-sm ${
                  i === period ? "font-bold text-white" : "text-[#6b8577]"
                }`}
              >
                {p}
              </Text>
            </Pressable>
          ))}
        </View>

        <View className="flex-row items-center justify-between">
          <Text className="text-2xl font-bold text-[#1a3d32]">
            Suitcase layers
          </Text>
          <View className="flex-row items-center gap-3">
            <View className="flex-row items-center gap-1.5">
              <View className="h-4 w-4 rounded bg-[#cce6d3]" />
              <Text className="text-sm text-[#6b8577]">Easy</Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              <View className="h-4 w-4 rounded bg-[#f5dfb3]" />
              <Text className="text-sm text-[#6b8577]">Buried</Text>
            </View>
          </View>
        </View>

        <View className="gap-3 rounded-[28px] bg-[#1a3d32] p-4">
          {LAYERS.map((l) => (
            <View
              key={l.label}
              className={`h-14 flex-row items-center justify-between rounded-xl px-4 ${l.bg}`}
            >
              <Text
                className={`text-lg text-[#1a3d32] ${l.bold ? "font-bold" : ""}`}
              >
                {l.label}
              </Text>
              {l.tag && (
                <Text className="text-sm font-bold text-[#8a5a1c]">
                  {l.tag}
                </Text>
              )}
            </View>
          ))}
        </View>

        <Text className="text-2xl font-bold text-[#1a3d32]">
          Needed tonight
        </Text>
        <View className="overflow-hidden rounded-3xl border border-[#dde3dd] bg-white">
          {NEEDED.map((n, idx) => (
            <View
              key={n.name}
              className={`flex-row items-center justify-between px-5 py-5 ${
                idx > 0 ? "border-t border-[#e5e9e4]" : ""
              }`}
            >
              <Text
                className={`text-lg text-[#1a3d32] ${n.buried ? "font-bold" : ""}`}
              >
                {n.name}
              </Text>
              <Text
                className={`text-base ${
                  n.buried ? "font-bold text-[#a8702a]" : "text-[#2a7f5f]"
                }`}
              >
                {n.status}
              </Text>
            </View>
          ))}
        </View>

        <View className="gap-2 rounded-3xl border border-[#c3dccb] bg-[#e1ede4] p-5">
          <Text className="text-xl font-bold text-[#1a3d32]">
            Automatic fix
          </Text>
          <Text className="text-lg leading-7 text-[#5b7568]">
            Pajamas + charger → lid pocket. Both become easy to reach; no
            dragging needed.
          </Text>
        </View>

        <Pressable className="items-center active:opacity-70">
          <Text className="text-base text-[#6b8577]">
            Adjust manually (optional)
          </Text>
        </Pressable>

        <Pressable
          className="items-center rounded-3xl bg-[#1a7259] py-5 active:opacity-80"
          onPress={() => router.navigate("/screens/dayplan")}
        >
          <Text className="text-xl font-bold text-white">
            Auto-arrange for tonight
          </Text>
        </Pressable>
      </ScrollView>
      <HomeButton />
    </SafeAreaView>
  );
}
