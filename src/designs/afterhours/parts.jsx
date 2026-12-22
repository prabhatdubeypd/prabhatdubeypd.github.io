import { useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { delay, put, useTick } from "./hooks";

/** A heading whose words come into focus one after another, line by line. */
export function Lines({ lines, d0 = 0, step = 0.08, tint = -1 }) {
  let n = 0;
  return lines.map((line, i) => (
    <span key={i} className={`ah-line ${i === tint ? "is-tint" : ""}`}>
      {line.split(" ").map((w, k) => <span key={k}><span className="ah-rv" style={delay(d0 + n++ * step)}>{w}</span>{" "}</span>)}
    </span>
  ));
}

/** A name in a small speech bubble that pops up, then bobs. */
export const Tag = ({ children, tone, d = 0, r = 0, tail = "50%", style }) => (
  <span className="ah-tag-at" style={style} aria-hidden="true">
    <span className="ah-tag" style={delay(d, { "--r": `${r}deg` })}>
      <span className="ah-bob" style={{ animationDelay: `${-d}s` }}><span className={`ah-bubble is-${tone}`} style={{ "--tail": tail }}>{children}</span></span>
    </span>
  </span>
);

export const Arrows = ({ onPrev, onNext, names }) => (
  <div className="ah-arrows">
    <button type="button" className="ah-round" onClick={onPrev} aria-label={names[0]}><ArrowLeft size={17} /></button>
    <button type="button" className="ah-round" onClick={onNext} aria-label={names[1]}><ArrowRight size={17} /></button>
  </div>
);

export const Mark = () => (
  <svg viewBox="0 0 22 16" width="22" height="16" aria-hidden="true">
    <rect x="1.5" y="2.5" width="10" height="11" rx="2.4" fill="#ff6a3d" transform="rotate(-9 6.5 8)" />
    <rect x="9.5" y="2" width="10" height="11" rx="2.4" fill="currentColor" transform="rotate(7 14.5 7.5)" />
  </svg>
);

/** A row that drifts by itself, faster while the page scrolls. `dir` turns it around. */
export function Drift({ children, speed = 40, follow = false, dir = -1, className = "" }) {
  const track = useRef(null);
  const st = useRef({ x: 0, half: 1, seen: false, dir });
  useEffect(() => { st.current.dir = dir; }, [dir]);
  useEffect(() => {
    const el = track.current;
    const ro = new ResizeObserver(() => { st.current.half = Math.max(1, el.scrollWidth / 2); });
    const io = new IntersectionObserver(([e]) => { st.current.seen = e.isIntersecting; }, { rootMargin: "100px" });
    ro.observe(el);
    io.observe(el.parentElement);
    return () => { ro.disconnect(); io.disconnect(); };
  }, []);
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  useTick(({ dt, speed: v }) => {
    const s = st.current;
    if (!s.seen || still) return;
    if (follow && Math.abs(v) > 0.5) s.dir = -Math.sign(v);
    s.x += s.dir * (speed + Math.min(480, Math.abs(v) * 6)) * dt;
    s.x = -((((-s.x) % s.half) + s.half) % s.half);
    put(track.current, "transform", `translate3d(${s.x.toFixed(1)}px,0,0)`);
  });
  return (
    <div className={`ah-drift ${className}`}>
      <div ref={track} className="ah-track">{[0, 1].map((k) => <div key={k} className="ah-copy" aria-hidden={k === 1 || undefined} inert={k === 1}>{children}</div>)}</div>
    </div>
  );
}
