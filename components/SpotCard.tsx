import { RARITY_LABEL, type Spot } from "@/lib/rarity";

const MATCH = { high: "Exact", medium: "Likely", low: "Guess" } as const;
const pad = (n: number) => String(n).padStart(3, "0");

export default function SpotCard({ spot, number, compact = false }: { spot: Spot; number?: number; compact?: boolean }) {
  const tier = RARITY_LABEL[spot.rarity];
  const years = spot.year_range.replace(/\s*-\s*/g, "–");

  if (compact) {
    return (
      <article className={`tile tier-${spot.rarity}`}>
        <div className="tile-photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={spot.thumbnail} alt={`${spot.make} ${spot.model}`} loading="lazy" />
        </div>
        <div className="tile-body">
          <div className="mono-row">
            <span>{number ? `No. ${pad(number)}` : spot.make}</span>
            <span className="tier-mark">{tier}</span>
          </div>
          {number && <div className="tile-make">{spot.make}</div>}
          <h3 className="tile-model">{spot.model}</h3>
        </div>
      </article>
    );
  }

  return (
    <article className={`plate tier-${spot.rarity}`}>
      <div className="plate-photo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={spot.thumbnail} alt={`${spot.make} ${spot.model}`} />
        <div className="plate-shade" />
        <div className="plate-head">
          <span>{number ? `No. ${pad(number)}` : "Spotted"}</span>
          <span className="tier-mark">{tier}</span>
        </div>
        <div className="plate-title">
          <div className="plate-make">{spot.make}</div>
          <h2 className="plate-model">{spot.model}</h2>
        </div>
      </div>
      <dl className="specs">
        <div><dt>Years</dt><dd>{years || "—"}</dd></div>
        <div><dt>Body</dt><dd>{spot.body_style || "—"}</dd></div>
        <div><dt>Match</dt><dd>{MATCH[spot.confidence]}</dd></div>
        <div><dt>Points</dt><dd>+{spot.points}</dd></div>
      </dl>
      {spot.fun_fact && <p className="plate-fact">{spot.fun_fact}</p>}
      {spot.confidence === "low" && <p className="plate-note">A cleaner shot sharpens the ID.</p>}
    </article>
  );
}
