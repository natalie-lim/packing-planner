import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import {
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
import { httpsCallable } from "firebase/functions";

import { db, ensureUser, functions } from "@/lib/firebase";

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

/** Shape returned by the photo-analysis function. */
export type AnalyzedItem = {
  name: string;
  size: string;
  quantity: number;
  weightLbsEach: number;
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

/**
 * Downsizes the photo (cheaper + faster upload, far fewer LLM image tokens)
 * and sends it to the backend. This is the ONE LLM call per picture.
 */
export async function analyzePhoto(photoUri: string): Promise<AnalyzedItem> {
  await ensureUser();

  const ctx = ImageManipulator.manipulate(photoUri);
  ctx.resize({ width: 768 });
  const rendered = await ctx.renderAsync();
  const saved = await rendered.saveAsync({
    format: SaveFormat.JPEG,
    compress: 0.6,
    base64: true,
  });
  if (!saved.base64) throw new Error("Could not read the photo.");

  const call = httpsCallable<
    { imageBase64: string; mediaType: "image/jpeg" },
    AnalyzedItem
  >(functions, "analyzeItemPhoto");
  const result = await call({
    imageBase64: saved.base64,
    mediaType: "image/jpeg",
  });
  return result.data;
}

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
