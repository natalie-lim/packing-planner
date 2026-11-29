import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import {
  addDoc,
  collection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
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
  /** Weight of ONE item, in kg. */
  weightKg: number;
  createdAt?: unknown;
};

export type NewItem = Omit<PackedItem, "id" | "createdAt">;

/** What the backend returns for a photo (same shape as NewItem). */
export type AnalyzedItem = NewItem;

// Until the app has a trip picker, everything lives in one default trip.
export const DEFAULT_TRIP_ID = "default";

const itemsCollection = (uid: string, tripId: string) =>
  collection(db, "users", uid, "trips", tripId, "items");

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
  item: NewItem,
  tripId: string = DEFAULT_TRIP_ID,
): Promise<string> {
  const uid = await ensureUser();
  const ref = await addDoc(itemsCollection(uid, tripId), {
    ...item,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

/** Live-updating list of items in a trip. Returns an unsubscribe function. */
export function subscribeItems(
  onItems: (items: PackedItem[]) => void,
  onError: (e: Error) => void = console.error,
  tripId: string = DEFAULT_TRIP_ID,
): Unsubscribe {
  let unsub: Unsubscribe | undefined;
  let cancelled = false;

  ensureUser()
    .then((uid) => {
      if (cancelled) return;
      unsub = onSnapshot(
        query(itemsCollection(uid, tripId), orderBy("createdAt")),
        (snap) =>
          onItems(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as NewItem) })),
          ),
        onError,
      );
    })
    .catch(onError);

  return () => {
    cancelled = true;
    unsub?.();
  };
}
