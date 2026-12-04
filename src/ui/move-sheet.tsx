// Tap an item → choose where it goes. Replaces the old Compartments step.
// (Written with help from Claude, Anthropic.)
import { useState } from "react";
import { Pressable, View } from "react-native";

import type { Placement } from "@/lib/autoPack";
import { allSpots, fixSpot, itemLabel, samePlacement } from "@/lib/placement";
import type { PackedItem } from "@/services/items";

import { Button } from "./buttons";
import { ItemIcon } from "./icons";
import { Sheet } from "./sheet";
import { T } from "./text";
import { C } from "./theme";

type TripShape = { compartments: { id: string; label: string; layers?: string[] }[] };

type Props = {
  trip: TripShape;
  item: PackedItem;
  /** e.g. "Needed for Flight, Day 1" */
  neededFor?: string;
  busy?: boolean;
  error?: string | null;
  onMove: (placement: Placement) => void;
  onRemove: () => void;
  onClose: () => void;
};

export function MoveSheet({ trip, item, neededFor, busy, error, onMove, onRemove, onClose }: Props) {
  const spots = allSpots(trip);
  const current = item.placement ?? null;
  const security = !!(item.flags?.laptop || item.flags?.liquid);
  const best = security ? fixSpot(trip, "security") : null;
  const [picked, setPicked] = useState<Placement | null>(current ?? best ?? spots[0]?.placement ?? null);
  const pickedLabel = spots.find((s) => samePlacement(s.placement, picked))?.label ?? "";
  const unchanged = samePlacement(picked, current);
  const weight = item.weightLbsEach * item.quantity;

  return (
    <Sheet
      title={itemLabel(item)}
      onClose={onClose}
      disabled={busy}
      footer={
        <View style={{ gap: 8 }}>
          {error ? <T size={14} color={C.danger} style={{ textAlign: "center" }}>{error}</T> : null}
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Button kind="secondary" danger label="Remove" onPress={onRemove} disabled={busy} style={{ borderColor: C.border, borderWidth: 1 }} />
            <Button
              label={unchanged ? "Done" : current ? `Move to ${pickedLabel.toLowerCase()}` : `Pack in ${pickedLabel.toLowerCase()}`}
              onPress={() => (unchanged || !picked ? onClose() : onMove(picked))}
              busy={busy}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      }
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: C.mintSoft, alignItems: "center", justifyContent: "center" }}>
          <ItemIcon item={item} size={22} />
        </View>
        <T size={13.5} color={C.muted} style={{ flex: 1 }}>
          {weight.toFixed(1)} lb{neededFor ? ` · ${neededFor}` : ""}
        </T>
      </View>
      <View accessibilityRole="radiogroup" style={{ gap: 6 }}>
        <T w={600} size={13} color={C.label}>Where it goes</T>
        {spots.map((s) => {
          const on = samePlacement(s.placement, picked);
          const isBest = samePlacement(s.placement, best);
          const isNow = samePlacement(s.placement, current);
          return (
            <Pressable
              key={s.key}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => setPicked(s.placement)}
              style={{ flexDirection: "row", alignItems: "center", gap: 12, height: 48, paddingHorizontal: 12, borderRadius: 12, borderWidth: on ? 1.5 : 1, borderColor: on ? C.primary : C.line, backgroundColor: on ? "#F4F8F5" : C.card }}
            >
              <View style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: on ? C.primary : C.dashed, alignItems: "center", justifyContent: "center" }}>
                {on && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.primary }} />}
              </View>
              <T w={500} size={15} style={{ flex: 1 }}>{s.label}</T>
              {isBest && (
                <View style={{ backgroundColor: C.mint, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 }}>
                  <T w={600} size={11.5} color={C.primaryText}>Best for security</T>
                </View>
              )}
              {isNow && <T size={12} color={C.muted}>Now</T>}
            </Pressable>
          );
        })}
      </View>
    </Sheet>
  );
}
