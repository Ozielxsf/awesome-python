import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { MOCK_AI, MODEL } from "./config";
import { RARITIES, type Rarity } from "./rarity";

export type Identification =
  | {
      is_car: true;
      make: string;
      model: string;
      year_range: string;
      body_style: string;
      rarity: Rarity;
      confidence: "high" | "medium" | "low";
      fun_fact: string;
    }
  | { is_car: false; reason: string };

const SCHEMA = {
  type: "object",
  properties: {
    is_car: { type: "boolean" },
    make: { type: "string" },
    model: { type: "string" },
    year_range: { type: "string" },
    body_style: { type: "string" },
    rarity: { type: "string", enum: [...RARITIES] },
    confidence: { type: "string", enum: ["high", "medium", "low"] },
    fun_fact: { type: "string" },
    reason_if_not_car: { type: "string" },
  },
  required: [
    "is_car",
    "make",
    "model",
    "year_range",
    "body_style",
    "rarity",
    "confidence",
    "fun_fact",
    "reason_if_not_car",
  ],
  additionalProperties: false,
};

const SYSTEM = `You identify cars in photos for Spotted, a car-spotting collection game.

Identify the main vehicle in the photo: make, model, the most likely year range (for example "2018-2023"), and body style (for example "Coupe", "SUV", "Pickup"). Include the trim in the model only when visible details support it (badges, wheels, aero, exhaust). If you can't narrow it down, give the generation's year range and set confidence to "low" or "medium".

Rarity is how unusual it is to see this car on an ordinary US road:
- common: everyday cars (Camry, Civic, F-150, RAV4, Model 3)
- uncommon: enthusiast or premium trims and older survivors (Mustang GT, M340i, Wrangler Rubicon, WRX, Miata)
- rare: low-volume performance or luxury cars, clean classics (911, Corvette Z06, GT-R, G-Wagon, '69 Camaro)
- epic: exotics and rare collector cars (Ferrari, Lamborghini, McLaren, Rolls-Royce, Ford GT, 300SL)
- legendary: hypercars and cars with only a handful made (Bugatti, Pagani, Koenigsegg, LaFerrari, McLaren F1)

Set is_car to false when there is no real vehicle in the photo, or when it is a photo of a screen, a printed picture, a poster, a toy, or a scale model. Spotting has to happen in real life. When is_car is false, fill the other text fields with empty strings, pick "common" and "low", and explain briefly in reason_if_not_car. When is_car is true, leave reason_if_not_car empty.

fun_fact: one short, accurate, interesting sentence about this model. Never mention, read, or transcribe license plates, and never describe people in the photo.`;

let client: Anthropic | null = null;

/** True when the server has an Anthropic API key (or mock mode is on). */
export const aiConfigured = () => MOCK_AI || Boolean(process.env.ANTHROPIC_API_KEY);

/** Only the current top-tier models accept server-side refusal fallbacks. */
const supportsFallbacks = /^claude-(opus-5-5|fable-5|sonnet-5-5)/.test(MODEL);

export class IdentifyError extends Error {}

export async function identifyCar(imageBase64: string): Promise<Identification> {
  if (MOCK_AI) return mockIdentify();
  if (!aiConfigured()) throw new IdentifyError("The AI isn't set up yet (missing API key).");
  client ??= new Anthropic();

  const params = {
    model: MODEL,
    max_tokens: 4000,
    output_config: {
      effort: "low" as const,
      format: { type: "json_schema" as const, schema: SCHEMA },
    },
    system: SYSTEM,
    messages: [
      {
        role: "user" as const,
        content: [
          {
            type: "image" as const,
            source: { type: "base64" as const, media_type: "image/jpeg" as const, data: imageBase64 },
          },
          { type: "text" as const, text: "Identify the car in this photo." },
        ],
      },
    ],
  };

  let stopReason: string | null;
  let text: string | undefined;
  try {
    if (supportsFallbacks) {
      const res = await client.beta.messages.create({
        ...params,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
      });
      stopReason = res.stop_reason;
      text = res.content.find((b) => b.type === "text")?.text;
    } else {
      const res = await client.messages.create(params);
      stopReason = res.stop_reason;
      text = res.content.find((b) => b.type === "text")?.text;
    }
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) {
      throw new IdentifyError("The AI isn't set up yet (missing or invalid API key).");
    }
    if (err instanceof Anthropic.RateLimitError) {
      throw new IdentifyError("Too many spots right now. Try again in a minute.");
    }
    if (err instanceof Anthropic.APIError) {
      console.error("Claude API error", err.status, err.message);
      throw new IdentifyError("The AI had a hiccup. Try again.");
    }
    throw err;
  }

  if (stopReason === "refusal" || !text) {
    throw new IdentifyError("Couldn't identify this one. Try a different photo.");
  }
  return parse(text);
}

function parse(text: string): Identification {
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new IdentifyError("Couldn't read the AI's answer. Try again.");
  }
  if (raw.is_car !== true) {
    return {
      is_car: false,
      reason: String(raw.reason_if_not_car || "No real car found in this photo."),
    };
  }
  const rarity = RARITIES.includes(raw.rarity as Rarity) ? (raw.rarity as Rarity) : "common";
  const confidence = ["high", "medium", "low"].includes(raw.confidence as string)
    ? (raw.confidence as "high" | "medium" | "low")
    : "low";
  const make = String(raw.make ?? "").trim();
  const model = String(raw.model ?? "").trim();
  if (!make || !model) throw new IdentifyError("Couldn't tell what car that is. Try a closer shot.");
  return {
    is_car: true,
    make,
    model,
    year_range: String(raw.year_range ?? "").trim(),
    body_style: String(raw.body_style ?? "").trim(),
    rarity,
    confidence,
    fun_fact: String(raw.fun_fact ?? "").trim(),
  };
}

function mockIdentify(): Identification {
  const cars: Identification[] = [
    { is_car: true, make: "Ford", model: "Mustang GT", year_range: "2018-2023", body_style: "Coupe", rarity: "uncommon", confidence: "high", fun_fact: "The Mustang created the pony car class when it debuted in 1964." },
    { is_car: true, make: "Toyota", model: "Camry", year_range: "2018-2024", body_style: "Sedan", rarity: "common", confidence: "high", fun_fact: "The Camry was America's best-selling car for most of two decades." },
    { is_car: true, make: "Porsche", model: "911 GT3", year_range: "2022-2024", body_style: "Coupe", rarity: "rare", confidence: "medium", fun_fact: "The GT3's flat-six revs to 9,000 rpm." },
    { is_car: true, make: "Lamborghini", model: "Huracán EVO", year_range: "2019-2023", body_style: "Coupe", rarity: "epic", confidence: "high", fun_fact: "Huracán is named after a fighting bull from 1879." },
  ];
  return cars[Math.floor(Math.random() * cars.length)];
}
