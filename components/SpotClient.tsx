"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Fuel from "./Fuel";
import { TIER_RPM } from "./Lamp";
import Seg, { odo } from "./Seg";
import SpotCard from "./SpotCard";
import Tach from "./Tach";
import type { Me, Spot } from "@/lib/rarity";

type State =
  | { kind: "idle" }
  | { kind: "working"; preview: string }
  | { kind: "result"; spot: Spot; number: number }
  | { kind: "notCar"; reason: string; preview: string }
  | { kind: "error"; message: string };

async function loadImage(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

function toJpeg(img: HTMLImageElement, maxSide: number, quality: number): string {
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}

export default function SpotClient({ me, dailyLimit }: { me: Me | null; dailyLimit: number }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<State>({ kind: "idle" });
  const [nickname, setNickname] = useState("");
  const [joinError, setJoinError] = useState("");
  const [joining, setJoining] = useState(false);
  const [left, setLeft] = useState(me ? Math.max(0, dailyLimit - me.attempts_today) : dailyLimit);

  if (!me) {
    return (
      <section className="join">
        <div className="mfd">
          <p className="dot blink">● SYSTEM READY</p>
          <h1 className="hero">Turn the key.</h1>
          <p className="lede">Spot rare cars in the wild. The AI reads the make and model, grades how rare it is, and logs it to your garage. Post your own build. Climb the ranks.</p>
        </div>
        <form
          className="ignition"
          onSubmit={async (e) => {
            e.preventDefault();
            setJoining(true);
            setJoinError("");
            const res = await fetch("/api/register", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ nickname }),
            });
            const data = await res.json().catch(() => ({}));
            setJoining(false);
            if (!res.ok) return setJoinError(data.error ?? "Something went wrong.");
            router.refresh();
          }}
        >
          <label htmlFor="nick" className="legend">Driver</label>
          <div className="lcd-input">
            <input id="nick" value={nickname} onChange={(e) => setNickname(e.target.value.toUpperCase())} maxLength={20} placeholder="HANDLE" autoComplete="nickname" autoCapitalize="characters" spellCheck={false} required />
          </div>
          {joinError && <p className="error" role="alert">{joinError}</p>}
          <button className="btn" disabled={joining}>{joining ? "Cranking…" : "Ignition"}</button>
        </form>
      </section>
    );
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    try {
      const img = await loadImage(file);
      const full = toJpeg(img, 1280, 0.85);
      const thumbnail = toJpeg(img, 480, 0.72);
      setState({ kind: "working", preview: thumbnail });
      const res = await fetch("/api/identify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: full.split(",")[1], thumbnail }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok || res.status === 502) setLeft((n) => Math.max(0, n - 1));
      if (!res.ok) return setState({ kind: "error", message: data.error ?? "Something went wrong. Try again." });
      if (data.notCar) return setState({ kind: "notCar", reason: data.reason, preview: thumbnail });
      setState({ kind: "result", spot: data.spot, number: (me?.spot_count ?? 0) + 1 });
      router.refresh();
    } catch {
      setState({ kind: "error", message: "Couldn't open that photo. Try another one." });
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const shoot = () => fileRef.current?.click();
  const tachMode = state.kind === "working" ? "rev" : state.kind === "result" ? "hold" : "idle";
  const tachTarget = state.kind === "result" ? TIER_RPM[state.spot.rarity] : 1;

  return (
    <section className="spot">
      <div className="cluster">
        <Tach mode={tachMode} target={tachTarget}>
          <span className="legend">ODO · PTS</span>
          <Seg value={odo(me.points, 6)} height={34} className="vfd" label={`${me.points} points`} />
          <span className="dot driver">{me.nickname}</span>
        </Tach>
        <div className="cluster-row">
          <div className="readout">
            <span className="legend">Trip · Cars</span>
            <Seg value={odo(me.spot_count, 3)} height={22} className="vfd" label={`${me.spot_count} cars`} />
          </div>
          <div className="readout">
            <span className="legend">Fuel · Spots today</span>
            <Fuel left={left} total={dailyLimit} />
          </div>
        </div>
      </div>

      <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onFile(e.target.files?.[0])} />

      {(state.kind === "idle" || state.kind === "working") && (
        <div className="start-wrap">
          <button className={state.kind === "working" ? "start running" : "start"} onClick={shoot} disabled={left === 0 || state.kind === "working"} aria-label="Open camera to spot a car">
            <span className="start-ring" aria-hidden="true" />
            <span className="start-face">
              <span className="start-word">{state.kind === "working" ? "SCAN" : "SPOT"}</span>
              <span className="start-sub">{state.kind === "working" ? "in progress" : "push start"}</span>
            </span>
          </button>
          <p className="dot status" role="status">
            {state.kind === "working" ? <span className="blink">IDENTIFYING VEHICLE…</span> : left === 0 ? "OUT OF FUEL · REFILLS WITHIN 24H" : "PUSH TO OPEN CAMERA"}
          </p>
        </div>
      )}

      {state.kind === "result" && (
        <div className="result">
          <SpotCard spot={state.spot} number={state.number} />
          <button className="btn" onClick={shoot} disabled={left === 0}>Spot another</button>
        </div>
      )}

      {state.kind === "notCar" && (
        <div className="result">
          <div className="mfd warn">
            <p className="dot">⚠ NO VEHICLE DETECTED</p>
            <p className="mfd-text">{state.reason}</p>
          </div>
          <button className="btn" onClick={shoot} disabled={left === 0}>Try again</button>
        </div>
      )}

      {state.kind === "error" && (
        <div className="result">
          <div className="mfd warn">
            <p className="dot">⚠ CHECK SYSTEM</p>
            <p className="mfd-text">{state.message}</p>
          </div>
          <button className="btn ghost" onClick={() => setState({ kind: "idle" })}>Back</button>
        </div>
      )}
    </section>
  );
}
