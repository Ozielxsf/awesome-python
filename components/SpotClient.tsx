"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import SpotCard from "./SpotCard";
import type { Me, Spot } from "@/lib/rarity";

type State =
  | { kind: "idle" }
  | { kind: "working"; preview: string }
  | { kind: "result"; spot: Spot }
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
        <h1 className="hero">Every car you see is a collectible.</h1>
        <p className="lede">Snap a photo of a car in the wild. Spotted names it, rates how rare it is, and adds it to your garage.</p>
        <form
          className="join-form"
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
          <label htmlFor="nick">Pick a spotter name</label>
          <input id="nick" value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={20} placeholder="e.g. TurboTina" autoComplete="nickname" required />
          {joinError && <p className="error" role="alert">{joinError}</p>}
          <button className="btn primary" disabled={joining}>{joining ? "Joining…" : "Start spotting"}</button>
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
      setState({ kind: "result", spot: data.spot });
      router.refresh();
    } catch {
      setState({ kind: "error", message: "Couldn't open that photo. Try another one." });
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const shoot = () => fileRef.current?.click();

  return (
    <section className="spot">
      <div className="stats">
        <div><span className="stat-num">{me.points.toLocaleString()}</span><span className="stat-label">points</span></div>
        <div><span className="stat-num">{me.spot_count}</span><span className="stat-label">spotted</span></div>
        <div><span className="stat-num">{left}</span><span className="stat-label">left today</span></div>
      </div>

      <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onFile(e.target.files?.[0])} />

      {state.kind === "idle" && (
        <div className="shutter-wrap">
          <button className="shutter" onClick={shoot} disabled={left === 0} aria-label="Spot a car">
            <span />
          </button>
          <p className="hint">{left === 0 ? "You're out of spots for now. Check back later." : `Hey ${me.nickname}, see a cool car? Tap to spot it.`}</p>
        </div>
      )}

      {state.kind === "working" && (
        <div className="working">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={state.preview} alt="Your photo" />
          <div className="scan" aria-hidden="true" />
          <p className="hint" role="status">Identifying…</p>
        </div>
      )}

      {state.kind === "result" && (
        <div className="result">
          <SpotCard spot={state.spot} />
          <button className="btn primary" onClick={shoot} disabled={left === 0}>Spot another</button>
        </div>
      )}

      {state.kind === "notCar" && (
        <div className="result">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="notcar-img" src={state.preview} alt="Your photo" />
          <p className="error" role="alert">No car to collect here. {state.reason}</p>
          <button className="btn primary" onClick={shoot} disabled={left === 0}>Try again</button>
        </div>
      )}

      {state.kind === "error" && (
        <div className="result">
          <p className="error" role="alert">{state.message}</p>
          <button className="btn primary" onClick={() => setState({ kind: "idle" })}>OK</button>
        </div>
      )}
    </section>
  );
}
