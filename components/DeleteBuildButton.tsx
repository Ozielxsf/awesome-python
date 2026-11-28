"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DeleteBuildButton({ buildId }: { buildId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!confirming) {
    return <button type="button" className="btn ghost small" onClick={() => setConfirming(true)}>Delete</button>;
  }
  return (
    <button
      type="button"
      className="btn danger small"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const res = await fetch(`/api/builds/${buildId}`, { method: "DELETE" });
        if (res.ok) {
          router.push("/builds");
          router.refresh();
        } else {
          setBusy(false);
          setConfirming(false);
        }
      }}
    >
      {busy ? "Deleting…" : "Tap again to delete"}
    </button>
  );
}
