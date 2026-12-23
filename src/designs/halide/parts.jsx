import { useEffect, useRef, useState } from "react";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { put, useTick } from "../afterhours/hooks";
import { drawScreen } from "../mainline/screens";
import { useReducedMotion } from "../motion";

/** The mark: a crystal of silver halide seen from above. */
export const Mark = () => (
  <svg className="hl-mark" viewBox="0 0 24 24" aria-hidden="true">
    <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"><path d="M12 2.6 21.4 12 12 21.4 2.6 12Z" /><path d="M12 7.4 16.6 12 12 16.6 7.4 12Z" opacity="0.6" /></g>
    <circle cx="12" cy="12" r="1.6" fill="currentColor" />
  </svg>
);

const PAINT = ["#3a2fc4", "#0f7a58", "#241c7d", "#146b74", "#5b49ff", "#0a4f3d"];
/** A project's picture: its photo, or the small screen drawn for it. */
export function Screen({ p, i = 0 }) {
  const { lang } = useSettings();
  const [broken, setBroken] = useState(false);
  const ref = useRef(null);
  const photo = p.image && !broken, tall = p.device === "phone";
  useEffect(() => {
    const c = PAINT[i % PAINT.length];
    if (ref.current) drawScreen(ref.current.getContext("2d"), ref.current.width, ref.current.height, p, { bg: c, word: c, side: c, pop: ["#3ee5a2", "#c9c4ff", "#e9fff6"] });
  }, [p, i, photo]);
  const label = tx(p.title, lang);
  if (photo) return <img className="hl-screen" src={p.image} alt={label} loading="lazy" decoding="async" draggable={false} onError={() => setBroken(true)} />;
  return <canvas ref={ref} className="hl-screen" data-tall={tall || undefined} width={tall ? 400 : 800} height={tall ? 850 : 500} role="img" aria-label={label} />;
}

/** A headline whose words come into focus one after another. */
export function Words({ as: Tag = "h2", lines, className = "" }) {
  const rows = lines.reduce((all, line) => { const n = all.reduce((s, r) => s + r.words.length, 0); return [...all, { n, words: String(line).split(" ") }]; }, []);
  return (
    <Tag className={`hl-display ${className}`} aria-label={lines.join(" ")}>
      {rows.map((r) => <span key={r.n} className="hl-line" aria-hidden="true">{r.words.map((x, i) => <span key={i} className="hl-word" style={{ "--i": r.n + i }}>{x}{i < r.words.length - 1 ? " " : ""}</span>)}</span>)}
    </Tag>
  );
}

/** A number that scrambles, then counts up, each time its section arrives. */
export function Count({ to, live }) {
  const still = useReducedMotion();
  const el = useRef(null);
  const text = to.toLocaleString("en-IN");
  useEffect(() => {
    if (!live || still) return undefined;
    const t0 = performance.now(), digits = text.replace(/\d/g, "0");
    let id = 0;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / 1800), n = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (el.current) el.current.textContent = p < 0.3 ? digits.replace(/0/g, () => Math.floor(Math.random() * 10)) : n.toLocaleString("en-IN");
      if (p < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(id); };
  }, [to, live, still, text]);
  return <b className="hl-count"><span className="sr-only">{text}</span><span aria-hidden="true" className="hl-count-w" data-w={text}><i ref={el}>{text}</i></span></b>;
}

/** A dot at the pointer and a ring that follows it and opens over anything that can be pressed. */
export function Cursor() {
  const still = useReducedMotion();
  const dot = useRef(null), ring = useRef(null);
  const s = useRef({ x: -99, y: -99, rx: -99, ry: -99, k: 1, on: false, hot: false });
  useEffect(() => {
    if (still || !window.matchMedia("(pointer: fine)").matches) return undefined;
    const o = s.current;
    const move = (e) => {
      const inside = e.pointerType === "mouse" && !!e.target.closest?.(".hl");
      if (inside && !o.on) { o.rx = e.clientX; o.ry = e.clientY; }
      Object.assign(o, { x: e.clientX, y: e.clientY, on: inside, hot: inside && !!e.target.closest("a, button, label") });
      if (e.pointerType === "mouse") document.documentElement.dataset.hlCursor = "on"; else delete document.documentElement.dataset.hlCursor;
    };
    const out = () => { o.on = false; };
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", out);
    return () => { window.removeEventListener("pointermove", move); document.documentElement.removeEventListener("pointerleave", out); delete document.documentElement.dataset.hlCursor; };
  }, [still]);
  useTick(({ dt }) => {
    const o = s.current, f = 1 - Math.exp(-dt * 11);
    o.rx += (o.x - o.rx) * f; o.ry += (o.y - o.ry) * f; o.k += ((o.hot ? 1.8 : 1) - o.k) * f;
    put(dot.current, "opacity", o.on && !o.hot ? "1" : "0"); put(ring.current, "opacity", o.on ? "1" : "0");
    put(dot.current, "transform", `translate3d(${o.x}px,${o.y}px,0)`);
    put(ring.current, "transform", `translate3d(${o.rx.toFixed(1)}px,${o.ry.toFixed(1)}px,0) scale(${o.k.toFixed(3)})`);
  });
  return <div aria-hidden="true"><i ref={ring} className="hl-ring" /><i ref={dot} className="hl-dot" /></div>;
}
