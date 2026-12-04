import { Text, View } from "react-native";

export type TripForLayers = {
  compartments: {
    id: string;
    label: string;
    layers?: string[];
  }[];
};

export type ItemForLayers = {
  id: string;
  name: string;
  category?: string;
  quantity: number;
  flags?: {
    laptop?: boolean;
    liquid?: boolean;
  };
  placement: {
    compartmentId: string;
    layer: number;
  } | null;
};

export type LayerRow = {
  id: string;
  kind: "layer" | "pocket";
  layer?: number;
  label: string;
  position: string;
  highlight: boolean;
};

const CATEGORY_LABELS: Record<string, string> = {
  clothes: "Clothes",
  shoes: "Shoes",
  toiletries: "Toiletries",
  electronics: "Electronics",
};

function summarize(items: ItemForLayers[]): string {
  const counts = new Map<string, number>();
  for (const item of items) {
    const category = item.category ?? item.name;
    counts.set(category, (counts.get(category) ?? 0) + item.quantity);
  }

  return [...counts]
    .map(([category, quantity]) => {
      const label = CATEGORY_LABELS[category] ?? category;
      return `${label} ×${quantity}`;
    })
    .join(", ");
}

export function buildLayers(
  trip: TripForLayers,
  items: ItemForLayers[],
): LayerRow[] {
  const main = trip.compartments.find(
    (compartment) => compartment.id === "main",
  );
  const rows: LayerRow[] = [];

  if (main) {
    const layerCount = main.layers?.length ?? 0;
    for (let layer = layerCount; layer >= 1; layer -= 1) {
      const inLayer = items.filter(
        (item) =>
          item.placement?.compartmentId === "main" &&
          item.placement.layer === layer,
      );
      rows.push({
        id: `main-${layer}`,
        kind: "layer",
        layer,
        label: summarize(inLayer) || "Empty",
        position:
          layer === layerCount ? "top" : layer === 1 ? "bottom" : "middle",
        highlight: inLayer.some(
          (item) => item.flags?.laptop || item.flags?.liquid,
        ),
      });
    }
  }

  for (const compartment of trip.compartments.filter(
    (candidate) => candidate.id !== "main",
  )) {
    const inPocket = items.filter(
      (item) => item.placement?.compartmentId === compartment.id,
    );
    rows.push({
      id: compartment.id,
      kind: "pocket",
      label: `${compartment.label} — ${summarize(inPocket) || "empty"}`,
      position: "outside",
      highlight: inPocket.some(
        (item) => item.flags?.laptop || item.flags?.liquid,
      ),
    });
  }

  return rows;
}

type LayersProps = {
  trip: TripForLayers;
  items: ItemForLayers[];
  title?: string;
  directionLabel?: string;
  headingColor?: string;
  directionColor?: string;
  containerColor?: string;
  layerColors?: Record<number, string>;
  highlightColor?: string;
  pocketColor?: string;
  textColor?: string;
};

export function Layers({
  trip,
  items,
  title = "Suitcase layers",
  directionLabel = "top → bottom",
  headingColor = "#1a3d32",
  directionColor = "#6b8577",
  containerColor = "#1a3d32",
  layerColors = { 1: "#f5dfb3", 2: "#84ae91", 3: "#cce6d3" },
  highlightColor = "#f5dfb3",
  pocketColor = "#355c49",
  textColor = "#1a3d32",
}: LayersProps) {
  const rows = buildLayers(trip, items);

  return (
    <View className="gap-3">
      <View className="flex-row items-baseline justify-between">
        <Text className="text-xl font-bold" style={{ color: headingColor }}>
          {title}
        </Text>
        <Text className="text-sm" style={{ color: directionColor }}>
          {directionLabel}
        </Text>
      </View>

      <View
        className="gap-3 rounded-[28px] p-5"
        style={{ backgroundColor: containerColor }}
      >
        {rows.map((row) => {
          const rowTextColor = row.highlight
            ? textColor
            : row.kind === "pocket"
              ? "#cce6d3"
              : textColor;
          const backgroundColor = row.highlight
            ? highlightColor
            : row.kind === "pocket"
              ? pocketColor
              : (layerColors[row.layer ?? 0] ?? "#cce6d3");
          return (
            <View
              key={row.id}
              className="min-h-16 flex-row items-center justify-between gap-2 rounded-xl px-4 py-3"
              style={{ backgroundColor }}
            >
              <Text
                className="flex-1 text-lg font-bold"
                style={{ color: rowTextColor }}
                numberOfLines={3}
              >
                {row.kind === "layer" ? `${row.layer} · ` : ""}
                {row.label}
              </Text>
              <Text className="w-16 text-right text-sm" style={{ color: rowTextColor }}>
                {row.position}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}
