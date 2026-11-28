import Link from "next/link";
import SpotCard from "@/components/SpotCard";
import { listSpots } from "@/lib/db";
import { RARITIES, RARITY_LABEL } from "@/lib/rarity";
import { currentTokenHash } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Collection · Spotted" };

export default async function Garage() {
  const tokenHash = await currentTokenHash();
  const spots = tokenHash ? await listSpots(tokenHash) : [];

  if (spots.length === 0) {
    return (
      <section className="empty">
        <p className="eyebrow">The collection</p>
        <h1 className="page-title">An empty <em>garage.</em></h1>
        <p className="lede">Every car you spot is filed here, numbered in the order you found it.</p>
        <Link href="/" className="btn">Spot your first car</Link>
      </section>
    );
  }

  const counts = RARITIES.map((r) => ({ r, n: spots.filter((s) => s.rarity === r).length })).filter((c) => c.n > 0);

  return (
    <section>
      <p className="eyebrow">The collection</p>
      <h1 className="page-title">{spots.length} {spots.length === 1 ? "car" : "cars"}, <em>catalogued.</em></h1>
      <dl className="tally">
        {counts.map(({ r, n }) => (
          <div key={r} className={`tier-${r}`}><dt>{RARITY_LABEL[r]}</dt><dd>{n}</dd></div>
        ))}
      </dl>
      <div className="grid">
        {spots.map((s, i) => <SpotCard key={s.id} spot={s} number={spots.length - i} compact />)}
      </div>
    </section>
  );
}
