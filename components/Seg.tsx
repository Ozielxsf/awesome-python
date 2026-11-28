/**
 * Seven-segment display, drawn by hand in SVG like a 90s digital dash.
 * Unlit segments stay faintly visible behind the lit ones, as on a real VFD.
 */

type SegName = "a" | "b" | "c" | "d" | "e" | "f" | "g";

const GLYPHS: Record<string, SegName[]> = {
  "0": ["a", "b", "c", "d", "e", "f"],
  "1": ["b", "c"],
  "2": ["a", "b", "g", "e", "d"],
  "3": ["a", "b", "g", "c", "d"],
  "4": ["f", "g", "b", "c"],
  "5": ["a", "f", "g", "c", "d"],
  "6": ["a", "f", "g", "e", "d", "c"],
  "7": ["a", "b", "c"],
  "8": ["a", "b", "c", "d", "e", "f", "g"],
  "9": ["a", "b", "c", "d", "f", "g"],
  "-": ["g"],
  " ": [],
  A: ["a", "b", "c", "e", "f", "g"],
  B: ["c", "d", "e", "f", "g"],
  C: ["a", "d", "e", "f"],
  D: ["b", "c", "d", "e", "g"],
  E: ["a", "d", "e", "f", "g"],
  F: ["a", "e", "f", "g"],
  G: ["a", "c", "d", "e", "f"],
  H: ["b", "c", "e", "f", "g"],
  I: ["e", "f"],
  J: ["b", "c", "d", "e"],
  L: ["d", "e", "f"],
  N: ["c", "e", "g"],
  O: ["c", "d", "e", "g"],
  P: ["a", "b", "e", "f", "g"],
  R: ["e", "g"],
  S: ["a", "c", "d", "f", "g"],
  T: ["d", "e", "f", "g"],
  U: ["b", "c", "d", "e", "f"],
  Y: ["b", "c", "d", "f", "g"],
};

const T = 2; // segment thickness
const G = 0.45; // gap between segments
const L = 1, R = 11, TOP = 1, M = 10, B = 19;

const hSeg = (y: number, x1: number, x2: number) =>
  [[x1 + T / 2, y], [x1 + T, y - T / 2], [x2 - T, y - T / 2], [x2 - T / 2, y], [x2 - T, y + T / 2], [x1 + T, y + T / 2]];
const vSeg = (x: number, y1: number, y2: number) =>
  [[x, y1 + T / 2], [x + T / 2, y1 + T], [x + T / 2, y2 - T], [x, y2 - T / 2], [x - T / 2, y2 - T], [x - T / 2, y1 + T]];

const SEGMENTS: Record<SegName, string> = Object.fromEntries(
  (
    [
      ["a", hSeg(TOP, L + G, R - G)],
      ["g", hSeg(M, L + G, R - G)],
      ["d", hSeg(B, L + G, R - G)],
      ["f", vSeg(L, TOP + G, M - G)],
      ["b", vSeg(R, TOP + G, M - G)],
      ["e", vSeg(L, M + G, B - G)],
      ["c", vSeg(R, M + G, B - G)],
    ] as [SegName, number[][]][]
  ).map(([k, pts]) => [k, pts.map((p) => p.join(",")).join(" ")]),
) as Record<SegName, string>;

const ALL: SegName[] = ["a", "b", "c", "d", "e", "f", "g"];
const ADVANCE = 14;

export default function Seg({
  value,
  height = 40,
  className,
  label,
}: {
  value: string;
  height?: number;
  className?: string;
  /** Accessible text; defaults to the value. */
  label?: string;
}) {
  const chars = value.toUpperCase().split("");
  const width = chars.length * ADVANCE + 2;
  return (
    <svg
      className={`seg ${className ?? ""}`}
      viewBox={`-1 0 ${width} 20`}
      height={height}
      width={(height / 20) * width}
      role="img"
      aria-label={label ?? value}
    >
      <g transform="skewX(-7) translate(2 0)">
        {chars.map((ch, i) => {
          const lit = GLYPHS[ch] ?? [];
          return (
            <g key={i} transform={`translate(${i * ADVANCE} 0)`}>
              {ALL.map((s) => (
                <polygon key={s} points={SEGMENTS[s]} className={lit.includes(s) ? "on" : "off"} />
              ))}
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/** Left-pads a number for an odometer-style readout. */
export const odo = (n: number, digits: number) => String(Math.max(0, Math.floor(n))).padStart(digits, "0").slice(-digits);
