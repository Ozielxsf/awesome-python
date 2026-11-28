import Link from "next/link";
import SpotCard from "@/components/SpotCard";
import { listSpots } from "@/lib/db";
import { RARITIES, RARITY_LABEL } from "@/lib/rarity";
import { currentTokenHash } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Garage · Spotted" };

export default async function Garage() {
  const tokenHash = await currentTokenHash();
  const spots = tokenHash ? await listSpots(tokenHash) : [];

  if (spots.length === 0) {
    return (
      <section className="empty">
        <h1 className="page-title">Your garage</h1>
        <p className="lede">Nothing parked here yet. Every car you spot shows up here.</p>
        <Link href="/" className="btn primary">Spot your first car</Link>
      </section>
    );
  }

  const counts = RARITIES.map((r) => ({ r, n: spots.filter((s) => s.rarity === r).length })).filter((c) => c.n > 0);

  return (
    <section>
      <h1 className="page-title">Your garage</h1>
      <div className="tally">
        {counts.map(({ r, n }) => (
          <span key={r} className={`tally-item rarity-${r}`}>{n} {RARITY_LABEL[r]}</span>
        ))}
      </div>
      <div className="grid">
        {spots.map((s) => <SpotCard key={s.id} spot={s} compact />)}
      </div>
    </section>
  );
}
