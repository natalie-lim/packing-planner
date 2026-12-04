// The one suitcase view used on Pack, Rehearse and moment screens.
// Rows go from easiest to reach (front pocket) to hardest (bottom layer).
// Color only means something during a rehearsal: green = needed and easy,
// sand = needed but buried, faded = not needed right now.
// (Written with help from Claude, Anthropic.)
import { View, type StyleProp, type ViewStyle } from "react-native";
import type { ReactNode } from "react";

import type { Placement } from "@/lib/autoPack";

import { itemLabel, layerName } from "@/lib/placement";
import type { PackedItem } from "@/services/items";

import { Draggable, useDropZone } from "./drag";
import { ItemIcon } from "./icons";
import { Press } from "./press";
import { T } from "./text";
import { C } from "./theme";

export type Mark = "need" | "buried" | "dim" | "new";

type TripShape = { compartments: { id: string; label: string; layers?: string[] }[] };

type Props = {
  trip: TripShape;
  items: PackedItem[];
  marks?: Record<string, Mark>;
  onItemPress?: (item: PackedItem) => void;
  /** Press-and-hold chips to drag them between pockets and layers (needs a DragArea). */
  draggable?: boolean;
};

const chipColors: Record<Mark | "plain", { bg: string; border: string; text: string; bw: number }> = {
  plain: { bg: C.card, border: C.border, text: C.ink, bw: 1 },
  need: { bg: C.mint, border: C.primary, text: C.inkStrong, bw: 1.5 },
  buried: { bg: C.sand, border: C.sandBorder, text: C.sandText, bw: 1.5 },
  dim: { bg: C.card, border: "#E5E8E5", text: C.ink, bw: 1 },
  new: { bg: C.card, border: C.primary, text: C.ink, bw: 1.5 },
};

export function ItemChip({
  item,
  mark,
  onPress,
  dashed,
}: {
  item: PackedItem;
  mark?: Mark;
  onPress?: () => void;
  dashed?: boolean;
}) {
  const c = chipColors[mark ?? "plain"];
  const label = itemLabel(item);
  return (
    <Press
      accessibilityRole={onPress ? "button" : "text"}
      accessibilityLabel={onPress ? `${label}, tap to move` : label}
      disabled={!onPress}
      onPress={onPress}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        minHeight: 30,
        maxWidth: "100%",
        paddingLeft: 8,
        paddingRight: 10,
        borderRadius: 8,
        borderWidth: c.bw,
        borderStyle: dashed ? "dashed" : "solid",
        borderColor: dashed ? C.dashed : c.border,
        backgroundColor: c.bg,
        opacity: mark === "dim" ? 0.42 : 1,
      }}
    >
      <ItemIcon item={item} size={14} color={c.text} />
      <T
        w={mark === "need" || mark === "buried" || mark === "new" ? 600 : 500}
        size={13}
        color={c.text}
        numberOfLines={1}
        style={{ flexShrink: 1 }}
      >
        {label}
      </T>
    </Press>
  );
}

function Chips({
  items,
  marks,
  onItemPress,
  draggable,
}: {
  items: PackedItem[];
  marks?: Record<string, Mark>;
  onItemPress?: (item: PackedItem) => void;
  draggable?: boolean;
}) {
  if (items.length === 0) {
    return (
      <T size={12.5} color={C.muted}>
        Empty
      </T>
    );
  }
  return (
    <>
      {items.map((item) => {
        const chip = (
          <ItemChip
            key={item.id}
            item={item}
            mark={marks?.[item.id]}
            onPress={onItemPress ? () => onItemPress(item) : undefined}
          />
        );
        return draggable ? <Draggable key={item.id} item={item}>{chip}</Draggable> : chip;
      })}
    </>
  );
}

/** A row/pocket that items can be dropped on; turns green while a dragged item is over it. */
function DropZone({ zoneKey, placement, style, children }: { zoneKey: string; placement: Placement; style: StyleProp<ViewStyle>; children: ReactNode }) {
  const { ref, active } = useDropZone(zoneKey, placement);
  return (
    <View ref={ref} collapsable={false} style={[style, active ? { backgroundColor: C.mint } : null]}>
      {children}
    </View>
  );
}

export function Suitcase({ trip, items, marks, onItemPress, draggable }: Props) {
  const inSpot = (id: string, layer?: number) =>
    items.filter(
      (i) =>
        i.placement?.compartmentId === id && (layer === undefined || i.placement.layer === layer),
    );
  const front = trip.compartments.find((c) => c.id === "front");
  const lid = trip.compartments.find((c) => c.id === "lid");
  const count = trip.compartments.find((c) => c.id === "main")?.layers?.length ?? 0;
  const layers = Array.from({ length: count }, (_, k) => count - k);

  const rowStyle = { flexDirection: "row" as const, alignItems: "center" as const, gap: 8, paddingHorizontal: 10, paddingVertical: 8, minHeight: 46 };
  const chipWrap = { flex: 1, flexDirection: "row" as const, flexWrap: "wrap" as const, gap: 6, minWidth: 0 };

  return (
    <View style={{ flexDirection: "row", gap: 8 }} accessibilityLabel="Your suitcase, easiest to reach first">
      <View style={{ width: 30, alignItems: "center", gap: 4, paddingVertical: 4 }} importantForAccessibility="no-hide-descendants">
        <T w={600} size={10} color={C.primary}>Easy</T>
        <View style={{ flex: 1, width: 2, borderRadius: 2, backgroundColor: "#C7D3CB" }} />
        <T w={600} size={10} color={C.muted}>Deep</T>
      </View>
      <View style={{ flex: 1, gap: 10, minWidth: 0 }}>
        {front && (
          <DropZone zoneKey="front:1" placement={{ compartmentId: "front", layer: 1 }} style={{ backgroundColor: C.card, borderWidth: 1.5, borderStyle: "dashed", borderColor: C.dashed, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8, gap: 6 }}>
            <T w={600} size={12} color={C.label}>{front.label}</T>
            <View style={[chipWrap, { flex: 0, minHeight: 30, alignItems: "center" }]}>
              <Chips items={inSpot("front")} marks={marks} onItemPress={onItemPress} draggable={draggable} />
            </View>
          </DropZone>
        )}
        <View style={{ alignItems: "center" }}>
          <View style={{ width: 64, height: 9, borderWidth: 2, borderBottomWidth: 0, borderColor: C.ink, borderTopLeftRadius: 8, borderTopRightRadius: 8 }} />
          <View style={{ alignSelf: "stretch", backgroundColor: C.card, borderWidth: 2, borderColor: C.ink, borderRadius: 16, overflow: "hidden" }}>
            {lid && (
              <DropZone zoneKey="lid:1" placement={{ compartmentId: "lid", layer: 1 }} style={[rowStyle, { backgroundColor: C.bg, borderBottomWidth: 1.5, borderStyle: "dashed", borderColor: "#9FB3A8" }]}>
                <T w={600} size={12} color={C.label} style={{ width: 52 }}>Lid</T>
                <View style={chipWrap}>
                  <Chips items={inSpot("lid")} marks={marks} onItemPress={onItemPress} draggable={draggable} />
                </View>
              </DropZone>
            )}
            {layers.map((layer, idx) => (
              <DropZone key={layer} zoneKey={`main:${layer}`} placement={{ compartmentId: "main", layer }} style={[rowStyle, idx > 0 ? { borderTopWidth: 1, borderColor: C.line } : null]}>
                <T w={600} size={12} color={C.label} style={{ width: 52 }}>{layerName(layer, count)}</T>
                <View style={chipWrap}>
                  <Chips items={inSpot("main", layer)} marks={marks} onItemPress={onItemPress} draggable={draggable} />
                </View>
              </DropZone>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}

function Swatch({ bg, border }: { bg: string; border: string }) {
  return <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: bg, borderWidth: 1.5, borderColor: border }} />;
}

/** Legend shown on rehearsal screens. */
export function Legend() {
  return (
    <View style={{ flexDirection: "row", gap: 16, paddingLeft: 38 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Swatch bg={C.mint} border={C.primary} />
        <T size={12.5} color={C.label}>Easy to grab</T>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Swatch bg={C.sand} border={C.sandBorder} />
        <T size={12.5} color={C.label}>Buried</T>
      </View>
    </View>
  );
}
