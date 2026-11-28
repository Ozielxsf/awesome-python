import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Build, BuildSummary, Mod } from "./builds";
import type { LeaderRow, Me, Spot } from "./rarity";

let client: SupabaseClient | null = null;

function db(): SupabaseClient {
  if (!client) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) throw new Error("SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY are not set");
    client = createClient(url, key, { auth: { persistSession: false } });
  }
  return client;
}

function serverKey(): string {
  const key = process.env.SPOTTED_SERVER_KEY;
  if (!key) throw new Error("SPOTTED_SERVER_KEY is not set");
  return key;
}

export class DbError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await db().rpc(fn, { p_key: serverKey(), ...args });
  if (error) throw new DbError(error.message);
  return data as T;
}

export const getMe = (tokenHash: string) => rpc<Me | null>("spotted_me", { p_token_hash: tokenHash });

export const register = (tokenHash: string, nickname: string) =>
  rpc<{ id: string; nickname: string }>("spotted_register", {
    p_token_hash: tokenHash,
    p_nickname: nickname,
  });

export const beginAttempt = (
  tokenHash: string,
  playerLimit: number,
  globalLimit: number,
  kind: "spot" | "build" = "spot",
) =>
  rpc<string>("spotted_begin_attempt", {
    p_token_hash: tokenHash,
    p_player_limit: playerLimit,
    p_global_limit: globalLimit,
    p_kind: kind,
  });

export const addSpot = (
  tokenHash: string,
  attemptId: string,
  s: Omit<Spot, "id" | "created_at">,
) =>
  rpc<Spot>("spotted_add_spot", {
    p_token_hash: tokenHash,
    p_attempt_id: attemptId,
    p_make: s.make,
    p_model: s.model,
    p_year_range: s.year_range,
    p_body_style: s.body_style,
    p_rarity: s.rarity,
    p_points: s.points,
    p_confidence: s.confidence,
    p_fun_fact: s.fun_fact,
    p_thumbnail: s.thumbnail,
  });

export const listSpots = (tokenHash: string) =>
  rpc<Spot[]>("spotted_list_spots", { p_token_hash: tokenHash });

export const leaderboard = () => rpc<LeaderRow[]>("spotted_leaderboard", {});

export type BuildInput = {
  title: string;
  year: number | null;
  make: string;
  model: string;
  power: string;
  story: string;
  mods: Mod[];
  cover_thumb: string;
  photos: ({ id: string } | { data: string })[];
};

export const saveBuild = (tokenHash: string, buildId: string | null, maxBuilds: number, b: BuildInput) =>
  rpc<string>("spotted_save_build", {
    p_token_hash: tokenHash,
    p_build_id: buildId,
    p_max_builds: maxBuilds,
    p_title: b.title,
    p_year: b.year,
    p_make: b.make,
    p_model: b.model,
    p_power: b.power,
    p_story: b.story,
    p_mods: b.mods,
    p_cover_thumb: b.cover_thumb,
    p_photos: b.photos,
  });

export const deleteBuild = (tokenHash: string, buildId: string) =>
  rpc<boolean>("spotted_delete_build", { p_token_hash: tokenHash, p_build_id: buildId });

export const listBuilds = (tokenHash: string | null) =>
  rpc<BuildSummary[]>("spotted_list_builds", { p_token_hash: tokenHash ?? "" });

export const getBuild = (tokenHash: string | null, buildId: string) =>
  rpc<Build | null>("spotted_get_build", { p_token_hash: tokenHash ?? "", p_build_id: buildId });

export const toggleRespect = (tokenHash: string, buildId: string) =>
  rpc<{ respected: boolean; count: number }>("spotted_toggle_respect", {
    p_token_hash: tokenHash,
    p_build_id: buildId,
  });
