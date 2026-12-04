// Builds the Rehearse list: airport security, each moment from the Plan, and weight.
// (Written with help from Claude, Anthropic.)
import type { Activity } from "@/services/activities";
import type { PackedItem } from "@/services/items";

import { isBuried } from "./placement";

type TripShape = {
  weightLimitLbs: number;
  compartments: { id: string; label: string; layers?: string[] }[];
};

export type Moment = {
  /** "security", "weight", or an activity id. */
  key: string;
  kind: "security" | "moment" | "weight";
  title: string;
  activity?: Activity;
  needed: PackedItem[];
  buried: PackedItem[];
  notPacked: PackedItem[];
  /** Short status for chips and lists, e.g. "2 buried · 1 not packed" or "Ready". */
  status: string;
  hasIssue: boolean;
};

export const totalWeight = (items: PackedItem[]) =>
  items.reduce((t, i) => t + i.weightLbsEach * i.quantity, 0);

export const securityItems = (items: PackedItem[]) =>
  items.filter((i) => i.flags?.laptop || i.flags?.liquid);

function statusOf(buried: number, notPacked: number) {
  const parts = [
    buried ? `${buried} buried` : "",
    notPacked ? `${notPacked} not packed` : "",
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : "Ready";
}

function check(trip: TripShape, needed: PackedItem[], all: PackedItem[]) {
  const buried = needed.filter((i) => i.placement && isBuried(i.placement, trip, all));
  const notPacked = needed.filter((i) => !i.placement);
  return {
    buried,
    notPacked,
    status: statusOf(buried.length, notPacked.length),
    hasIssue: buried.length + notPacked.length > 0,
  };
}

export function buildMoments(
  trip: TripShape,
  items: PackedItem[],
  activities: Activity[],
): Moment[] {
  const moments: Moment[] = [];
  const security = securityItems(items);
  if (security.length > 0) {
    moments.push({
      key: "security",
      kind: "security",
      title: "Airport security",
      needed: security,
      ...check(trip, security, items),
    });
  }
  for (const a of activities) {
    const needed = items.filter((i) => a.itemIds.includes(i.id));
    moments.push({
      key: a.id,
      kind: "moment",
      title: a.title,
      activity: a,
      needed,
      ...check(trip, needed, items),
    });
  }
  const total = totalWeight(items);
  const over = total - trip.weightLimitLbs;
  moments.push({
    key: "weight",
    kind: "weight",
    title: "Weight",
    needed: [],
    buried: [],
    notPacked: [],
    status: over > 0.05 ? `${over.toFixed(1)} lb over` : "Under limit",
    hasIssue: over > 0.05,
  });
  return moments;
}

export const issueCount = (moments: Moment[]) => moments.filter((m) => m.hasIssue).length;
