// Pack: the suitcase, what isn't packed yet, and two separate actions:
// Add items (camera) and Auto-pack (rearranges in place, with Undo).
// Rehearsing lives in its own tab. (Redesigned with help from Claude, Anthropic.)
import { router, useLocalSearchParams } from "expo-router";
import { ArrowDownToLine, Camera, Check, History, Info, PackageOpen, PenLine } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useTrip } from "@/hooks/use-trip";
import { dayLabel, tripRange } from "@/lib/dates";
import { autoPack, type Placement } from "@/lib/autoPack";
import { ensureUser } from "@/lib/firebase";
import { samePlacement } from "@/lib/placement";
import { buildMoments, issueCount, totalWeight } from "@/lib/rehearse";
import { getOrCreateCurrentTripId, setFrontPocket } from "@/services/addtrips";
import { removeItems, savePlacements, type PackedItem } from "@/services/items";
import { addPastItems } from "@/services/library";
import { BagGuide } from "@/ui/bag-guide";
import { DragArea, Draggable, useDropZone } from "@/ui/drag";
import { Button } from "@/ui/buttons";
import { TabHeader } from "@/ui/header";
import { MoveSheet } from "@/ui/move-sheet";
import { PastItemsSheet } from "@/ui/past-items-sheet";
import { Press } from "@/ui/press";
import { ItemChip, Suitcase, type Mark } from "@/ui/suitcase";
import { TabBar } from "@/ui/tabbar";
import { T } from "@/ui/text";
import { C } from "@/ui/theme";
import { WeightCard } from "@/ui/weight-card";
import { ScreenStatus } from "../components/screen-status";

type Undo = { message: string; previous: { id: string; placement: Placement | null }[] };

export default function PackScreen() {
  const { tripId } = useLocalSearchParams<{ tripId?: string }>();
  const { uid, trip, items, activities, loading, error } = useTrip(tripId);
  const [selected, setSelected] = useState<PackedItem | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [pastOpen, setPastOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [undo, setUndo] = useState<Undo | null>(null);
  const [newIds, setNewIds] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // No tripId in the URL (e.g. right after login): open the latest trip.
  useEffect(() => {
    if (tripId) return;
    let cancelled = false;
    ensureUser()
      .then((id) => getOrCreateCurrentTripId(id))
      .then((id) => !cancelled && router.setParams({ tripId: id }))
      .catch((e) => console.warn("open trip failed", e));
    return () => {
      cancelled = true;
    };
  }, [tripId]);

  useEffect(() => () => {
    if (undoTimer.current) clearTimeout(undoTimer.current);
  }, []);

  if (!trip) return <ScreenStatus error={!tripId || loading ? null : error} />;

  const unpacked = items.filter((i) => !i.placement);
  const total = totalWeight(items);
  const badge = issueCount(buildMoments(trip, items, activities));
  const marks: Record<string, Mark> = Object.fromEntries(newIds.map((id) => [id, "new" as Mark]));

  const showUndo = (next: Undo, changedIds: string[]) => {
    setUndo(next);
    setNewIds(changedIds);
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => {
      setUndo(null);
      setNewIds([]);
    }, 8000);
  };

  const run = async (action: () => Promise<void>, failMessage: string) => {
    if (!uid || !tripId || busy) return;
    setBusy(true);
    setActionError(null);
    try {
      await action();
    } catch (e) {
      console.warn(failMessage, e);
      setActionError(failMessage);
    } finally {
      setBusy(false);
    }
  };

  const doAutoPack = () =>
    run(async () => {
      const plan = autoPack(items, activities, {
        repackAll: true,
        compartmentIds: trip.compartments.map((c) => c.id),
      });
      const changed = plan.filter((p) => {
        const item = items.find((i) => i.id === p.id);
        return !samePlacement(item?.placement, p.placement);
      });
      if (changed.length === 0) {
        showUndo({ message: "Already packed the best way", previous: [] }, []);
        return;
      }
      const previous = changed.map((p) => ({
        id: p.id,
        placement: items.find((i) => i.id === p.id)?.placement ?? null,
      }));
      await savePlacements(uid!, tripId!, changed);
      const packedNew = previous.filter((p) => !p.placement).length;
      const moved = changed.length - packedNew;
      const parts = [
        packedNew ? `Packed ${packedNew} ${packedNew === 1 ? "item" : "items"}` : "",
        moved ? `${packedNew ? "moved" : "Moved"} ${moved}` : "",
      ].filter(Boolean);
      showUndo({ message: parts.join(" and "), previous }, changed.map((c) => c.id));
    }, "Couldn't auto-pack. Please try again.");

  const doUndo = () =>
    run(async () => {
      if (undo?.previous.length) await savePlacements(uid!, tripId!, undo.previous);
      setUndo(null);
      setNewIds([]);
    }, "Couldn't undo. Please try again.");

  const neededFor = (item: PackedItem) => {
    const names = activities.filter((a) => a.itemIds.includes(item.id)).map((a) => `${a.title}, ${dayLabel(trip, a.day)}`);
    return names.length ? `Needed for ${names.join("; ")}` : undefined;
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={["top"]}>
      <DragArea
        style={{ flex: 1 }}
        onDraggingChange={setDragging}
        renderGhost={(item) => <ItemChip item={item} mark="new" />}
        onDrop={(item, placement) => {
          if (!placement ? !item.placement : samePlacement(item.placement, placement)) return;
          run(() => savePlacements(uid!, tripId!, [{ id: item.id, placement }]), "Couldn't move that item. Please try again.");
        }}
      >
      <ScrollView scrollEnabled={!dragging} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 20, gap: 16 }}>
        <TabHeader title={trip.name} subtitle={`${tripRange(trip) ? `${tripRange(trip)} · ` : ""}${trip.numDays} ${trip.numDays === 1 ? "day" : "days"}`} />
        <WeightCard total={total} limit={trip.weightLimitLbs} />

        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <View style={{ flex: 1 }}>
              <T w={700} size={16} accessibilityRole="header">In your suitcase</T>
              {items.length > 0 && <T size={12} color={C.muted}>Tap to move, or hold and drag</T>}
            </View>
            <Pressable accessibilityRole="button" onPress={() => setGuideOpen(true)} hitSlop={6} style={{ flexDirection: "row", alignItems: "center", gap: 5, minHeight: 32 }}>
              <Info size={16} color={C.primaryText} />
              <T w={600} size={13.5} color={C.primaryText}>See carry-on diagram</T>
            </Pressable>
          </View>
          <Suitcase trip={trip} items={items} marks={marks} onItemPress={setSelected} draggable />
        </View>

        {items.length === 0 ? (
          <View style={{ backgroundColor: C.card, borderRadius: 14, padding: 16, gap: 4 }}>
            <T w={600} size={15}>Nothing here yet</T>
            <T size={14} color={C.muted}>Take a photo of each thing you’re bringing, or type it in.</T>
          </View>
        ) : unpacked.length > 0 ? (
          <NotPackedZone>
            <T w={700} size={16} accessibilityRole="header">
              Not packed <T w={500} size={16} color={C.muted}>· {unpacked.length}</T>
            </T>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
              {unpacked.map((i) => (
                <Draggable key={i.id} item={i}>
                  <ItemChip item={i} dashed onPress={() => setSelected(i)} />
                </Draggable>
              ))}
            </View>
          </NotPackedZone>
        ) : (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Check size={18} color={C.primaryText} strokeWidth={2.4} />
            <T w={600} size={14} color={C.primaryText}>Everything is packed</T>
          </View>
        )}
        {actionError && <T size={14} color={C.danger}>{actionError}</T>}
      </ScrollView>

      {undo && (
        <View accessibilityLiveRegion="polite" style={{ marginHorizontal: 20, marginBottom: 10, backgroundColor: C.ink, borderRadius: 14, paddingLeft: 16, paddingRight: 6, paddingVertical: 8, flexDirection: "row", alignItems: "center", gap: 10 }}>
          <T size={14} color="#FFFFFF" style={{ flex: 1, lineHeight: 19 }}>{undo.message}</T>
          {undo.previous.length > 0 && (
            <Pressable accessibilityRole="button" onPress={doUndo} style={{ height: 40, paddingHorizontal: 12, justifyContent: "center" }}>
              <T w={700} size={14} color={C.mint}>Undo</T>
            </Pressable>
          )}
        </View>
      )}

      <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12, gap: 8, borderTopWidth: 1, borderColor: C.line, backgroundColor: C.bg }}>
        {dragging ? (
          <UnpackTarget />
        ) : (
        <>
        <T w={600} size={13} color={C.label} accessibilityRole="header">Add an item</T>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <AddTile
            label="Take photo"
            a11yLabel="Add an item: take a photo"
            icon={<Camera size={20} color={C.primaryText} />}
            onPress={() => router.navigate({ pathname: "/screens/takephoto", params: { tripId } })}
          />
          <AddTile
            label="Type it in"
            a11yLabel="Add an item: type it in"
            icon={<PenLine size={20} color={C.primaryText} />}
            onPress={() => router.navigate({ pathname: "/screens/confirmitem", params: { tripId } })}
          />
          <AddTile
            label="Past items"
            a11yLabel="Add items from your past trips"
            icon={<History size={20} color={C.primaryText} />}
            onPress={() => {
              setActionError(null);
              setPastOpen(true);
            }}
          />
        </View>
        <Button
          label="Auto-pack"
          icon={<ArrowDownToLine size={18} color="#FFFFFF" />}
          onPress={doAutoPack}
          busy={busy && !selected}
          disabled={items.length === 0}
        />
        </>
        )}
      </View>
      </DragArea>
      <TabBar active="pack" tripId={tripId} badge={badge} />

      {selected && (
        <MoveSheet
          trip={trip}
          item={items.find((i) => i.id === selected.id) ?? selected}
          neededFor={neededFor(selected)}
          busy={busy}
          error={actionError}
          onClose={() => {
            setSelected(null);
            setActionError(null);
          }}
          onMove={(placement) =>
            run(async () => {
              await savePlacements(uid!, tripId!, [{ id: selected.id, placement }]);
              setSelected(null);
            }, "Couldn't move that item. Please try again.")
          }
          onRemove={() =>
            run(async () => {
              await removeItems(uid!, tripId!, [selected], activities);
              setSelected(null);
            }, "Couldn't remove that item. Please try again.")
          }
        />
      )}
      {pastOpen && uid && tripId && (
        <PastItemsSheet
          uid={uid}
          tripId={tripId}
          tripItems={items}
          busy={busy}
          error={actionError}
          onClose={() => {
            setPastOpen(false);
            setActionError(null);
          }}
          onAdd={(picks) =>
            run(async () => {
              await addPastItems(uid, tripId, picks);
              setPastOpen(false);
              showUndo({ message: `Added ${picks.length} ${picks.length === 1 ? "item" : "items"} to Not packed`, previous: [] }, []);
            }, "Couldn't add those items. Please try again.")
          }
        />
      )}
      {guideOpen && (
        <BagGuide
          hasFront={trip.compartments.some((c) => c.id === "front")}
          busy={busy}
          onClose={() => setGuideOpen(false)}
          onToggleFront={(on) =>
            run(
              () =>
                setFrontPocket(
                  uid!,
                  trip,
                  on,
                  items.filter((i) => i.placement?.compartmentId === "front").map((i) => i.id),
                ),
              "Couldn't update your bag. Please try again.",
            )
          }
        />
      )}
    </SafeAreaView>
  );
}

/** "Not packed" list doubles as a drop zone: drop an item here to take it out of the bag. */
function NotPackedZone({ children }: { children: React.ReactNode }) {
  const { ref, active } = useDropZone("unpacked-list", null);
  return (
    <View ref={ref} collapsable={false} style={{ gap: 8, borderRadius: 12, padding: active ? 8 : 0, margin: active ? -8 : 0, backgroundColor: active ? C.mint : "transparent" }}>
      {children}
    </View>
  );
}

/** Shown in place of the Add/Auto-pack buttons while dragging, so "unpack" is always reachable. */
function UnpackTarget() {
  const { ref, active } = useDropZone("unpacked-bar", null);
  return (
    <View
      ref={ref}
      collapsable={false}
      style={{ height: 164, borderRadius: 14, borderWidth: 2, borderStyle: "dashed", borderColor: active ? C.primary : C.dashed, backgroundColor: active ? C.mint : C.card, alignItems: "center", justifyContent: "center", gap: 6 }}
    >
      <PackageOpen size={24} color={C.primaryText} />
      <T w={700} size={15} color={C.primaryText}>Drop here to unpack</T>
      <T size={13} color={C.muted}>It goes back to “Not packed”</T>
    </View>
  );
}

/** One of the three "Add an item" choices: icon above a short label so all three fit on a phone. */
function AddTile({ label, a11yLabel, icon, onPress }: { label: string; a11yLabel: string; icon: React.ReactNode; onPress: () => void }) {
  return (
    <Press
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      onPress={onPress}
      style={{ flex: 1, height: 64, borderRadius: 14, borderWidth: 1.5, borderColor: C.primary, backgroundColor: C.card, alignItems: "center", justifyContent: "center", gap: 4 }}
    >
      {icon}
      <T w={600} size={13.5} color={C.primaryText}>{label}</T>
    </Press>
  );
}
