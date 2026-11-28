import { NextResponse } from "next/server";
import { handleSave } from "@/lib/buildInput";
import { deleteBuild } from "@/lib/db";
import { currentTokenHash } from "@/lib/session";

export const maxDuration = 60;

const isUuid = (s: string) => /^[0-9a-f-]{36}$/.test(s);

export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const tokenHash = await currentTokenHash();
  if (!tokenHash) return NextResponse.json({ error: "Pick a handle first." }, { status: 401 });
  if (!isUuid(id)) return NextResponse.json({ error: "Build not found." }, { status: 404 });
  const body = await req.json().catch(() => null);
  return handleSave(tokenHash, id, body);
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const tokenHash = await currentTokenHash();
  if (!tokenHash || !isUuid(id)) return NextResponse.json({ error: "Build not found." }, { status: 404 });
  const deleted = await deleteBuild(tokenHash, id);
  if (!deleted) return NextResponse.json({ error: "You can only delete your own builds." }, { status: 403 });
  return NextResponse.json({ ok: true });
}
