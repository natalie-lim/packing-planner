// "Past items": everything you've added to your other trips, one entry per item name,
// so items you bring every time don't have to be photographed or typed again.
// Built from the trips themselves, so it needs no extra collection to keep in sync.
// (Written with help from Claude, Anthropic.)
import { collection, getDocs, serverTimestamp, writeBatch, doc, increment } from "firebase/firestore";

import { db } from "@/lib/firebase";
import type { PackedItem } from "./items";

export type PastItem = {
  /** Lower-cased name, used to merge the same item across trips. */
  key: string;
  name: string;
  size: string | null;
  quantity: number;
  weightLbsEach: number;
  category: string;
  flags: { laptop: boolean; liquid: boolean };
  photoPath: string | null;
  /** How many of your trips it was on. */
  tripCount: number;
};

export const itemKey = (name: string) => name.trim().toLowerCase().replace(/\s+/g, " ");

const millis = (t: unknown) =>
  t && typeof t === "object" && "toMillis" in t ? (t as { toMillis: () => number }).toMillis() : 0;

/** Items from every trip except `currentTripId`, most-used first. */
export async function loadPastItems(uid: string, currentTripId: string): Promise<PastItem[]> {
  const trips = await getDocs(collection(db, "users", uid, "trips"));
  const others = trips.docs.filter((t) => t.id !== currentTripId);
  const perTrip = await Promise.all(
    others.map((t) => getDocs(collection(db, "users", uid, "trips", t.id, "items"))),
  );

  const byKey = new Map<string, PastItem & { latest: number }>();
  for (const snap of perTrip) {
    const seenThisTrip = new Set<string>();
    for (const d of snap.docs) {
      const data = d.data();
      const name = String(data.name ?? "").trim();
      if (!name) continue;
      const key = itemKey(name);
      const created = millis(data.createdAt);
      const existing = byKey.get(key);
      const countThisTrip = seenThisTrip.has(key) ? 0 : 1;
      seenThisTrip.add(key);
      // Keep the most recent version's details (weight, quantity, photo).
      if (!existing || created >= existing.latest) {
        byKey.set(key, {
          key,
          name,
          size: data.size ?? null,
          quantity: Math.max(1, Number(data.quantity) || 1),
          weightLbsEach: Math.max(0, Number(data.weightLbsEach ?? data.weightLbEach) || 0),
          category: data.category ?? "other",
          flags: { laptop: !!data.flags?.laptop, liquid: !!data.flags?.liquid },
          photoPath: data.photoPath ?? null,
          tripCount: (existing?.tripCount ?? 0) + countThisTrip,
          latest: created,
        });
      } else {
        existing.tripCount += countThisTrip;
      }
    }
  }
  return [...byKey.values()]
    .map(({ latest: _latest, ...item }) => item)
    .sort((a, b) => b.tripCount - a.tripCount || a.name.localeCompare(b.name));
}

/** Adds several past items to a trip (unpacked) in one batch. */
export async function addPastItems(uid: string, tripId: string, picks: PastItem[]): Promise<void> {
  if (picks.length === 0) return;
  const tripRef = doc(db, "users", uid, "trips", tripId);
  const batch = writeBatch(db);
  let added = 0;
  for (const p of picks) {
    batch.set(doc(collection(tripRef, "items")), {
      name: p.name,
      size: p.size,
      quantity: p.quantity,
      weightLbsEach: p.weightLbsEach,
      photoPath: p.photoPath,
      category: p.category,
      flags: p.flags,
      placement: null,
      neededFor: [],
      createdAt: serverTimestamp(),
    });
    added += p.quantity * p.weightLbsEach;
  }
  batch.set(tripRef, { totalWeightLbs: increment(added), updatedAt: serverTimestamp() }, { merge: true });
  await batch.commit();
}

/** True if this trip already has an item with the same name. */
export const alreadyInTrip = (items: Pick<PackedItem, "name">[], key: string) =>
  items.some((i) => itemKey(i.name) === key);
