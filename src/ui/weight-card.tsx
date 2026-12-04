// Weight vs carry-on limit. (Written with help from Claude, Anthropic.)
import { View } from "react-native";

import { T } from "./text";
import { C } from "./theme";

export function WeightBar({ total, limit, height = 8 }: { total: number; limit: number; height?: number }) {
  const over = total > limit && limit > 0;
  const within = over ? (limit / total) * 100 : limit > 0 ? Math.min(100, (total / limit) * 100) : 0;
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: C.track, flexDirection: "row", overflow: "hidden" }}>
      <View style={{ width: `${within}%`, backgroundColor: C.primary }} />
      {over && <View style={{ flex: 1, backgroundColor: C.sandBar }} />}
    </View>
  );
}

export function WeightCard({ total, limit }: { total: number; limit: number }) {
  const over = total - limit;
  return (
    <View accessibilityLabel={`Weight ${total.toFixed(1)} of ${limit} pounds`} style={{ backgroundColor: C.card, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, gap: 8 }}>
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 6 }}>
        <T w={700} size={18}>{total.toFixed(1)} lb</T>
        <T size={13} color={C.muted} style={{ flex: 1 }}>of {limit} lb</T>
        {over > 0.05 && (
          <View style={{ backgroundColor: C.sand, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 }}>
            <T w={600} size={12} color={C.sandText}>{over.toFixed(1)} lb over</T>
          </View>
        )}
      </View>
      <WeightBar total={total} limit={limit} />
    </View>
  );
}
