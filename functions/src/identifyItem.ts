import Anthropic from "@anthropic-ai/sdk";
import { defineSecret } from "firebase-functions/params";
import { HttpsError, onCall } from "firebase-functions/v2/https";

const ANTHROPIC_KEY = defineSecret("ANTHROPIC_API_KEY");

export const identifyItem = onCall(
  { secrets: [ANTHROPIC_KEY] },
  async (req) => {
    if (!req.auth) throw new HttpsError("unauthenticated", "Sign in first.");

    const { imageBase64 } = (req.data ?? {}) as { imageBase64?: string };
    // The app downsizes to ~768px first, so real payloads are far below this cap.
    if (
      typeof imageBase64 !== "string" ||
      imageBase64.length === 0 ||
      imageBase64.length > 8_000_000
    ) {
      throw new HttpsError("invalid-argument", "A valid image is required.");
    }

    const client = new Anthropic({ apiKey: ANTHROPIC_KEY.value() });

    const res = await client.messages.create({
      model: "claude-haiku-5-5",
      max_tokens: 500,
      tools: [
        {
          name: "item",
          description: "Packing item identified in the photo",
          input_schema: {
            type: "object",
            properties: {
              name: { type: "string", description: "Item name, at most 5 words" },
              category: {
                type: "string",
                enum: [
                  "clothes",
                  "shoes",
                  "toiletries",
                  "electronics",
                  "documents",
                  "other",
                ],
              },
              quantity: { type: "integer" },
              weightLbsEach: {
                type: "number",
                description: "Typical weight in lbs",
              },
              laptop: { type: "boolean" },
              liquid: {
                type: "boolean",
                description: "Liquid/gel subject to airport rules",
              },
            },
            required: [
              "name",
              "category",
              "quantity",
              "weightLbsEach",
              "laptop",
              "liquid",
            ],
          },
        },
      ],
      tool_choice: { type: "tool", name: "item" },
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: {
                type: "base64",
                media_type: "image/jpeg",
                data: imageBase64,
              },
            },
            {
              type: "text",
              text: "Identify the single main item to pack. Estimate its typical weight. Name it in 5 words or fewer.",
            },
          ],
        },
      ],
    });

    const out = res.content.find((b) => b.type === "tool_use");
    if (!out || out.type !== "tool_use")
      throw new HttpsError("internal", "No result");
    // Models can ignore schema hints, so enforce the 5-word limit here too.
    const result = out.input as { name?: unknown } & Record<string, unknown>;
    const name = String(result.name ?? "").trim().split(/\s+/).slice(0, 5).join(" ");
    return { ...result, name: name || "Unknown item" }; // { name, category, quantity, weightLbsEach, laptop, liquid }
  },
);
