import Link from "next/link";
import Lamp from "@/components/Lamp";
import Seg from "@/components/Seg";
import SpotCard from "@/components/SpotCard";
import { listSpots } from "@/lib/db";
import { RARITIES } from "@/lib/rarity";
import { currentTokenHash } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata = { title: "Garage · Spotted" };

export default async function Garage() {
  const tokenHash = await currentTokenHash();
  const spots = tokenHash ? await listSpots(tokenHash) : [];

  if (spots.length === 0) {
    return (
      <section className="empty">
        <p className="legend">Garage</p>
        <h1 className="page-title">Empty bay.</h1>
        <p className="lede">Every car you spot gets logged here, numbered in the order you found it.</p>
        <Link href="/" className="btn">Spot your first car</Link>
      </section>
    );
  }

  const counts = RARITIES.map((r) => ({ r, n: spots.filter((s) => s.rarity === r).length }));

  return (
    <section>
      <p className="legend">Garage</p>
      <h1 className="page-title">{spots.length} logged.</h1>
      <div className="lamp-panel" aria-label="Cars by tier">
        {counts.map(({ r, n }) => (
          <div key={r} className="lamp-cell">
            <Lamp rarity={r} lit={n > 0} />
            <Seg value={String(n).padStart(2, "0")} height={18} className={n > 0 ? "vfd" : "vfd dim-seg"} />
          </div>
        ))}
      </div>
      <div className="grid">
        {spots.map((s, i) => <SpotCard key={s.id} spot={s} number={spots.length - i} compact />)}
      </div>
    </section>
  );
}
