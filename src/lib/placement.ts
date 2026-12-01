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
