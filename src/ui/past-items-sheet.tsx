// Sheet for adding items you've brought on other trips. Check what you need, add them all at once.
// (Written with help from Claude, Anthropic.)
import { Check, Search } from "lucide-react-native";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, View } from "react-native";

import { alreadyInTrip, loadPastItems, type PastItem } from "@/services/library";
import type { PackedItem } from "@/services/items";
import { Button } from "./buttons";
import { ItemIcon } from "./icons";
import { Press } from "./press";
import { Sheet } from "./sheet";
import { Input, T } from "./text";
import { C } from "./theme";

type Props = {
  uid: string;
  tripId: string;
  tripItems: PackedItem[];
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onAdd: (picks: PastItem[]) => void;
};

const weightText = (lb: number) => (lb > 0 ? `${Math.round(lb * 10) / 10} lb` : null);

export function PastItemsSheet({ uid, tripId, tripItems, busy, error, onClose, onAdd }: Props) {
  const [all, setAll] = useState<PastItem[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    loadPastItems(uid, tripId)
      .then((list) => !cancelled && setAll(list))
      .catch((e) => {
        console.warn("load past items failed", e);
        if (!cancelled) setLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [uid, tripId]);

  // Hide things already on this trip (checked against the list when the sheet opened).
  const available = useMemo(
    () => (all ?? []).filter((p) => !alreadyInTrip(tripItems, p.key)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [all],
  );
  const shown = available.filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()));
  const toggle = (key: string) =>
    setPicked((cur) => (cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key]));
  const picks = available.filter((p) => picked.includes(p.key));

  return (
    <Sheet
      title="Add past items"
      onClose={onClose}
      disabled={busy}
      footer={
        <View style={{ gap: 8 }}>
          {error && <T size={14} color={C.danger}>{error}</T>}
          <Button
            label={picks.length === 0 ? "Add items" : `Add ${picks.length} ${picks.length === 1 ? "item" : "items"}`}
            disabled={picks.length === 0}
            busy={busy}
            onPress={() => onAdd(picks)}
          />
        </View>
      }
    >
      {all === null && !loadError ? (
        <View style={{ paddingVertical: 32, alignItems: "center" }}>
          <ActivityIndicator color={C.primary} />
        </View>
      ) : loadError ? (
        <T size={14} color={C.danger}>Couldn’t load your past items. Please try again.</T>
      ) : available.length === 0 ? (
        <View style={{ gap: 4, paddingVertical: 8 }}>
          <T w={600} size={15}>{all!.length === 0 ? "No past items yet" : "Everything's already on this trip"}</T>
          <T size={14} color={C.muted}>
            {all!.length === 0 ? "Items you add to a trip will show up here for your next one." : "All your past items are already added."}
          </T>
        </View>
      ) : (
        <>
          {available.length > 6 && (
            <View style={{ justifyContent: "center" }}>
              <Input
                value={query}
                onChangeText={setQuery}
                placeholder="Search your items"
                accessibilityLabel="Search your past items"
                style={{ paddingLeft: 40 }}
              />
              <View pointerEvents="none" style={{ position: "absolute", left: 13 }}>
                <Search size={18} color={C.muted} />
              </View>
            </View>
          )}
          <View style={{ borderRadius: 14, borderWidth: 1, borderColor: C.line, overflow: "hidden" }}>
            {shown.length === 0 ? (
              <T size={14} color={C.muted} style={{ padding: 14 }}>No items match “{query.trim()}”</T>
            ) : (
              shown.map((p, idx) => {
                const on = picked.includes(p.key);
                const details = [
                  p.quantity > 1 ? `×${p.quantity}` : null,
                  weightText(p.weightLbsEach),
                  p.tripCount > 1 ? `${p.tripCount} trips` : null,
                ].filter(Boolean).join(" · ");
                return (
                  <Press
                    key={p.key}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={`${p.name}${details ? `, ${details}` : ""}`}
                    onPress={() => toggle(p.key)}
                    style={{
                      minHeight: 56,
                      paddingHorizontal: 14,
                      paddingVertical: 10,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 12,
                      backgroundColor: on ? C.mintSoft : C.card,
                      borderTopWidth: idx === 0 ? 0 : 1,
                      borderColor: C.lineSoft,
                    }}
                  >
                    <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: C.mintSoft, alignItems: "center", justifyContent: "center" }}>
                      <ItemIcon item={p} size={17} color={C.primaryText} />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <T w={600} size={15} numberOfLines={1}>{p.name}</T>
                      {details ? <T size={13} color={C.muted}>{details}</T> : null}
                    </View>
                    <View
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 7,
                        borderWidth: 1.5,
                        borderColor: on ? C.primary : C.border,
                        backgroundColor: on ? C.primary : C.card,
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {on && <Check size={16} color="#FFFFFF" strokeWidth={3} />}
                    </View>
                  </Press>
                );
              })
            )}
          </View>
        </>
      )}
    </Sheet>
  );
}
