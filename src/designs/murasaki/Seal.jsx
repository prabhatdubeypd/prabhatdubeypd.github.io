import { useId } from "react";

/** A carved ink seal: turbulence roughens the edge so it reads as a stamp pressed into paper. */
export default function Seal({ chars, shape = "square", size = 40 }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const tall = shape === "tall";
  const round = shape === "round";
  const w = size;
  const h = tall ? size * (chars.length > 1 ? 1.9 : 1.2) : size;
  const fs = tall ? size * 0.62 : chars.length > 1 ? size * 0.4 : size * 0.6;
  const cells = tall || chars.length === 1
    ? chars.map((c, i) => ({ c, x: w / 2, y: (h / (chars.length + 1)) * (i + 1) }))
    : chars.map((c, i) => ({ c, x: i < 2 ? w * 0.7 : w * 0.3, y: i % 2 === 0 ? h * 0.32 : h * 0.72 }));
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <defs>
        <filter id={`rough-${id}`} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" />
          <feDisplacementMap in="SourceGraphic" scale={size * 0.05} />
        </filter>
      </defs>
      <g filter={`url(#rough-${id})`}>
        {round ? (
          <>
            <circle cx={w / 2} cy={h / 2} r={w / 2 - 1.5} fill="none" stroke="var(--mk-seal)" strokeWidth={size * 0.06} />
            <circle cx={w / 2} cy={h / 2} r={w / 2 - size * 0.16} fill="none" stroke="var(--mk-seal)" strokeWidth={size * 0.025} />
          </>
        ) : (
          <rect x="1" y="1" width={w - 2} height={h - 2} rx={size * 0.08} fill="var(--mk-seal)" />
        )}
        {cells.map(({ c, x, y }) => (
          <text key={c + x + y} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontFamily="var(--mk-kanji)" fontWeight={600} fontSize={fs} fill={round ? "var(--mk-seal)" : "#f2ece2"}>
            {c}
          </text>
        ))}
      </g>
    </svg>
  );
}
