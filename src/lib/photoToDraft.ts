import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { httpsCallable } from "firebase/functions";

import { ensureUser, functions } from "@/lib/firebase";

/** Prefill for the Confirm item screen (matches NewItem in services/items). */
export type ItemDraft = {
  name: string;
  category: string;
  quantity: number;
  weightLbsEach: number;
  flags: { laptop: boolean; liquid: boolean };
  /** Photos aren't stored; the image is only sent for identification. */
  photoPath: null;
  /** Can't be read reliably from a photo, so the user picks it. */
  size: string | null;
};

type IdentifyResult = {
  name: string;
  category: string;
  quantity: number;
  weightLbsEach: number;
  laptop: boolean;
  liquid: boolean;
};

/**
 * Downsizes the photo (cheaper + faster, far fewer LLM image tokens) and sends
 * it to `identifyItem`. This is the ONE LLM call per picture; nothing is saved.
 */
export async function photoToDraft(photoUri: string): Promise<ItemDraft> {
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

  const identify = httpsCallable<{ imageBase64: string }, IdentifyResult>(
    functions,
    "identifyItem",
  );
  const { data } = await identify({ imageBase64: saved.base64 });

  // Keep names short even if the deployed function returns a long one.
  // (Added with help from Claude, Anthropic.)
  const shortName =
    String(data.name ?? "").trim().split(/\s+/).slice(0, 5).join(" ") ||
    "Unknown item";

  return {
    name: shortName,
    category: data.category,
    quantity: Math.max(1, Math.round(data.quantity) || 1),
    weightLbsEach: Math.max(0, Number(data.weightLbsEach) || 0),
    flags: { laptop: !!data.laptop, liquid: !!data.liquid },
    photoPath: null,
    size: null,
  };
}
