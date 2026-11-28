function intEnv(name: string, fallback: number): number {
  const n = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export const DAILY_LIMIT = intEnv("SPOTTED_DAILY_LIMIT", 10);
export const GLOBAL_DAILY_LIMIT = intEnv("SPOTTED_GLOBAL_DAILY_LIMIT", 500);
export const BUILD_DAILY_LIMIT = intEnv("SPOTTED_BUILD_DAILY_LIMIT", 5);
export const MAX_BUILDS_PER_PLAYER = intEnv("SPOTTED_MAX_BUILDS", 3);
export const MODEL = process.env.SPOTTED_MODEL || "claude-opus-5-5";
// Fake AI results are only ever allowed in local development.
export const MOCK_AI =
  process.env.NODE_ENV === "development" && process.env.SPOTTED_MOCK_AI === "1";
