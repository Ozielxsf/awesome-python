"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="result">
      <div className="mfd warn">
        <p className="dot blink">⚠ CHECK ENGINE</p>
        <h1 className="hero">Stalled.</h1>
        <p className="mfd-text">Something on our side misfired. Give it another crank.</p>
      </div>
      <button className="btn" onClick={() => retry()}>Restart</button>
    </section>
  );
}
