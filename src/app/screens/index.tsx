import { router } from "expo-router";
import { Platform, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { WebBadge } from "@/components/web-badge";

export default function HomeScreen() {
  return (
    <View className="flex-1 flex-row justify-center bg-[#23423a]">
      <SafeAreaView className="flex-1 max-w-[800px] items-center gap-4 px-6 pb-[74px]">
        <View className="flex-1 items-center justify-center gap-4 px-6">
          <Text className="text-center text-[#d3e6d8] text-5xl leading-[52px]" style={{ fontFamily: "IBMPlexSans_600SemiBold" }}>
            packing planner
          </Text>
          <Text className="text-center text-[#d3e6d8] text-xl" style={{ fontFamily: "IBMPlexSans_400Regular" }}>
            get packed with ease
          </Text>

          <View className="w-80 pt-24">
            <View className="mt-4 w-full max-w-[320px] gap-3">
              <Pressable
                className="rounded-lg border border-[#b9d6c3] bg-[#b9d6c3] px-6 py-3 active:opacity-80 w-full"
                onPress={() => router.navigate("/screens/login")}
              >
                <Text className="text-center text-lg text-[#23423a]" style={{ fontFamily: "IBMPlexSans_600SemiBold" }}>
                  Log in
                </Text>
              </Pressable>
              <Pressable
                className="rounded-lg border border-[#3b6f58] bg-[#2f5646] px-6 py-3 active:opacity-80 w-full"
                onPress={() => router.navigate("/screens/signup")}
              >
                <Text className="text-center text-lg text-[#d3e6d8]" style={{ fontFamily: "IBMPlexSans_600SemiBold" }}>
                  Sign up
                </Text>
              </Pressable>
            </View>
          </View>
        </View>

        {Platform.OS === "web" && <WebBadge />}
      </SafeAreaView>
    </View>
  );
}
