// Month calendar for picking a trip's leave and return dates (no extra packages).
// (Written with help from Claude, Anthropic.)
import { ChevronLeft, ChevronRight } from "lucide-react-native";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { daysBetween, monthName, today } from "@/lib/dates";

import { T } from "./text";
import { C } from "./theme";

type Props = {
  start: Date | null;
  end: Date | null;
  /** Called with the new range; end is null while only the leave date is picked. */
  onChange: (start: Date | null, end: Date | null) => void;
};

const WEEK = ["S", "M", "T", "W", "T", "F", "S"];
const same = (a: Date | null, b: Date) => !!a && daysBetween(a, b) === 0;

export function RangeCalendar({ start, end, onChange }: Props) {
  const first = start ?? today();
  const [month, setMonth] = useState(new Date(first.getFullYear(), first.getMonth(), 1));
  const lead = month.getDay();
  const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: count }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)),
  ];
  while (cells.length % 7) cells.push(null);
  const now = today();

  const pick = (d: Date) => {
    if (!start || end || daysBetween(start, d) < 0) onChange(d, null);
    else onChange(start, d);
  };

  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} style={{ width: 40, height: 40, alignItems: "center", justifyContent: "center" }}>
          <ChevronLeft size={20} color={C.ink} />
        </Pressable>
        <T w={600} size={15} style={{ flex: 1, textAlign: "center" }}>{monthName(month)}</T>
        <Pressable accessibilityRole="button" accessibilityLabel="Next month" onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} style={{ width: 40, height: 40, alignItems: "center", justifyContent: "center" }}>
          <ChevronRight size={20} color={C.ink} />
        </Pressable>
      </View>
      <View style={{ flexDirection: "row" }}>
        {WEEK.map((w, i) => (
          <T key={i} w={600} size={12} color={C.muted} style={{ flex: 1, textAlign: "center" }}>{w}</T>
        ))}
      </View>
      {Array.from({ length: cells.length / 7 }, (_, r) => (
        <View key={r} style={{ flexDirection: "row" }}>
          {cells.slice(r * 7, r * 7 + 7).map((d, i) => {
            if (!d) return <View key={i} style={{ flex: 1, height: 40 }} />;
            const isEdge = same(start, d) || same(end, d);
            const inside = !!start && !!end && daysBetween(start, d) > 0 && daysBetween(d, end) > 0;
            const past = daysBetween(now, d) < 0;
            return (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityState={{ selected: isEdge, disabled: past }}
                accessibilityLabel={d.toDateString()}
                disabled={past}
                onPress={() => pick(d)}
                style={{ flex: 1, height: 40, alignItems: "center", justifyContent: "center", backgroundColor: inside ? C.mint : "transparent" }}
              >
                <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: isEdge ? C.primary : "transparent" }}>
                  <T w={isEdge ? 700 : 500} size={14} color={isEdge ? "#FFFFFF" : past ? "#B4BEB8" : C.ink}>{d.getDate()}</T>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
