import type { Placement } from "@/lib/autoPack";

type TripShape = {
  compartments: { id: string; label: string; layers?: string[] }[];
};

export const mainLayerCount = (trip: TripShape): number =>
  trip.compartments.find((c) => c.id === "main")?.layers?.length ?? 0;

/**
 * Buried = in the main compartment with something packed in a higher layer on top of it.
 * Pass the trip's items so an empty layer above doesn't count; without them it falls back
 * to "below the top layer". (Updated with help from Claude, Anthropic.)
 */
export function isBuried(
  p: Placement | null | undefined,
  trip: TripShape,
  items?: { placement?: Placement | null }[],
) {
  if (!p || p.compartmentId !== "main") return false;
  if (!items) return p.layer < mainLayerCount(trip);
  return items.some((i) => i.placement?.compartmentId === "main" && i.placement.layer > p.layer);
}

/** Where laptop/liquids go to be reachable: a pocket if there is one, else main's top layer. */
export function accessibleSpot(trip: TripShape): Placement {
  const pockets = trip.compartments.filter((c) => c.id !== "main");
  const pocket = pockets.find((c) => c.id === "front") ?? pockets[0];
  return pocket
    ? { compartmentId: pocket.id, layer: 1 }
    : { compartmentId: "main", layer: Math.max(1, mainLayerCount(trip)) };
}

/** Name for a main-compartment layer: Top / Middle / Bottom (or "Layer 2" for odd counts). */
export function layerName(layer: number, count: number): string {
  if (layer >= count) return "Top";
  if (layer <= 1) return "Bottom";
  if (count === 3) return "Middle";
  return `Layer ${layer}`;
}

/** Human-readable location, e.g. "Bottom layer" or "Front pocket". Same words everywhere. */
export function describePlacement(
  p: Placement | null | undefined,
  trip: TripShape,
): string {
  if (!p) return "Not packed yet";
  const compartment = trip.compartments.find((c) => c.id === p.compartmentId);
  if (p.compartmentId !== "main") return compartment?.label ?? p.compartmentId;
  return `${layerName(p.layer, mainLayerCount(trip))} layer`;
}

const hasCompartment = (trip: TripShape, id: string) =>
  trip.compartments.some((c) => c.id === id);

/**
 * Where a rehearsal moves needed items so they're easy to reach.
 * Security: front pocket, else lid pocket, else top layer.
 * Other moments: lid pocket, else front pocket, else top layer.
 * (Added with help from Claude, Anthropic.)
 */
export function fixSpot(trip: TripShape, kind: "security" | "moment"): Placement {
  const order = kind === "security" ? ["front", "lid"] : ["lid", "front"];
  const pocket = order.find((id) => hasCompartment(trip, id));
  return pocket
    ? { compartmentId: pocket, layer: 1 }
    : { compartmentId: "main", layer: Math.max(1, mainLayerCount(trip)) };
}

export const samePlacement = (a: Placement | null | undefined, b: Placement | null | undefined) =>
  !!a && !!b && a.compartmentId === b.compartmentId && a.layer === b.layer;

export const itemLabel = (item: { name: string; quantity: number }) =>
  item.quantity > 1 ? `${item.name} ×${item.quantity}` : item.name;

/** Every place an item can go, top/most reachable first. (Added with help from Claude, Anthropic.) */
export function allSpots(trip: TripShape): { key: string; label: string; placement: Placement }[] {
  const pockets = ["front", "lid"]
    .map((id) => trip.compartments.find((c) => c.id === id))
    .filter((c): c is TripShape["compartments"][number] => !!c);
  const count = mainLayerCount(trip);
  const layers = Array.from({ length: count }, (_, k) => count - k).map((layer) => {
    const placement = { compartmentId: "main", layer };
    return { key: `main:${layer}`, label: describePlacement(placement, trip), placement };
  });
  return [
    ...pockets.map((c) => ({
      key: `${c.id}:1`,
      label: c.label,
      placement: { compartmentId: c.id, layer: 1 },
    })),
    ...layers,
  ];
}

const LIQUID_WORDS = [
  "water", "bottle", "shampoo", "conditioner", "lotion", "sunscreen", "toothpaste",
  "gel", "perfume", "cologne", "spray", "mouthwash", "solution", "serum", "cream",
  "face wash", "body wash", "hair oil", "liquid", "soap", "makeup remover", "toner", "drink", "juice",
];
const LAPTOP_WORDS = ["laptop", "macbook", "chromebook", "ipad", "tablet"];

/** Best guess at airport flags from an item's name; the user can always change them. */
export function guessFlags(name: string): { laptop: boolean; liquid: boolean } {
  const n = name.toLowerCase();
  return {
    laptop: LAPTOP_WORDS.some((w) => n.includes(w)),
    liquid: LIQUID_WORDS.some((w) => n.includes(w)),
  };
}
