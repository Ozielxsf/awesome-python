"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { LIMITS, MOD_CATEGORIES, type Build, type Mod } from "@/lib/builds";

type Photo = { id?: string; src: string };

async function fileToJpeg(file: File, maxSide: number): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return imageToJpeg(img, maxSide);
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

function imageToJpeg(img: HTMLImageElement, maxSide: number): string {
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  for (const q of [0.82, 0.72, 0.6]) {
    const out = canvas.toDataURL("image/jpeg", q);
    if (out.length < 580_000) return out;
  }
  return canvas.toDataURL("image/jpeg", 0.5);
}

async function srcToJpeg(src: string, maxSide: number): Promise<string> {
  const img = new Image();
  img.src = src;
  await img.decode();
  return imageToJpeg(img, maxSide);
}

const emptyMod = (): Mod => ({ category: "Engine", part: "", note: "" });

export default function BuildForm({ initial }: { initial?: Build }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [photos, setPhotos] = useState<Photo[]>(initial?.photos.map((p) => ({ id: p.id, src: p.data })) ?? []);
  const [title, setTitle] = useState(initial?.title ?? "");
  const [year, setYear] = useState(initial?.year ? String(initial.year) : "");
  const [make, setMake] = useState(initial?.make ?? "");
  const [model, setModel] = useState(initial?.model ?? "");
  const [power, setPower] = useState(initial?.power ?? "");
  const [story, setStory] = useState(initial?.story ?? "");
  const [mods, setMods] = useState<Mod[]>(initial?.mods.length ? initial.mods : [emptyMod()]);
  const [status, setStatus] = useState<"idle" | "saving">("idle");
  const [error, setError] = useState("");

  async function addFiles(files: FileList | null) {
    if (!files) return;
    const room = LIMITS.photos - photos.length;
    const picked = Array.from(files).slice(0, room);
    try {
      const added = await Promise.all(picked.map((f) => fileToJpeg(f, 1600)));
      setPhotos((prev) => [...prev, ...added.map((src) => ({ src }))].slice(0, LIMITS.photos));
    } catch {
      setError("Couldn't open one of those photos.");
    }
    if (fileRef.current) fileRef.current.value = "";
  }

  const updateMod = (i: number, patch: Partial<Mod>) =>
    setMods((prev) => prev.map((m, j) => (j === i ? { ...m, ...patch } : m)));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (photos.length === 0) return setError("Add at least one photo.");
    setStatus("saving");
    try {
      const cover_thumb = await srcToJpeg(photos[0].src, 720);
      const res = await fetch(initial ? `/api/builds/${initial.id}` : "/api/builds", {
        method: initial ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title, year: year ? Number(year) : null, make, model, power, story,
          mods: mods.filter((m) => m.part.trim()),
          cover_thumb,
          photos: photos.map((p) => (p.id ? { id: p.id } : { data: p.src })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus("idle");
        return setError(data.error ?? "Something went wrong. Try again.");
      }
      router.push(`/builds/${data.id}`);
      router.refresh();
    } catch {
      setStatus("idle");
      setError("Something went wrong. Try again.");
    }
  }

  const hasNewPhotos = photos.some((p) => !p.id);

  return (
    <form className="build-form" onSubmit={submit}>
      <fieldset>
        <legend>Photos <span>{photos.length}/{LIMITS.photos} · first is the cover</span></legend>
        <div className="photo-grid">
          {photos.map((p, i) => (
            <div key={p.id ?? p.src.slice(-40) + i} className={i === 0 ? "photo-slot cover" : "photo-slot"}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.src} alt={`Photo ${i + 1}`} />
              {i === 0 ? (
                <span className="photo-badge">Cover</span>
              ) : (
                <button type="button" className="photo-action left" onClick={() => setPhotos((prev) => [prev[i], ...prev.filter((_, j) => j !== i)])}>
                  Make cover
                </button>
              )}
              <button type="button" className="photo-action right" aria-label={`Remove photo ${i + 1}`} onClick={() => setPhotos((prev) => prev.filter((_, j) => j !== i))}>
                ×
              </button>
            </div>
          ))}
          {photos.length < LIMITS.photos && (
            <button type="button" className="photo-slot add" onClick={() => fileRef.current?.click()}>
              <span>+</span>
              <small>Add photos</small>
            </button>
          )}
        </div>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => addFiles(e.target.files)} />
        <p className="field-hint">Exterior, interior, engine bay, the details. Cover or blur your plate if you'd rather keep it private.</p>
      </fieldset>

      <fieldset>
        <legend>The car</legend>
        <label className="field">
          <span>Build name</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={LIMITS.title} placeholder="Midnight Runner" required />
        </label>
        <div className="field-row">
          <label className="field year">
            <span>Year</span>
            <input value={year} onChange={(e) => setYear(e.target.value.replace(/\D/g, "").slice(0, 4))} inputMode="numeric" placeholder="1999" />
          </label>
          <label className="field">
            <span>Make</span>
            <input value={make} onChange={(e) => setMake(e.target.value)} maxLength={LIMITS.make} placeholder="Nissan" required />
          </label>
        </div>
        <label className="field">
          <span>Model</span>
          <input value={model} onChange={(e) => setModel(e.target.value)} maxLength={LIMITS.model} placeholder="Skyline GT-R V-Spec" required />
        </label>
        <label className="field">
          <span>Power <em className="opt">optional</em></span>
          <input value={power} onChange={(e) => setPower(e.target.value)} maxLength={LIMITS.power} placeholder="e.g. 520 whp" />
        </label>
        <label className="field">
          <span>The story <em className="opt">optional</em></span>
          <textarea value={story} onChange={(e) => setStory(e.target.value)} maxLength={LIMITS.story} rows={5} placeholder="How you found it, what it's become, what's next." />
        </label>
      </fieldset>

      <fieldset>
        <legend>Mod list <span>{mods.filter((m) => m.part.trim()).length} parts</span></legend>
        <ol className="mod-editor">
          {mods.map((m, i) => (
            <li key={i}>
              <select value={m.category} onChange={(e) => updateMod(i, { category: e.target.value as Mod["category"] })} aria-label="Category">
                {MOD_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
              <input value={m.part} onChange={(e) => updateMod(i, { part: e.target.value })} maxLength={LIMITS.part} placeholder="Part, e.g. HKS 2530 twins" aria-label="Part" />
              <input value={m.note} onChange={(e) => updateMod(i, { note: e.target.value })} maxLength={LIMITS.note} placeholder="Notes (optional)" aria-label="Notes" />
              <button type="button" className="mod-remove" aria-label="Remove mod" onClick={() => setMods((prev) => (prev.length === 1 ? [emptyMod()] : prev.filter((_, j) => j !== i)))}>×</button>
            </li>
          ))}
        </ol>
        {mods.length < LIMITS.mods && (
          <button type="button" className="btn ghost small" onClick={() => setMods((prev) => [...prev, { ...emptyMod(), category: prev[prev.length - 1]?.category ?? "Engine" }])}>
            Add a mod
          </button>
        )}
      </fieldset>

      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn" disabled={status === "saving"}>
        {status === "saving" ? (hasNewPhotos ? "Reviewing photos…" : "Saving…") : initial ? "Save changes" : "Publish build"}
      </button>
    </form>
  );
}
