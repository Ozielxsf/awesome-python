import { RARITY_LABEL, type Spot } from "@/lib/rarity";

export default function SpotCard({ spot, compact = false }: { spot: Spot; compact?: boolean }) {
  const subtitle = [spot.year_range, spot.body_style].filter(Boolean).join(" · ");
  return (
    <article className={`card rarity-${spot.rarity}${compact ? " compact" : ""}`}>
      <div className="card-photo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={spot.thumbnail} alt={`${spot.make} ${spot.model}`} />
        <span className="chip">{RARITY_LABEL[spot.rarity]}</span>
      </div>
      <div className="card-body">
        <div className="card-make">{spot.make}</div>
        <h3 className="card-model">{spot.model}</h3>
        {subtitle && <div className="card-sub">{subtitle}</div>}
        <div className="card-points">+{spot.points} pts</div>
        {!compact && spot.fun_fact && <p className="card-fact">{spot.fun_fact}</p>}
        {!compact && spot.confidence !== "high" && (
          <p className="card-note">
            {spot.confidence === "medium" ? "Pretty sure about this one." : "Best guess. Try a clearer shot for a better match."}
          </p>
        )}
      </div>
    </article>
  );
}
