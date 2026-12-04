import { router } from "expo-router";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

/** Full-screen loading / error state for screens that wait on trip data. */
export function ScreenStatus({ error }: { error: string | null }) {
  return (
    <SafeAreaView className="flex-1 bg-[#f4f6f3]">
      <View className="flex-1 items-center justify-center gap-4 px-6">
        {error ? (
          <>
            <Text className="text-center text-lg text-[#8a5a1c]" style={{ fontFamily: "IBMPlexSans_400Regular" }}>{error}</Text>
            <Pressable onPress={() => router.back()} className="active:opacity-70">
              <Text className="text-lg text-[#1a7259] underline" style={{ fontFamily: "IBMPlexSans_400Regular" }}>Go back</Text>
            </Pressable>
          </>
        ) : (
          <ActivityIndicator color="#1a7259" />
        )}
      </View>
    </SafeAreaView>
  );
}
