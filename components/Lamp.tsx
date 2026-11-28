import { RARITY_LABEL, type Rarity } from "@/lib/rarity";

/** Dash indicator glyphs, one per tier. Colors come from CSS (.lamp.tier-*). */
const GLYPH: Record<Rarity, React.ReactNode> = {
  // Car silhouette
  common: <path d="M4 15h16M6 15l1.6-4.2a2 2 0 0 1 1.9-1.3h5a2 2 0 0 1 1.9 1.3L18 15m-12 0v2.5m12-2.5v2.5M7.5 13h0m9 0h0" />,
  // Turbo spiral
  uncommon: <path d="M12 12m-1.2 0a1.2 1.2 0 1 0 2.4 0a2.6 2.6 0 1 0 -5.2 0a4 4 0 1 0 8 0a5.4 5.4 0 1 0 -10.8 0" />,
  // High beam
  rare: <path d="M13 6.5c3.5 0 6 2.4 6 5.5s-2.5 5.5-6 5.5V6.5ZM10 8H4m6 2.7H4m6 2.6H4M10 16H4" />,
  // Diamond
  epic: <path d="M12 4.5 19 11l-7 8.5L5 11l7-6.5ZM5 11h14M9.5 11 12 19.5 14.5 11 12 4.5 9.5 11" />,
  // Crown
  legendary: <path d="M4.5 17.5h15M5 15.5 4 7.5l4.5 3.5L12 5l3.5 6 4.5-3.5-1 8H5Z" />,
};

export default function Lamp({ rarity, lit = true, label = true }: { rarity: Rarity; lit?: boolean; label?: boolean }) {
  return (
    <span className={`lamp tier-${rarity}${lit ? " lit" : ""}`}>
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          {GLYPH[rarity]}
        </g>
      </svg>
      {label && <span className="lamp-label">{RARITY_LABEL[rarity]}</span>}
    </span>
  );
}

/** How hard the tach revs for each tier. Grail hits redline. */
export const TIER_RPM: Record<Rarity, number> = {
  common: 3,
  uncommon: 4.8,
  rare: 6.4,
  epic: 7.8,
  legendary: 8.9,
};
