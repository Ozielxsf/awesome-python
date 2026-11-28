import { NextResponse } from "next/server";
import { handleSave } from "@/lib/buildInput";
import { currentTokenHash } from "@/lib/session";

export const maxDuration = 60;

export async function POST(req: Request) {
  const tokenHash = await currentTokenHash();
  if (!tokenHash) return NextResponse.json({ error: "Pick a handle first." }, { status: 401 });
  const body = await req.json().catch(() => null);
  return handleSave(tokenHash, null, body);
}
