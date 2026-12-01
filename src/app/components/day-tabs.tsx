import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

type Props = {
  days: number[];
  day: number;
  onSelect: (day: number) => void;
};

/** Day tabs: up to 5 share the width; more scroll sideways with a subtle scroll bar. */
export function DayTabs({ days, day, onSelect }: Props) {
  const scrolls = days.length > 5;
  const [viewWidth, setViewWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const [scrollX, setScrollX] = useState(0);

  const tabs = days.map((d) => (
    <Pressable
      key={d}
      onPress={() => onSelect(d)}
      className={`items-center rounded-2xl py-3 ${scrolls ? "px-6" : "flex-1"} ${
        d === day ? "bg-[#1a7259]" : ""
      }`}
    >
      <Text
        className={`text-lg ${
          d === day ? "font-bold text-white" : "text-[#6b8577]"
        }`}
      >
        Day {d}
      </Text>
    </Pressable>
  ));

  if (!scrolls) {
    return (
      <View className="flex-row rounded-3xl bg-[#e3e8e2] p-1.5">{tabs}</View>
    );
  }

  // Thumb size and position mirror how much is visible and where we are.
  const overflow = contentWidth - viewWidth;
  const showBar = viewWidth > 0 && overflow > 1;
  const thumbWidth = showBar ? (viewWidth / contentWidth) * viewWidth : 0;
  const thumbLeft = showBar
    ? Math.min(Math.max(scrollX / overflow, 0), 1) * (viewWidth - thumbWidth)
    : 0;

  return (
    <View className="gap-1.5">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onLayout={(e) => setViewWidth(e.nativeEvent.layout.width)}
        onContentSizeChange={(w) => setContentWidth(w)}
        onScroll={(e) => setScrollX(e.nativeEvent.contentOffset.x)}
        className="grow-0 rounded-3xl bg-[#e3e8e2]"
        contentContainerClassName="gap-1 p-1.5"
      >
        {tabs}
      </ScrollView>
      {showBar && (
        <View className="h-1 overflow-hidden rounded-full bg-[#e3e8e2]">
          <View
            className="h-1 rounded-full bg-[#a9bfb1]"
            style={{ width: thumbWidth, marginLeft: thumbLeft }}
          />
        </View>
      )}
    </View>
  );
}
