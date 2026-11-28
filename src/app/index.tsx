import * as Device from "expo-device";
import { router } from "expo-router";
import { Platform, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ThemedText } from "@/components/themed-text";
import { WebBadge } from "@/components/web-badge";

function getDevMenuHint() {
  if (Platform.OS === "web") {
    return <ThemedText type="small">use browser devtools</ThemedText>;
  }
  if (Device.isDevice) {
    return (
      <ThemedText type="small">
        shake device or press <ThemedText type="code">m</ThemedText> in terminal
      </ThemedText>
    );
  }
  const shortcut = Platform.OS === "android" ? "cmd+m (or ctrl+m)" : "cmd+d";
  return (
    <ThemedText type="small">
      press <ThemedText type="code">{shortcut}</ThemedText>
    </ThemedText>
  );
}

export default function HomeScreen() {
  return (
    <View className="flex-1 flex-row justify-center bg-[#23423a]">
      <SafeAreaView className="flex-1 max-w-[800px] items-center gap-4 px-6 pb-[74px]">
        <View className="flex-1 items-center justify-center gap-4 px-6">
          <Text className="text-center text-[#d3e6d8] text-5xl font-semibold leading-[52px]">
            packing planner
          </Text>
          <Text className="text-center text-[#d3e6d8] text-xl">
            get packed with ease
          </Text>
        </View>

        <Pressable
          className="rounded-lg bg-[#3b6f58] px-6 py-3 active:opacity-80"
          onPress={() => router.navigate("/screens/pack")}
        >
          <Text className="text-center text-xl font-semibold text-[#d3e6d8]">
            Get started
          </Text>
        </Pressable>

        {Platform.OS === "web" && <WebBadge />}
      </SafeAreaView>
    </View>
  );
}
