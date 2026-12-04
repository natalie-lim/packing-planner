import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

type Props = {
  days: number[];
  /** Tab text for day n, e.g. "Fri 12". Defaults to "Day n". */
  label?: (day: number) => string;
  day: number;
  onSelect: (day: number) => void;
};

/** Day tabs: up to 5 share the width; more scroll sideways with a subtle scroll bar. */
export function DayTabs({ days, day, onSelect, label = (d) => `Day ${d}` }: Props) {
  const scrolls = days.length > 5;
  const [viewWidth, setViewWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const [scrollX, setScrollX] = useState(0);

  const tabs = days.map((d) => (
    <Pressable
      key={d}
      onPress={() => onSelect(d)}
      accessibilityRole="tab"
      accessibilityState={{ selected: d === day }}
      className={`h-10 items-center justify-center rounded-[9px] ${scrolls ? "px-5" : "flex-1"} ${
        d === day ? "bg-white" : ""
      }`}
    >
      <Text
        style={{ fontFamily: d === day ? "IBMPlexSans_700Bold" : "IBMPlexSans_500Medium" }}
        className={`text-[14px] ${d === day ? "text-[#23423A]" : "text-[#4A6158]"}`}
      >
        {label(d)}
      </Text>
    </Pressable>
  ));

  if (!scrolls) {
    return (
      <View accessibilityRole="tablist" className="flex-row gap-1 rounded-xl bg-[#E6EAE6] p-1">{tabs}</View>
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
        className="grow-0 rounded-xl bg-[#E6EAE6]"
        contentContainerClassName="gap-1 p-1"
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
