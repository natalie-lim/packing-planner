import { router } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { HomeButton } from "@/components/home-button";

type Entry = {
  when: string;
  title: string;
  items: string;
  night?: boolean;
  warning?: string;
};

const DAYS: Entry[][] = [
  [
    { when: "Morning", title: "Flight", items: "Laptop · Liquids · Passport" },
    {
      when: "Afternoon",
      title: "Add an activity",
      items: "Shoes (pair 1) · Outfit A",
    },
    {
      when: "Night 1 · hotel",
      title: "First night",
      items: "Pajamas · Toiletries · Charger",
      night: true,
      warning: "! 2 items hard to reach",
    },
  ],
  [
    { when: "Morning", title: "Add an activity", items: "Outfit B" },
    { when: "Afternoon", title: "Add an activity", items: "Shoes (pair 1)" },
    {
      when: "Night 2 · hotel",
      title: "Second night",
      items: "Pajamas · Toiletries · Charger",
      night: true,
    },
  ],
  [
    { when: "Morning", title: "Add an activity", items: "Outfit C" },
    { when: "Afternoon", title: "Flight home", items: "Laptop · Passport" },
  ],
];

const TABS = [
  { label: "Pack", href: "/screens/pack" },
  { label: "Plan", href: null },
  { label: "Check", href: "/screens/airport" },
] as const;

export default function DayPlanScreen() {
  const [day, setDay] = useState(0);
  const entries = DAYS[day];

  return (
    <SafeAreaView className="flex-1 bg-[#f4f6f3]" edges={["top", "bottom"]}>
      <ScrollView contentContainerClassName="gap-5 px-6 pb-6 pt-4">
        <View className="gap-1">
          <Text className="text-xs font-semibold uppercase tracking-[2px] text-[#6b8577]">
            Packing planner
          </Text>
          <Text className="mt-2 text-base text-[#6b8577]">
            Your trip · 3 days
          </Text>
          <Text className="text-5xl font-bold text-[#1a3d32]">Trip plan</Text>
        </View>

        <View className="h-px bg-[#dde3dd]" />

        <View className="flex-row rounded-3xl bg-[#e3e8e2] p-1.5">
          {DAYS.map((_, i) => (
            <Pressable
              key={i}
              onPress={() => setDay(i)}
              className={`flex-1 items-center rounded-2xl py-3 ${
                i === day ? "bg-[#1a7259]" : ""
              }`}
            >
              <Text
                className={`text-lg ${
                  i === day ? "font-bold text-white" : "text-[#6b8577]"
                }`}
              >
                Day {i + 1}
              </Text>
            </Pressable>
          ))}
        </View>

        <View className="gap-4">
          {entries.map((e, idx) => (
            <View key={`${day}-${idx}`} className="flex-row gap-3">
              <View className="w-2 items-center">
                <View className="mt-8 h-2 w-2 rounded-full bg-[#2a7f5f]" />
                {idx < entries.length - 1 && (
                  <View className="-mb-4 w-px flex-1 bg-[#2a7f5f]" />
                )}
              </View>
              <View
                className={`flex-1 gap-1.5 rounded-3xl p-5 ${
                  e.night ? "bg-[#1a3d32]" : "bg-white"
                }`}
              >
                <Text
                  className={`text-base ${e.night ? "text-[#a9c4b5]" : "text-[#6b8577]"}`}
                >
                  {e.when}
                </Text>
                <Text
                  className={`text-2xl font-bold ${e.night ? "text-white" : "text-[#1a3d32]"}`}
                >
                  {e.title}
                </Text>
                <Text
                  className={`text-base ${e.night ? "text-[#d3e6d8]" : "text-[#5b7568]"}`}
                >
                  {e.items}
                </Text>
                {e.warning && (
                  <View className="mt-2 self-start rounded-lg bg-[#f5dfb3] px-3 py-1.5">
                    <Text className="text-base font-bold text-[#8a5a1c]">
                      {e.warning}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          ))}

          <Pressable className="ml-5 items-center rounded-2xl bg-[#e3e8e2] py-5 active:opacity-70">
            <Text className="text-lg text-[#5b7568]">+ Add activity</Text>
          </Pressable>
        </View>

        <Text className="text-base leading-6 text-[#6b8577]">
          Items are matched to activities automatically. Edit the activity only
          when you want to change them.
        </Text>

        <Pressable
          className="items-center rounded-3xl bg-[#1a7259] py-5 active:opacity-80"
          onPress={() => router.navigate("/screens/reachability")}
        >
          <Text className="text-xl font-bold text-white">
            See what&apos;s buried tonight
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
                className={`text-lg ${
                  active
                    ? "font-bold text-[#1a3d32] underline"
                    : "text-[#6b8577]"
                }`}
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
