import {
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  onSnapshot,
  writeBatch,
  type DocumentSnapshot,
  type Unsubscribe,
} from "firebase/firestore";

import { db } from "@/lib/firebase";

export type Slot = "morning" | "afternoon" | "night";

export const SLOTS: { key: Slot; label: string }[] = [
  { key: "morning", label: "Morning" },
  { key: "afternoon", label: "Afternoon" },
  { key: "night", label: "Night" },
];

export const slotLabel = (slot: Slot) =>
  SLOTS.find((s) => s.key === slot)?.label ?? slot;

/** Activity as stored in Firestore: users/{uid}/trips/{tripId}/activities/{activityId} */
export type Activity = {
  id: string;
  day: number;
  slot: Slot;
  title: string;
  itemIds: string[];
  order: number;
};

export type ActivityInput = {
  day: number;
  slot: Slot;
  title: string;
  itemIds: string[];
};

const activitiesCollection = (uid: string, tripId: string) =>
  collection(db, "users", uid, "trips", tripId, "activities");

const itemRef = (uid: string, tripId: string, itemId: string) =>
  doc(db, "users", uid, "trips", tripId, "items", itemId);

const slotRank = (slot: Slot) => SLOTS.findIndex((s) => s.key === slot);

const toActivity = (document: DocumentSnapshot): Activity => {
  const data = document.data() ?? {};
  const slot: Slot = SLOTS.some((s) => s.key === data.slot)
    ? data.slot
    : "morning";
  return {
    id: document.id,
    day: data.day ?? 1,
    slot,
    title: data.title ?? "",
    itemIds: data.itemIds ?? [],
    order: data.order ?? 0,
  };
};

/**
 * Live activities for a trip, sorted by day, then morning → night, then order.
 * Sorted on the client so no composite Firestore index is needed.
 */
export function subscribeActivities(
  uid: string,
  tripId: string,
  onActivities: (activities: Activity[]) => void,
  onError: (e: Error) => void = console.error,
): Unsubscribe {
  return onSnapshot(
    activitiesCollection(uid, tripId),
    (snap) =>
      onActivities(
        snap.docs
          .map(toActivity)
          .sort(
            (a, b) =>
              a.day - b.day ||
              slotRank(a.slot) - slotRank(b.slot) ||
              a.order - b.order,
          ),
      ),
    onError,
  );
}

const nextOrder = (existing: Activity[], day: number, slot: Slot) => {
  const same = existing.filter((a) => a.day === day && a.slot === slot);
  return same.length ? Math.max(...same.map((a) => a.order)) + 1 : 0;
};

/**
 * Creates an activity and records its ID in each item's `neededFor`.
 * `knownItemIds` guards against ids of items that no longer exist.
 */
export async function addActivity(
  uid: string,
  tripId: string,
  input: ActivityInput,
  existing: Activity[],
  knownItemIds: string[],
): Promise<string> {
  const ref = doc(activitiesCollection(uid, tripId));
  const itemIds = input.itemIds.filter((id) => knownItemIds.includes(id));

  const batch = writeBatch(db);
  batch.set(ref, {
    day: input.day,
    slot: input.slot,
    title: input.title.trim(),
    itemIds,
    order: nextOrder(existing, input.day, input.slot),
  });
  for (const id of itemIds) {
    batch.update(itemRef(uid, tripId, id), { neededFor: arrayUnion(ref.id) });
  }
  await batch.commit();
  return ref.id;
}

/** Updates an activity's title, slot and items, keeping items' `neededFor` in sync. */
export async function updateActivity(
  uid: string,
  tripId: string,
  previous: Activity,
  changes: Pick<ActivityInput, "slot" | "title" | "itemIds">,
  existing: Activity[],
  knownItemIds: string[],
): Promise<void> {
  const itemIds = changes.itemIds.filter((id) => knownItemIds.includes(id));
  const added = itemIds.filter((id) => !previous.itemIds.includes(id));
  const removed = previous.itemIds.filter(
    (id) => !itemIds.includes(id) && knownItemIds.includes(id),
  );

  const batch = writeBatch(db);
  batch.update(doc(activitiesCollection(uid, tripId), previous.id), {
    slot: changes.slot,
    title: changes.title.trim(),
    itemIds,
    ...(changes.slot !== previous.slot && {
      order: nextOrder(existing, previous.day, changes.slot),
    }),
  });
  for (const id of added) {
    batch.update(itemRef(uid, tripId, id), {
      neededFor: arrayUnion(previous.id),
    });
  }
  for (const id of removed) {
    batch.update(itemRef(uid, tripId, id), {
      neededFor: arrayRemove(previous.id),
    });
  }
  await batch.commit();
}

export async function deleteActivity(
  uid: string,
  tripId: string,
  activity: Activity,
  knownItemIds: string[],
): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(activitiesCollection(uid, tripId), activity.id));
  for (const id of activity.itemIds.filter((i) => knownItemIds.includes(i))) {
    batch.update(itemRef(uid, tripId, id), {
      neededFor: arrayRemove(activity.id),
    });
  }
  await batch.commit();
}
