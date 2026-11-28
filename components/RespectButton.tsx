"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Seg from "./Seg";

/** Respect, car-culture style: flash your high beams at a build. */
export default function RespectButton({ buildId, count, respected }: { buildId: string; count: number; respected: boolean }) {
  const router = useRouter();
  const [state, setState] = useState({ count, respected });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function toggle() {
    setBusy(true);
    setError("");
    const res = await fetch(`/api/builds/${buildId}/respect`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(data.error ?? "Try again.");
    setState({ count: data.count, respected: data.respected });
    router.refresh(); // keep the Respect gauge above in sync
  }

  return (
    <div className="respect">
      <button type="button" className={state.respected ? "flash on" : "flash"} onClick={toggle} disabled={busy} aria-pressed={state.respected}>
        <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
          <path d="M13 6.5c3.5 0 6 2.4 6 5.5s-2.5 5.5-6 5.5V6.5ZM10 8H4m6 2.7H4m6 2.6H4M10 16H4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="flash-label">{state.respected ? "Respect given" : "Flash respect"}</span>
        <Seg value={String(state.count).padStart(3, "0")} height={20} className="vfd" label={`${state.count} respect`} />
      </button>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
