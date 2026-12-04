// Weight check: total vs carry-on limit, one leave-at-home suggestion at a time,
// heaviest items. (Redesigned with help from Claude, Anthropic.)
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useTrip } from "@/hooks/use-trip";
import { deadline } from "@/lib/autoPack";
import { itemLabel } from "@/lib/placement";
import { buildMoments, totalWeight } from "@/lib/rehearse";
import { removeItems } from "@/services/items";
import { Button } from "@/ui/buttons";
import { FlowHeader, Progress } from "@/ui/header";
import { ItemIcon } from "@/ui/icons";
import { T } from "@/ui/text";
import { C } from "@/ui/theme";
import { WeightBar } from "@/ui/weight-card";
import { ScreenStatus } from "../components/screen-status";

const lb = (n: number) => `${n.toFixed(1)} lb`;

export default function WeightScreen() {
  const { tripId, all } = useLocalSearchParams<{ tripId?: string; all?: string }>();
  const { uid, trip, items, activities, loading, error } = useTrip(tripId);
  const [kept, setKept] = useState<string[]>([]);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  if (!trip || !tripId) return <ScreenStatus error={loading ? null : error} />;

  const totalOf = (i: (typeof items)[number]) => i.weightLbsEach * i.quantity;
  const total = totalWeight(items);
  const limit = trip.weightLimitLbs;
  const over = total - limit;
  const moments = buildMoments(trip, items, activities);
  const allMode = all === "1";

  // Heaviest item no moment uses (and not a security item), that the user hasn't chosen to keep.
  const suggestion =
    over > 0.05
      ? [...items]
          .filter((i) => deadline(i, activities) === 99 && !kept.includes(i.id))
          .sort((a, b) => totalOf(b) - totalOf(a))[0]
      : undefined;
  const heaviest = [...items].sort((a, b) => totalOf(b) - totalOf(a)).slice(0, 4);
  const finish = () => router.navigate({ pathname: "/screens/rehearse", params: { tripId } });

  const leave = async () => {
    if (!uid || !suggestion || removing) return;
    setRemoving(true);
    setRemoveError(null);
    try {
      await removeItems(uid, tripId, [suggestion], activities);
    } catch (e) {
      console.warn("removeItems failed", e);
      setRemoveError("Couldn't remove that item. Please try again.");
    } finally {
      setRemoving(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 16, gap: 16 }}>
        <FlowHeader title="Weight" close onBack={finish} />
        {allMode && <Progress step={moments.length} total={moments.length} />}

        <View accessibilityLabel={`${lb(total)} of ${limit} pound carry-on limit`} style={{ backgroundColor: C.card, borderRadius: 16, padding: 18, gap: 12 }}>
          <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
            <T w={700} size={40} style={{ letterSpacing: -1 }}>{lb(total)}</T>
            <T size={14} color={C.muted}>of {limit} lb carry-on limit</T>
          </View>
          <WeightBar total={total} limit={limit} height={10} />
          <T w={600} size={14} color={over > 0.05 ? C.warnText : C.primaryText}>
            {over > 0.05 ? `${lb(over)} over` : `${lb(Math.max(0, -over))} to spare`}
          </T>
        </View>

        {suggestion && (
          <View style={{ backgroundColor: C.card, borderWidth: 1.5, borderColor: C.sandBar, borderRadius: 16, padding: 16, gap: 12 }}>
            <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
              <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: "#F7EBCD", alignItems: "center", justifyContent: "center" }}>
                <ItemIcon item={suggestion} size={20} />
              </View>
              <View style={{ flex: 1, gap: 3 }}>
                <T w={700} size={16}>Leave {itemLabel(suggestion)} at home?</T>
                <T size={13} color={C.muted}>No moment in your plan uses it · −{lb(totalOf(suggestion))}</T>
              </View>
            </View>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <Button label="Leave at home" onPress={leave} busy={removing} style={{ flex: 1, height: 46 }} />
              <Button kind="secondary" label="Keep" onPress={() => setKept((k) => [...k, suggestion.id])} disabled={removing} style={{ flex: 1, height: 46, borderColor: C.border, borderWidth: 1 }} />
            </View>
            {removeError && <T size={14} color={C.danger}>{removeError}</T>}
          </View>
        )}

        {heaviest.length > 0 && (
          <View style={{ gap: 8 }}>
            <T w={600} size={14} color={C.label}>Heaviest</T>
            <View style={{ backgroundColor: C.card, borderRadius: 14, paddingHorizontal: 14 }}>
              {heaviest.map((h, idx) => (
                <View key={h.id} style={{ flexDirection: "row", paddingVertical: 11, borderTopWidth: idx ? 1 : 0, borderColor: C.lineSoft, gap: 8 }}>
                  <T size={14} numberOfLines={1} style={{ flex: 1 }}>{itemLabel(h)}</T>
                  <T w={600} size={14}>{lb(totalOf(h))}</T>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
      <View style={{ paddingHorizontal: 20, paddingBottom: 8 }}>
        <Button kind={suggestion ? "secondary" : "primary"} label={allMode ? "Finish rehearsal" : "Done"} onPress={finish} />
      </View>
    </SafeAreaView>
  );
}
