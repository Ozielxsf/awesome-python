"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import SpotCard from "./SpotCard";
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
        <p className="eyebrow">Members only · Open to all</p>
        <h1 className="hero">The street is <em>the showroom.</em></h1>
        <p className="lede">Photograph the cars that stop you cold. Spotted identifies the make and model, grades its rarity, and files it in your private collection.</p>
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
          <label htmlFor="nick">Your handle</label>
          <input id="nick" value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={20} placeholder="e.g. NightShift" autoComplete="nickname" required />
          {joinError && <p className="error" role="alert">{joinError}</p>}
          <button className="btn" disabled={joining}>{joining ? "Entering…" : "Enter"}</button>
        </form>
        <ol className="tier-legend" aria-label="Rarity tiers">
          <li className="tier-common">Street</li>
          <li className="tier-uncommon">Enthusiast</li>
          <li className="tier-rare">Rare</li>
          <li className="tier-epic">Exotic</li>
          <li className="tier-legendary">Grail</li>
        </ol>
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

  return (
    <section className="spot">
      <dl className="ledger">
        <div><dt>Handle</dt><dd>{me.nickname}</dd></div>
        <div><dt>Points</dt><dd>{me.points.toLocaleString()}</dd></div>
        <div><dt>Collected</dt><dd>{me.spot_count}</dd></div>
        <div><dt>Remaining</dt><dd>{left}/{dailyLimit}</dd></div>
      </dl>

      <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onFile(e.target.files?.[0])} />

      {state.kind === "idle" && (
        <button className="viewfinder" onClick={shoot} disabled={left === 0} aria-label="Open camera to spot a car">
          <span className="corner tl" /><span className="corner tr" /><span className="corner bl" /><span className="corner br" />
          <span className="reticle" aria-hidden="true" />
          <span className="vf-copy">
            <span className="vf-title">{left === 0 ? "Garage closed" : <>Point. Shoot. <em>Collect.</em></>}</span>
            <span className="vf-sub">{left === 0 ? "Your allotment resets within 24 hours" : "Tap to open camera"}</span>
          </span>
        </button>
      )}

      {state.kind === "working" && (
        <div className="working">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={state.preview} alt="Your photo" />
          <div className="scan" aria-hidden="true" />
          <p className="working-label" role="status">Identifying<span className="dots" /></p>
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
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="notcar-img" src={state.preview} alt="Your photo" />
          <p className="error" role="alert">Nothing to collect. {state.reason}</p>
          <button className="btn" onClick={shoot} disabled={left === 0}>Try again</button>
        </div>
      )}

      {state.kind === "error" && (
        <div className="result">
          <p className="error" role="alert">{state.message}</p>
          <button className="btn ghost" onClick={() => setState({ kind: "idle" })}>Back</button>
        </div>
      )}
    </section>
  );
}
