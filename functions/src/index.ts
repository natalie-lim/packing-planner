import Anthropic from "@anthropic-ai/sdk";
import { initializeApp } from "firebase-admin/app";
import { defineSecret } from "firebase-functions/params";
import { HttpsError, onCall } from "firebase-functions/v2/https";

initializeApp();

const ANTHROPIC_API_KEY = defineSecret("ANTHROPIC_API_KEY");

// Cheapest current Claude model; plenty for "what clothing item is this?".
const MODEL = "claude-haiku-5-5";

// ~6 MB of base64 (the frontend downsizes to well under this).
const MAX_IMAGE_B64_CHARS = 8_000_000;
const MEDIA_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
type MediaType = (typeof MEDIA_TYPES)[number];

export type AnalyzeItemRequest = { imageBase64: string; mediaType?: MediaType };
export type AnalyzeItemResponse = {
  name: string;
  size: string;
  quantity: number;
  weightLbsEach: number;
};

const SYSTEM = `You identify a single travel-packing item in a photo.
Return the item's common name (e.g. "T-shirt", "Running shoes", "Laptop"),
a clothing size if one is visible or clearly implied (XS, S, M, L, XL, XXL;
use "N/A" for non-clothing or when unknown), how many of the item are visible
(at least 1), and a realistic weight estimate in pounds for ONE item.
If the photo does not show a packable item, return name "Unknown item".`;

const SCHEMA = {
  type: "object",
  properties: {
    name: { type: "string" },
    size: { type: "string" },
    quantity: { type: "integer" },
    weightLbsEach: { type: "number" },
  },
  required: ["name", "size", "quantity", "weightLbsEach"],
  additionalProperties: false,
} as const;

/**
 * One LLM call per photo. Called from the app via httpsCallable; the Anthropic
 * key never leaves the server. Requires a signed-in (anonymous is fine) user.
 */
export const analyzeItemPhoto = onCall(
  { secrets: [ANTHROPIC_API_KEY], region: "us-central1", maxInstances: 10 },
  async (request): Promise<AnalyzeItemResponse> => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Sign in first.");
    }

    const { imageBase64, mediaType = "image/jpeg" } = (request.data ??
      {}) as Partial<AnalyzeItemRequest>;
    if (
      typeof imageBase64 !== "string" ||
      imageBase64.length === 0 ||
      imageBase64.length > MAX_IMAGE_B64_CHARS ||
      !MEDIA_TYPES.includes(mediaType)
    ) {
      throw new HttpsError("invalid-argument", "A valid image is required.");
    }

    const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY.value() });

    let response;
    try {
      response = await client.messages.create({
        model: MODEL,
        max_tokens: 300,
        system: SYSTEM,
        output_config: {
          effort: "low",
          format: { type: "json_schema", schema: SCHEMA },
        },
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image",
                source: {
                  type: "base64",
                  media_type: mediaType,
                  data: imageBase64,
                },
              },
              { type: "text", text: "Identify the item." },
            ],
          },
        ],
      });
    } catch (err) {
      if (err instanceof Anthropic.RateLimitError) {
        throw new HttpsError("resource-exhausted", "Busy, try again shortly.");
      }
      console.error("Anthropic call failed", err);
      throw new HttpsError("internal", "Could not analyze the photo.");
    }

    if (
      response.stop_reason === "refusal" ||
      response.stop_reason === "max_tokens"
    ) {
      throw new HttpsError(
        "failed-precondition",
        "Could not analyze the photo.",
      );
    }

    const text = response.content.find((b) => b.type === "text");
    if (!text || text.type !== "text") {
      throw new HttpsError("internal", "Empty model response.");
    }

    let parsed: Partial<AnalyzeItemResponse>;
    try {
      parsed = JSON.parse(text.text);
    } catch {
      throw new HttpsError("internal", "Malformed model response.");
    }

    return {
      name: String(parsed.name ?? "Unknown item").slice(0, 80),
      size: String(parsed.size ?? "N/A").slice(0, 8),
      quantity: Math.max(
        1,
        Math.min(99, Math.round(Number(parsed.quantity) || 1)),
      ),
      weightLbsEach: Math.max(
        0,
        Math.min(110, Number(parsed.weightLbsEach) || 0),
      ),
    };
  },
);
