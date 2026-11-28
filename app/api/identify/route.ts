import { NextResponse } from "next/server";
import { DAILY_LIMIT, GLOBAL_DAILY_LIMIT } from "@/lib/config";
import { addSpot, beginAttempt, DbError } from "@/lib/db";
import { aiConfigured, identifyCar, IdentifyError } from "@/lib/identify";
import { RARITY_POINTS } from "@/lib/rarity";
import { currentTokenHash } from "@/lib/session";

export const maxDuration = 60;

const MAX_IMAGE_CHARS = 3_000_000; // ~2.2 MB JPEG once decoded
const MAX_THUMB_CHARS = 250_000;

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  const tokenHash = await currentTokenHash();
  if (!tokenHash) return fail("Pick a nickname first.", 401);

  const body = (await req.json().catch(() => null)) as { image?: unknown; thumbnail?: unknown } | null;
  const image = typeof body?.image === "string" ? body.image : "";
  const thumbnail = typeof body?.thumbnail === "string" ? body.thumbnail : "";
  if (!image || image.length > MAX_IMAGE_CHARS || !/^[A-Za-z0-9+/=]+$/.test(image)) {
    return fail("That photo couldn't be read. Try again.", 400);
  }
  if (!thumbnail.startsWith("data:image/jpeg;base64,") || thumbnail.length > MAX_THUMB_CHARS) {
    return fail("That photo couldn't be read. Try again.", 400);
  }

  if (!aiConfigured()) return fail("Spotted's AI isn't set up yet. Check back soon!", 503);

  let attemptId: string;
  try {
    attemptId = await beginAttempt(tokenHash, DAILY_LIMIT, GLOBAL_DAILY_LIMIT);
  } catch (err) {
    if (err instanceof DbError && err.code === "player_limit") {
      return fail(`You've used all ${DAILY_LIMIT} spots for the last 24 hours. Come back later!`, 429);
    }
    if (err instanceof DbError && err.code === "global_limit") {
      return fail("Spotted is at capacity for today. Try again tomorrow.", 429);
    }
    if (err instanceof DbError && err.code === "no_player") return fail("Pick a nickname first.", 401);
    throw err;
  }

  let result;
  try {
    result = await identifyCar(image);
  } catch (err) {
    if (err instanceof IdentifyError) return fail(err.message, 502);
    throw err;
  }

  if (!result.is_car) {
    return NextResponse.json({ notCar: true, reason: result.reason });
  }

  const spot = await addSpot(tokenHash, attemptId, {
    make: result.make,
    model: result.model,
    year_range: result.year_range,
    body_style: result.body_style,
    rarity: result.rarity,
    points: RARITY_POINTS[result.rarity],
    confidence: result.confidence,
    fun_fact: result.fun_fact,
    thumbnail,
  });
  return NextResponse.json({ spot });
}
