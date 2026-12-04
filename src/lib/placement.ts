import type { Placement } from "@/lib/autoPack";

type TripShape = {
  compartments: { id: string; label: string; layers?: string[] }[];
};

export const mainLayerCount = (trip: TripShape): number =>
  trip.compartments.find((c) => c.id === "main")?.layers?.length ?? 0;

/** Anything in the main compartment below its top layer is under other items. */
export function isBuried(p: Placement | null | undefined, trip: TripShape) {
  return !!p && p.compartmentId === "main" && p.layer < mainLayerCount(trip);
}

/** Where laptop/liquids go to be reachable: a pocket if there is one, else main's top layer. */
export function accessibleSpot(trip: TripShape): Placement {
  const pockets = trip.compartments.filter((c) => c.id !== "main");
  const pocket = pockets.find((c) => c.id === "front") ?? pockets[0];
  return pocket
    ? { compartmentId: pocket.id, layer: 1 }
    : { compartmentId: "main", layer: Math.max(1, mainLayerCount(trip)) };
}

/** Human-readable location, e.g. "Main · 2 layers down" or "Front pocket". */
export function describePlacement(
  p: Placement | null | undefined,
  trip: TripShape,
): string {
  if (!p) return "Not packed yet";
  const compartment = trip.compartments.find((c) => c.id === p.compartmentId);
  if (p.compartmentId !== "main") return compartment?.label ?? p.compartmentId;
  const down = mainLayerCount(trip) - p.layer;
  if (down <= 0) return "Main · top layer";
  return `Main · ${down} ${down === 1 ? "layer" : "layers"} down`;
}

export const itemLabel = (item: { name: string; quantity: number }) =>
  item.quantity > 1 ? `${item.name} ×${item.quantity}` : item.name;

/** Every place an item can go, top/most reachable first. (Added with help from Claude, Anthropic.) */
export function allSpots(trip: TripShape): { key: string; label: string; placement: Placement }[] {
  return trip.compartments.flatMap((c) =>
    c.id === "main"
      ? (c.layers ?? []).map((_, idx, arr) => {
          const layer = arr.length - idx;
          const placement = { compartmentId: "main", layer };
          return { key: `main:${layer}`, label: describePlacement(placement, trip), placement };
        })
      : [{ key: `${c.id}:1`, label: c.label, placement: { compartmentId: c.id, layer: 1 } }],
  );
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
