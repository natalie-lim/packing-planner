// "Move <item> to…" picker shared by Pack and Compartments.
// (Written with help from Claude, Anthropic.)
import { Pressable, Text, View } from "react-native";

import type { Placement } from "@/lib/autoPack";
import { allSpots } from "@/lib/placement";

type Props = {
  itemName: string;
  current: Placement | null | undefined;
  trip: { compartments: { id: string; label: string; layers?: string[] }[] };
  onPick: (placement: Placement) => void;
  onCancel: () => void;
  error?: string | null;
};

export function MovePicker({ itemName, current, trip, onPick, onCancel, error }: Props) {
  return (
    <View className="gap-3 rounded-3xl border border-[#b9d6c3] bg-white p-4">
      <Text className="text-lg font-bold text-[#1a3d32]">
        {current ? "Move" : "Put"} {itemName} in…
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {allSpots(trip).map((spot) => {
          const here =
            current?.compartmentId === spot.placement.compartmentId &&
            current?.layer === spot.placement.layer;
          return (
            <Pressable
              key={spot.key}
              disabled={here}
              onPress={() => onPick(spot.placement)}
              className={`rounded-full px-4 py-3 active:opacity-70 ${here ? "bg-[#dde3dd]" : "bg-[#dfece3]"}`}
            >
              <Text className="text-base text-[#1a3d32]">
                {spot.label}
                {here ? " (here)" : ""}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {error && <Text className="text-base text-[#8a5a1c]">{error}</Text>}
      <Pressable onPress={onCancel} className="active:opacity-70">
        <Text className="text-base text-[#1a7259] underline">Cancel</Text>
      </Pressable>
    </View>
  );
}
