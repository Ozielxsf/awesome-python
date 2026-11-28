"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Bar-graph tachometer, 0–9 ×1000 rpm, redline from 8.
 * mode "idle" flickers around 1k, "rev" sweeps up and down while working,
 * and "hold" settles on `target`.
 */
const BARS = 36;
const SWEEP = 250;
const MAX_RPM = 9;
const REDLINE = 8;

function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = ((deg - 90) * Math.PI) / 180;
  // Rounded so server and browser render identical coordinates (avoids hydration mismatches).
  return [Math.round((cx + r * Math.cos(rad)) * 100) / 100, Math.round((cy + r * Math.sin(rad)) * 100) / 100];
}

export default function Tach({
  mode,
  target = 1,
  children,
}: {
  mode: "idle" | "rev" | "hold";
  target?: number;
  children?: React.ReactNode;
}) {
  const [rpm, setRpm] = useState(0.9);
  const raf = useRef<number | null>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let t0 = performance.now();
    let current = rpm;
    const tick = (now: number) => {
      const t = (now - t0) / 1000;
      let goal: number;
      if (mode === "rev") goal = reduce ? 5 : 4.6 + 3.6 * Math.abs(Math.sin(t * 2.3)) + 0.4 * Math.sin(t * 9);
      else if (mode === "hold") goal = target;
      else goal = reduce ? 0.9 : 0.85 + 0.08 * Math.sin(t * 7) + 0.05 * Math.sin(t * 13);
      current += (goal - current) * (mode === "hold" ? 0.08 : 0.25);
      setRpm(current);
      raf.current = requestAnimationFrame(tick);
    };
    t0 = performance.now();
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, target]);

  const cx = 150, cy = 150;
  const lit = Math.round((Math.min(rpm, MAX_RPM) / MAX_RPM) * BARS);
  const start = -SWEEP / 2;

  return (
    <div className="tach">
      <svg viewBox="0 0 300 250" aria-hidden="true">
        {Array.from({ length: BARS }, (_, i) => {
          const deg = start + (i / (BARS - 1)) * SWEEP;
          const [x1, y1] = polar(cx, cy, 112, deg);
          const [x2, y2] = polar(cx, cy, 134, deg);
          const red = (i / (BARS - 1)) * MAX_RPM >= REDLINE;
          return (
            <line
              key={i}
              x1={x1} y1={y1} x2={x2} y2={y2}
              className={`bar${i < lit ? " on" : ""}${red ? " red" : ""}`}
            />
          );
        })}
        {Array.from({ length: MAX_RPM + 1 }, (_, n) => {
          const deg = start + (n / MAX_RPM) * SWEEP;
          const [x, y] = polar(cx, cy, 96, deg);
          return (
            <text key={n} x={x} y={y + 4} className={n >= REDLINE ? "num red" : "num"} textAnchor="middle">
              {n}
            </text>
          );
        })}
        <text x={cx} y={232} textAnchor="middle" className="unit">×1000 r/min</text>
      </svg>
      <div className="tach-center">{children}</div>
    </div>
  );
}

