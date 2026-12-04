import {
  arrayRemove,
  collection,
  doc,
  increment,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  writeBatch,
  type DocumentSnapshot,
  type Unsubscribe,
} from "firebase/firestore";

import { db } from "@/lib/firebase";

/** Item as stored in Firestore: users/{uid}/trips/{tripId}/items/{itemId} */
export type PackedItem = {
  id: string;
  name: string;
  size: string;
  quantity: number;
  /** Weight of ONE item, in pounds. */
  weightLbsEach: number;
  photoPath?: string | null;
  category?: string;
  flags?: {
    laptop?: boolean;
    liquid?: boolean;
  };
  placement?: {
    compartmentId: string;
    layer: number;
  } | null;
  neededFor?: string[];
  createdAt?: unknown;
};

export type NewItem = {
  name: string;
  size?: string | null;
  quantity?: number;
  weightLbsEach?: number;
  photoPath?: string | null;
  category?: string;
  flags?: {
    laptop?: boolean;
    liquid?: boolean;
  };
  placement?: {
    compartmentId: string;
    layer: number;
  } | null;
  neededFor?: string[];
};

const itemsCollection = (uid: string, tripId: string) =>
  collection(db, "users", uid, "trips", tripId, "items");

const toItem = (document: DocumentSnapshot): PackedItem => {
  const data = document.data() ?? {};
  const legacyWeightKg = data.weightKgEach ?? data.weightKg;
  const rawWeightLbs =
    data.weightLbsEach ??
    data.weightLbEach ??
    (legacyWeightKg === undefined ? 0 : Number(legacyWeightKg) * 2.20462);
  const parsedWeightLbs = Number(rawWeightLbs);

  return {
    id: document.id,
    name: data.name ?? "",
    size: data.size ?? "N/A",
    quantity: data.quantity ?? 1,
    weightLbsEach: Number.isFinite(parsedWeightLbs)
      ? Math.max(0, parsedWeightLbs)
      : 0,
    photoPath: data.photoPath ?? null,
    category: data.category ?? "other",
    flags: {
      laptop: !!data.flags?.laptop,
      liquid: !!data.flags?.liquid,
    },
    placement: data.placement ?? null,
    neededFor: data.neededFor ?? [],
    createdAt: data.createdAt,
  };
};

export async function addItem(
  uid: string,
  tripId: string,
  input: NewItem,
): Promise<string> {
  const tripRef = doc(db, "users", uid, "trips", tripId);
  const itemRef = doc(collection(tripRef, "items"));
  const quantity = Math.max(1, Math.round(input.quantity ?? 1));
  const weightLbsEach = Math.max(0, input.weightLbsEach ?? 0);

  const batch = writeBatch(db);
  batch.set(itemRef, {
    name: input.name.trim(),
    size: input.size ?? null,
    quantity,
    weightLbsEach,
    photoPath: input.photoPath ?? null,
    category: input.category ?? "other",
    flags: {
      laptop: !!input.flags?.laptop,
      liquid: !!input.flags?.liquid,
    },
    placement: input.placement ?? null,
    neededFor: input.neededFor ?? [],
    createdAt: serverTimestamp(),
  });
  batch.set(
    tripRef,
    {
      totalWeightLbs: increment(quantity * weightLbsEach),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );

  await batch.commit();
  return itemRef.id;
}

/** Saves item placements (from autoPack) in one batch. */
export async function savePlacements(
  uid: string,
  tripId: string,
  placements: {
    id: string;
    /** null = take it out of the bag (used by Undo). */
    placement: { compartmentId: string; layer: number } | null;
  }[],
): Promise<void> {
  const batch = writeBatch(db);
  for (const { id, placement } of placements) {
    batch.update(doc(itemsCollection(uid, tripId), id), { placement });
  }
  batch.update(doc(db, "users", uid, "trips", tripId), {
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
}

/** Deletes items and takes their weight off the trip total, in one batch. */
export async function removeItems(
  uid: string,
  tripId: string,
  items: Pick<PackedItem, "id" | "quantity" | "weightLbsEach">[],
  activities: { id: string; itemIds: string[] }[] = [],
): Promise<void> {
  if (items.length === 0) return;
  const batch = writeBatch(db);
  let removedWeight = 0;
  for (const item of items) {
    batch.delete(doc(itemsCollection(uid, tripId), item.id));
    removedWeight += item.quantity * item.weightLbsEach;
  }
  const removedIds = items.map((i) => i.id);
  for (const activity of activities) {
    if (!activity.itemIds.some((id) => removedIds.includes(id))) continue;
    batch.update(
      doc(db, "users", uid, "trips", tripId, "activities", activity.id),
      { itemIds: arrayRemove(...removedIds) },
    );
  }
  batch.update(doc(db, "users", uid, "trips", tripId), {
    totalWeightLbs: increment(-removedWeight),
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
}

/** Live-updating list of items in a trip. Returns an unsubscribe function. */
export function subscribeItems(
  uid: string,
  tripId: string,
  onItems: (items: PackedItem[]) => void,
  onError: (e: Error) => void = console.error,
): Unsubscribe {
  return onSnapshot(
    query(itemsCollection(uid, tripId), orderBy("createdAt")),
    (snap) => onItems(snap.docs.map(toItem)),
    onError,
  );
}
