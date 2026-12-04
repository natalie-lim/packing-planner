// One rehearsal moment (airport security or a moment from the Plan):
// the suitcase with the items you need colored, the problem in one line, one fix.
// (Written with help from Claude, Anthropic.)
import { router, useLocalSearchParams } from "expo-router";
import { Check, TriangleAlert } from "lucide-react-native";
import { useState } from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useTrip } from "@/hooks/use-trip";
import { dayLabel } from "@/lib/dates";
import { describePlacement, fixSpot, itemLabel } from "@/lib/placement";
import { buildMoments } from "@/lib/rehearse";
import { slotLabel } from "@/services/activities";
import { savePlacements } from "@/services/items";
import { Button } from "@/ui/buttons";
import { FlowHeader, Progress } from "@/ui/header";
import { openMoment } from "@/ui/open-moment";
import { ItemChip, Legend, Suitcase, type Mark } from "@/ui/suitcase";
import { T } from "@/ui/text";
import { C } from "@/ui/theme";
import { ScreenStatus } from "../components/screen-status";

const list = (names: string[]) =>
  names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

export default function MomentScreen() {
  const { tripId, key, all } = useLocalSearchParams<{ tripId?: string; key?: string; all?: string }>();
  const { uid, trip, items, activities, loading, error } = useTrip(tripId);
  const [moving, setMoving] = useState(false);
  const [moveError, setMoveError] = useState<string | null>(null);

  if (!trip || !tripId) return <ScreenStatus error={loading ? null : error} />;
  const moments = buildMoments(trip, items, activities);
  const index = moments.findIndex((m) => m.key === key);
  const m = moments[index];
  if (!m) return <ScreenStatus error="This moment no longer exists." />;

  const allMode = all === "1";
  const next = moments[index + 1];
  const done = () => router.navigate({ pathname: "/screens/rehearse", params: { tripId } });
  const goNext = () => (allMode && next ? openMoment(tripId, next, true, true) : done());

  const security = m.kind === "security";
  const spot = fixSpot(trip, security ? "security" : "moment");
  const spotName = describePlacement(spot, trip).toLowerCase();
  const neededIds = new Set(m.needed.map((i) => i.id));
  const buriedIds = new Set(m.buried.map((i) => i.id));
  const marks: Record<string, Mark> = Object.fromEntries(
    items.map((i) => [i.id, (buriedIds.has(i.id) ? "buried" : neededIds.has(i.id) ? "need" : "dim") as Mark]),
  );
  const toFix = [...m.buried, ...m.notPacked];

  const intro = security
    ? `At the security belt you take out ${list(m.needed.map(itemLabel))}.`
    : m.needed.length
      ? `${dayLabel(trip, m.activity!.day)} · ${slotLabel(m.activity!.slot)}. You'll need ${list(m.needed.map(itemLabel))}.`
      : `${dayLabel(trip, m.activity!.day)} · ${slotLabel(m.activity!.slot)}. No items picked yet.`;

  const problem = [
    m.buried.length
      ? `${list(m.buried.map(itemLabel))} ${m.buried.length === 1 ? "is" : "are"} buried.`
      : "",
    m.notPacked.length
      ? `${list(m.notPacked.map(itemLabel))} ${m.notPacked.length === 1 ? "isn't" : "aren't"} packed yet.`
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  const fix = async () => {
    if (!uid || moving) return;
    setMoving(true);
    setMoveError(null);
    try {
      await savePlacements(uid, tripId, toFix.map((i) => ({ id: i.id, placement: spot })));
    } catch (e) {
      console.warn("fix failed", e);
      setMoveError("Couldn't move the items. Please try again.");
    } finally {
      setMoving(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 16, gap: 16 }}>
        <FlowHeader title={m.title} close onBack={done} />
        {allMode && <Progress step={index + 1} total={moments.length} />}
        <T size={15} color={C.label} style={{ lineHeight: 21 }}>{intro}</T>

        <Suitcase trip={trip} items={items} marks={marks} />
        {m.notPacked.length > 0 && (
          <View style={{ gap: 8 }}>
            <T w={600} size={13} color={C.label}>Not packed</T>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {m.notPacked.map((i) => <ItemChip key={i.id} item={i} mark="buried" dashed />)}
            </View>
          </View>
        )}
        {m.needed.length > 0 && <Legend />}

        <View accessibilityLiveRegion="polite" style={{ backgroundColor: C.card, borderRadius: 14, padding: 14, flexDirection: "row", gap: 10, alignItems: "flex-start" }}>
          {m.hasIssue ? (
            <TriangleAlert size={20} color={C.sandBorder} style={{ marginTop: 1 }} />
          ) : (
            <Check size={20} color={C.primary} strokeWidth={2.6} style={{ marginTop: 1 }} />
          )}
          <T size={15} style={{ flex: 1, lineHeight: 21 }}>
            {m.hasIssue
              ? problem
              : m.needed.length
                ? "Everything for this moment is easy to reach."
                : "Pick items for this moment on the Plan tab."}
          </T>
        </View>
        {moveError && <T size={14} color={C.danger}>{moveError}</T>}
      </ScrollView>

      <View style={{ paddingHorizontal: 20, paddingBottom: 8, gap: 2 }}>
        {m.hasIssue ? (
          <>
            <Button label={toFix.length === 1 ? `Move to ${spotName}` : `Move ${toFix.length === 2 ? "both" : "all"} to ${spotName}`} onPress={fix} busy={moving} />
            <Button kind="text" label={allMode && next ? "Skip for now" : "Keep as is"} onPress={goNext} disabled={moving} />
          </>
        ) : (
          <Button label={allMode && next ? "Next" : "Done"} onPress={goNext} />
        )}
      </View>
    </SafeAreaView>
  );
}
