export type Placement = { compartmentId: string; layer: number };

type PackableItem = {
  id: string;
  quantity: number;
  weightLbsEach: number;
  flags?: { laptop?: boolean; liquid?: boolean };
  neededFor?: string[];
  placement?: Placement | null;
};

/** users/{uid}/trips/{tripId}/activities/{activityId} (only what packing needs). */
export type PackActivity = { day: number; itemIds: string[] };

/** Fill order: pockets first (reachable), then main from the top layer down. */
const SPOTS: Placement[] = [
  { compartmentId: "front", layer: 1 },
  { compartmentId: "lid", layer: 1 },
  { compartmentId: "main", layer: 3 },
  { compartmentId: "main", layer: 2 },
  { compartmentId: "main", layer: 1 },
];

/** Max number of items (counting quantity) per spot, keyed "compartmentId:layer". */
export const DEFAULT_CAPACITY: Record<string, number> = {
  "front:1": 3,
  "lid:1": 3,
  "main:3": 8,
  "main:2": 8,
  "main:1": 8,
};

const spotKey = (s: Placement) => `${s.compartmentId}:${s.layer}`;

/** 0 = needed at security, 1+ = day it's first needed, 99 = never planned. */
export function deadline(item: PackableItem, activities: PackActivity[]): number {
  if (item.flags?.laptop || item.flags?.liquid) return 0; // security
  const days = activities
    .filter((a) => a.itemIds.includes(item.id))
    .map((a) => a.day);
  return days.length ? 1 + Math.min(...days) : 99;
}

export function autoPack(
  items: PackableItem[],
  activities: PackActivity[],
  capacity: Record<string, number> = DEFAULT_CAPACITY,
): { id: string; placement: Placement }[] {
  const used = new Map<string, number>();
  // Items the user already placed by hand stay put; they just use up space.
  // (Added with help from Claude, Anthropic.)
  for (const item of items) {
    if (item.placement) {
      const k = spotKey(item.placement);
      used.set(k, (used.get(k) ?? 0) + item.quantity);
    }
  }
  const sorted = items.filter((i) => !i.placement).sort(
    (a, b) =>
      deadline(a, activities) - deadline(b, activities) ||
      a.weightLbsEach - b.weightLbsEach, // heavier → later → lower
  );

  return sorted.map((item) => {
    const d = deadline(item, activities);
    // Items needed later shouldn't take pocket space.
    const start = d === 0 ? 0 : d <= 2 ? 2 : 3;
    const spot =
      SPOTS.slice(start).find(
        (s) => (used.get(spotKey(s)) ?? 0) < (capacity[spotKey(s)] ?? 0),
      ) ?? SPOTS[SPOTS.length - 1];
    used.set(spotKey(spot), (used.get(spotKey(spot)) ?? 0) + item.quantity);
    return { id: item.id, placement: spot };
  });
}
