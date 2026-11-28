import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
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

export const beginAttempt = (tokenHash: string, playerLimit: number, globalLimit: number) =>
  rpc<string>("spotted_begin_attempt", {
    p_token_hash: tokenHash,
    p_player_limit: playerLimit,
    p_global_limit: globalLimit,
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
