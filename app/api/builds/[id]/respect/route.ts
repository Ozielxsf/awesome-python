import { NextResponse } from "next/server";
import { DbError, toggleRespect } from "@/lib/db";
import { currentTokenHash } from "@/lib/session";

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const tokenHash = await currentTokenHash();
  if (!tokenHash) return NextResponse.json({ error: "Pick a handle on the Spot tab to give respect." }, { status: 401 });
  if (!/^[0-9a-f-]{36}$/.test(id)) return NextResponse.json({ error: "Build not found." }, { status: 404 });
  try {
    return NextResponse.json(await toggleRespect(tokenHash, id));
  } catch (err) {
    if (err instanceof DbError && err.code === "own_build") {
      return NextResponse.json({ error: "Can't respect your own build. Nice try." }, { status: 400 });
    }
    if (err instanceof DbError && err.code === "not_found") return NextResponse.json({ error: "Build not found." }, { status: 404 });
    if (err instanceof DbError && err.code === "no_player") {
      return NextResponse.json({ error: "Pick a handle on the Spot tab to give respect." }, { status: 401 });
    }
    throw err;
  }
}
