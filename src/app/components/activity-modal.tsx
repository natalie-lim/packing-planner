// Add / edit a moment: name, when, and the items you'll need (searchable checklist
// that shows where each item is now). (Redesigned with help from Claude, Anthropic.)
import { Check } from "lucide-react-native";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { describePlacement, itemLabel } from "@/lib/placement";
import { SLOTS, type Activity, type Slot } from "@/services/activities";
import type { PackedItem } from "@/services/items";
import { Button } from "@/ui/buttons";
import { ItemIcon } from "@/ui/icons";
import { Sheet } from "@/ui/sheet";
import { Input, T } from "@/ui/text";
import { C } from "@/ui/theme";

type Props = {
  /** Present when editing; omitted when adding. */
  initial?: Activity;
  items: PackedItem[];
  trip: { compartments: { id: string; label: string; layers?: string[] }[] };
  saving: boolean;
  error: string | null;
  onSave: (value: { title: string; slot: Slot; itemIds: string[] }) => void;
  onDelete?: () => void;
  onClose: () => void;
};

/** Mount it only while open so its form state starts fresh. */
export function ActivityModal({ initial, items, trip, saving, error, onSave, onDelete, onClose }: Props) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [slot, setSlot] = useState<Slot>(initial?.slot ?? "morning");
  const [itemIds, setItemIds] = useState<string[]>(initial?.itemIds ?? []);
  const [search, setSearch] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const toggle = (id: string) =>
    setItemIds((ids) => (ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id]));

  const save = () => {
    if (!title.trim()) return setFormError("Give this moment a name.");
    setFormError(null);
    onSave({ title, slot, itemIds });
  };

  const q = search.trim().toLowerCase();
  // Items already in this moment first (fixed while the sheet is open, so rows don't jump).
  const startIds = initial?.itemIds ?? [];
  const shown = [...items]
    .sort((a, b) => Number(startIds.includes(b.id)) - Number(startIds.includes(a.id)))
    .filter((i) => !q || i.name.toLowerCase().includes(q));
  const shownError = formError ?? error;

  return (
    <Sheet
      title={initial ? "Edit moment" : "Add a moment"}
      onClose={onClose}
      disabled={saving}
      footer={
        <View style={{ gap: 2 }}>
          {shownError && <T size={14} color={C.danger} style={{ textAlign: "center", marginBottom: 6 }}>{shownError}</T>}
          <Button label={initial ? "Save changes" : "Add moment"} onPress={save} busy={saving} />
          {onDelete && <Button kind="danger" label="Delete moment" onPress={onDelete} disabled={saving} />}
        </View>
      }
    >
      <View style={{ gap: 6 }}>
        <T w={600} size={13} color={C.label}>What’s happening</T>
        <Input value={title} onChangeText={setTitle} placeholder="Flight, first night, hike…" maxLength={60} accessibilityLabel="Moment name" />
      </View>

      <View style={{ gap: 6 }}>
        <T w={600} size={13} color={C.label}>When</T>
        <View accessibilityRole="radiogroup" style={{ flexDirection: "row", gap: 4, backgroundColor: C.track, borderRadius: 12, padding: 4 }}>
          {SLOTS.map((s) => {
            const on = s.key === slot;
            return (
              <Pressable key={s.key} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setSlot(s.key)} style={{ flex: 1, height: 38, borderRadius: 9, alignItems: "center", justifyContent: "center", backgroundColor: on ? C.card : "transparent" }}>
                <T w={on ? 700 : 500} size={13.5} color={on ? C.ink : C.label}>{s.label}</T>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "baseline" }}>
          <T w={600} size={13} color={C.label} style={{ flex: 1 }}>What you’ll need</T>
          <T size={13} color={C.muted}>{itemIds.length} picked</T>
        </View>
        {items.length === 0 ? (
          <T size={14} color={C.muted}>Add items on the Pack tab first, then pick them here.</T>
        ) : (
          <>
            {items.length > 6 && (
              <Input value={search} onChangeText={setSearch} placeholder="Search your items" accessibilityLabel="Search your items" style={{ height: 44, fontSize: 15 }} />
            )}
            <View>
              {shown.map((item, idx) => {
                const on = itemIds.includes(item.id);
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    onPress={() => toggle(item.id)}
                    style={{ flexDirection: "row", alignItems: "center", gap: 12, height: 48, borderTopWidth: idx ? 1 : 0, borderColor: C.lineSoft }}
                  >
                    <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: on ? C.primary : C.dashed, backgroundColor: on ? C.primary : "transparent", alignItems: "center", justifyContent: "center" }}>
                      {on && <Check size={14} color="#FFFFFF" strokeWidth={3} />}
                    </View>
                    <ItemIcon item={item} size={18} />
                    <T w={500} size={15} numberOfLines={1} style={{ flex: 1 }}>{itemLabel(item)}</T>
                    <T size={12.5} color={C.muted}>{describePlacement(item.placement, trip)}</T>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
      </View>
    </Sheet>
  );
}
