import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE = "spotted_token";

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** Hash of this device's player token, or null if the device hasn't joined yet. */
export async function currentTokenHash(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  return token && /^[a-f0-9]{64}$/.test(token) ? hash(token) : null;
}

/** Returns the existing token hash, or creates a new token cookie. */
export async function ensureTokenHash(): Promise<string> {
  const existing = await currentTokenHash();
  if (existing) return existing;
  const token = randomBytes(32).toString("hex");
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365 * 2,
  });
  return hash(token);
}
