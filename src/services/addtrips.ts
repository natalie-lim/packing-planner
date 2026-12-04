import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
  type DocumentSnapshot,
  type Unsubscribe,
} from "firebase/firestore";

import { db } from "@/lib/firebase";

export type Compartment = {
  id: string;
  label: string;
  /** Only on the main compartment, ordered bottom → top. */
  layers?: string[];
};

/** Trip as stored in Firestore: users/{uid}/trips/{tripId} */
export type Trip = {
  id: string;
  name: string;
  numDays: number;
  /** Leave date, "YYYY-MM-DD" (local). Older trips have none. */
  startDate?: string | null;
  weightLimitLbs: number;
  totalWeightLbs: number;
  compartments: Compartment[];
  createdAt?: unknown;
  updatedAt?: unknown;
};

export type NewTrip = {
  name: string;
  numDays: number;
  startDate?: string | null;
  weightLimitLbs: number;
  compartments?: Compartment[];
};

export const DEFAULT_COMPARTMENTS: Compartment[] = [
  { id: "main", label: "Main", layers: ["bottom", "middle", "top"] },
  { id: "front", label: "Front pocket" },
  { id: "lid", label: "Lid pocket" },
];

const tripsCollection = (uid: string) => collection(db, "users", uid, "trips");

const toTrip = (document: DocumentSnapshot): Trip => {
  const data = document.data() ?? {};
  return {
    id: document.id,
    name: data.name ?? "Trip",
    numDays: data.numDays ?? 1,
    startDate: data.startDate ?? null,
    weightLimitLbs: data.weightLimitLbs ?? 0,
    totalWeightLbs: data.totalWeightLbs ?? 0,
    compartments: data.compartments ?? DEFAULT_COMPARTMENTS,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
};

/** Creates a trip with a Firestore auto-generated ID and returns that ID. */
export async function createTrip(uid: string, input: NewTrip): Promise<string> {
  const tripRef = doc(tripsCollection(uid));
  await setDoc(tripRef, {
    name: input.name.trim(),
    numDays: Math.max(1, Math.round(input.numDays)),
    startDate: input.startDate ?? null,
    weightLimitLbs: Math.max(0, input.weightLimitLbs),
    totalWeightLbs: 0,
    compartments: input.compartments ?? DEFAULT_COMPARTMENTS,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return tripRef.id;
}

/** Live-updating trips for one user, ordered by most recently updated. */
export function subscribeTrips(
  uid: string,
  onTrips: (trips: Trip[]) => void,
  onError: (e: Error) => void = console.error,
): Unsubscribe {
  return onSnapshot(
    query(tripsCollection(uid), orderBy("updatedAt", "desc")),
    (snap) => onTrips(snap.docs.map(toTrip)),
    onError,
  );
}

// Shared so two screens resolving at once can't each create a trip.
const pendingCurrentTrip = new Map<string, Promise<string>>();

/**
 * Until there's a trip picker: returns the most recently updated trip,
 * creating a first trip if the user has none.
 */
export function getOrCreateCurrentTripId(uid: string): Promise<string> {
  const pending = pendingCurrentTrip.get(uid);
  if (pending) return pending;

  const promise = (async () => {
    const snap = await getDocs(
      query(tripsCollection(uid), orderBy("updatedAt", "desc"), limit(1)),
    );
    if (!snap.empty) return snap.docs[0].id;
    return createTrip(uid, { name: "My trip", numDays: 3, weightLimitLbs: 15 });
  })().finally(() => pendingCurrentTrip.delete(uid));

  pendingCurrentTrip.set(uid, promise);
  return promise;
}

/** Live-updating trip document. Returns an unsubscribe function. */
export function subscribeTrip(
  uid: string,
  tripId: string,
  onTrip: (trip: Trip | null) => void,
  onError: (e: Error) => void = console.error,
): Unsubscribe {
  return onSnapshot(
    doc(tripsCollection(uid), tripId),
    (snap) => onTrip(snap.exists() ? toTrip(snap) : null),
    onError,
  );
}

/**
 * Turns the front pocket on or off for a trip ("My bag has a front pocket").
 * Turning it off moves anything packed there into the lid pocket.
 * (Added with help from Claude, Anthropic.)
 */
export async function setFrontPocket(
  uid: string,
  trip: Trip,
  on: boolean,
  itemIdsInFront: string[],
): Promise<void> {
  const others = trip.compartments.filter((c) => c.id !== "front");
  const compartments = on
    ? [...others, { id: "front", label: "Front pocket" }]
    : others;
  const tripRef = doc(tripsCollection(uid), trip.id);
  const batch = writeBatch(db);
  batch.update(tripRef, { compartments, updatedAt: serverTimestamp() });
  if (!on) {
    const target = others.some((c) => c.id === "lid")
      ? { compartmentId: "lid", layer: 1 }
      : {
          compartmentId: "main",
          layer: others.find((c) => c.id === "main")?.layers?.length ?? 1,
        };
    for (const id of itemIdsInFront) {
      batch.update(doc(tripRef, "items", id), { placement: target });
    }
  }
  await batch.commit();
}

/**
 * Deletes a trip and everything in it (items and moments).
 * Firestore doesn't delete subcollections on its own, so they go in the same batch.
 * (Added with help from Claude, Anthropic.)
 */
export async function deleteTrip(uid: string, tripId: string): Promise<void> {
  const tripRef = doc(tripsCollection(uid), tripId);
  const [items, activities] = await Promise.all([
    getDocs(collection(tripRef, "items")),
    getDocs(collection(tripRef, "activities")),
  ]);
  const batch = writeBatch(db);
  for (const d of [...items.docs, ...activities.docs]) batch.delete(d.ref);
  batch.delete(tripRef);
  await batch.commit();
}
