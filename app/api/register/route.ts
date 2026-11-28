import { NextResponse } from "next/server";
import { register } from "@/lib/db";
import { ensureTokenHash } from "@/lib/session";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { nickname?: unknown };
  const nickname = typeof body.nickname === "string" ? body.nickname.trim() : "";
  if (!/^[\p{L}\p{N} _.-]{2,20}$/u.test(nickname)) {
    return NextResponse.json(
      { error: "Pick a name with 2-20 letters, numbers, spaces, dots, dashes or underscores." },
      { status: 400 },
    );
  }
  const tokenHash = await ensureTokenHash();
  const player = await register(tokenHash, nickname);
  return NextResponse.json({ player });
}
