/** Segmented fuel gauge: the player's remaining spots for the day. */
export default function Fuel({ left, total }: { left: number; total: number }) {
  const low = left <= Math.ceil(total * 0.2);
  return (
    <div className={low ? "fuel low" : "fuel"} role="img" aria-label={`${left} of ${total} spots left today`}>
      <span className="fuel-end">E</span>
      <span className="fuel-bars">
        {Array.from({ length: total }, (_, i) => (
          <i key={i} className={i < left ? "on" : undefined} />
        ))}
      </span>
      <span className="fuel-end">F</span>
      <svg className="fuel-icon" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
        <path d="M5 20V5.5A1.5 1.5 0 0 1 6.5 4h6A1.5 1.5 0 0 1 14 5.5V20M4 20h11M7 8h5M14 10h2a1.5 1.5 0 0 1 1.5 1.5v4a1 1 0 0 0 2 0V8l-2-2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
