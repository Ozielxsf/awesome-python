import Link from "next/link";
import BuildForm from "@/components/BuildForm";
import { MAX_BUILDS_PER_PLAYER } from "@/lib/config";
import { getMe } from "@/lib/db";
import { currentTokenHash } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "New build · Spotted" };

export default async function NewBuild() {
  const tokenHash = await currentTokenHash();
  const me = tokenHash ? await getMe(tokenHash) : null;

  if (!me) {
    return (
      <section className="empty">
        <p className="legend">New build</p>
        <h1 className="page-title">Ignition first.</h1>
        <p className="lede">Pick a name on the Spot tab, then come back to post your car.</p>
        <Link href="/" className="btn">Pick a handle</Link>
      </section>
    );
  }
  if (me.build_count >= MAX_BUILDS_PER_PLAYER) {
    return (
      <section className="empty">
        <p className="legend">New build</p>
        <h1 className="page-title">Lot full.</h1>
        <p className="lede">You can showcase up to {MAX_BUILDS_PER_PLAYER} builds. Delete one to add another.</p>
        <Link href="/builds" className="btn ghost">Back to builds</Link>
      </section>
    );
  }
  return (
    <section>
      <p className="legend">New build</p>
      <h1 className="page-title">Roll it in.</h1>
      <BuildForm />
    </section>
  );
}
