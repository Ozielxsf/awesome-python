import "server-only";
import { NextResponse } from "next/server";
import { BUILD_DAILY_LIMIT, GLOBAL_DAILY_LIMIT, MAX_BUILDS_PER_PLAYER } from "./config";
import { beginAttempt, DbError, saveBuild, type BuildInput } from "./db";
import { LIMITS, MOD_CATEGORIES, type Mod, type ModCategory } from "./builds";
import { aiConfigured, IdentifyError, reviewBuildPhotos } from "./identify";

const JPEG_PREFIX = "data:image/jpeg;base64,";
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export class InputError extends Error {}

/** Validates the JSON body for creating or editing a build. Throws InputError with a user-facing message. */
export function parseBuildBody(body: unknown): BuildInput {
  const b = (body ?? {}) as Record<string, unknown>;
  const title = str(b.title, LIMITS.title);
  const make = str(b.make, LIMITS.make);
  const model = str(b.model, LIMITS.model);
  if (!title) throw new InputError("Give your build a name.");
  if (!make || !model) throw new InputError("Add the make and model.");

  let year: number | null = null;
  if (b.year !== null && b.year !== undefined && b.year !== "") {
    const y = Number(b.year);
    if (!Number.isInteger(y) || y < 1886 || y > new Date().getFullYear() + 2) throw new InputError("That year doesn't look right.");
    year = y;
  }

  const rawMods = Array.isArray(b.mods) ? b.mods : [];
  if (rawMods.length > LIMITS.mods) throw new InputError(`Up to ${LIMITS.mods} mods per build.`);
  const mods: Mod[] = [];
  for (const m of rawMods as Record<string, unknown>[]) {
    const part = str(m?.part, LIMITS.part);
    if (!part) continue;
    const category = MOD_CATEGORIES.includes(m?.category as ModCategory) ? (m.category as ModCategory) : "Other";
    mods.push({ category, part, note: str(m?.note, LIMITS.note) });
  }

  const rawPhotos = Array.isArray(b.photos) ? b.photos : [];
  if (rawPhotos.length < 1) throw new InputError("Add at least one photo.");
  if (rawPhotos.length > LIMITS.photos) throw new InputError(`Up to ${LIMITS.photos} photos per build.`);
  const photos: BuildInput["photos"] = rawPhotos.map((p: Record<string, unknown>) => {
    if (typeof p?.id === "string" && /^[0-9a-f-]{36}$/.test(p.id)) return { id: p.id };
    if (typeof p?.data === "string" && p.data.startsWith(JPEG_PREFIX) && p.data.length < 600_000) return { data: p.data };
    throw new InputError("One of the photos couldn't be read. Try adding it again.");
  });

  const cover_thumb = typeof b.cover_thumb === "string" ? b.cover_thumb : "";
  if (!cover_thumb.startsWith(JPEG_PREFIX) || cover_thumb.length > 240_000) throw new InputError("The cover photo couldn't be read.");

  return {
    title, year, make, model,
    power: str(b.power, LIMITS.power),
    story: str(b.story, LIMITS.story),
    mods, cover_thumb, photos,
  };
}

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Shared create/update flow: validate, screen any new photos with AI, then save. */
export async function handleSave(tokenHash: string, buildId: string | null, body: unknown) {
  let input: BuildInput;
  try {
    input = parseBuildBody(body);
  } catch (err) {
    if (err instanceof InputError) return fail(err.message, 400);
    throw err;
  }

  const newPhotos = input.photos.flatMap((p) => ("data" in p ? [p.data.slice(JPEG_PREFIX.length)] : []));
  if (newPhotos.length > 0) {
    if (!aiConfigured()) return fail("Photo review isn't set up yet. Check back soon!", 503);
    try {
      await beginAttempt(tokenHash, BUILD_DAILY_LIMIT, GLOBAL_DAILY_LIMIT, "build");
    } catch (err) {
      if (err instanceof DbError && err.code === "player_limit") {
        return fail(`You can post new photos ${BUILD_DAILY_LIMIT} times a day. Text edits are always free.`, 429);
      }
      if (err instanceof DbError && err.code === "global_limit") return fail("Spotted is at capacity for today. Try again tomorrow.", 429);
      if (err instanceof DbError && err.code === "no_player") return fail("Pick a handle first.", 401);
      throw err;
    }
    try {
      const review = await reviewBuildPhotos(newPhotos);
      if (!review.approved) return fail(review.reason || "One of those photos can't be posted.", 422);
    } catch (err) {
      if (err instanceof IdentifyError) return fail(err.message, 502);
      throw err;
    }
  }

  try {
    const id = await saveBuild(tokenHash, buildId, MAX_BUILDS_PER_PLAYER, input);
    return NextResponse.json({ id });
  } catch (err) {
    if (err instanceof DbError && err.code === "build_limit") {
      return fail(`You can showcase up to ${MAX_BUILDS_PER_PLAYER} builds. Delete one to add another.`, 409);
    }
    if (err instanceof DbError && err.code === "not_owner") return fail("You can only edit your own builds.", 403);
    if (err instanceof DbError && err.code === "no_player") return fail("Pick a handle first.", 401);
    throw err;
  }
}
