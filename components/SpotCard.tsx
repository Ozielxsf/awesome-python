import Lamp from "./Lamp";
import Seg, { odo } from "./Seg";
import type { Spot } from "@/lib/rarity";

const MATCH = { high: "EXACT", medium: "LIKELY", low: "GUESS" } as const;

export default function SpotCard({ spot, number, compact = false }: { spot: Spot; number?: number; compact?: boolean }) {
  const years = spot.year_range.replace(/\s*-\s*/g, "–");

  if (compact) {
    return (
      <article className={`tile tier-${spot.rarity}`}>
        <div className="tile-photo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={spot.thumbnail} alt={`${spot.make} ${spot.model}`} loading="lazy" />
          <Lamp rarity={spot.rarity} label={false} />
        </div>
        <div className="tile-body">
          {number && <Seg value={odo(number, 3)} height={13} className="vfd dim-seg" label={`Number ${number}`} />}
          <div className="tile-make">{spot.make}</div>
          <h3 className="tile-model">{spot.model}</h3>
        </div>
      </article>
    );
  }

  return (
    <article className={`readout-card tier-${spot.rarity}`}>
      <header className="rc-head">
        <span className="dot">{number ? `LOG ${odo(number, 3)}` : "LOGGED"}</span>
        <Lamp rarity={spot.rarity} />
      </header>
      <div className="rc-photo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={spot.thumbnail} alt={`${spot.make} ${spot.model}`} />
      </div>
      <div className="rc-body">
        <div className="rc-make">{spot.make}</div>
        <h2 className="rc-model">{spot.model}</h2>
        <dl className="rc-specs">
          <div><dt>Year</dt><dd className="dot">{years || "—"}</dd></div>
          <div><dt>Body</dt><dd className="dot">{spot.body_style || "—"}</dd></div>
          <div><dt>Match</dt><dd className="dot">{MATCH[spot.confidence]}</dd></div>
        </dl>
        <div className="rc-points">
          <span className="legend">Points</span>
          <span className="plus" aria-hidden="true">+</span>
          <Seg value={String(spot.points)} height={30} className="vfd tier-seg" label={`plus ${spot.points} points`} />
        </div>
        {spot.fun_fact && <p className="rc-fact dot">{spot.fun_fact}</p>}
      </div>
    </article>
  );
}
