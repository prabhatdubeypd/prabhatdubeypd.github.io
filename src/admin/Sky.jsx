import { useEffect, useRef, useState } from "react";
import { ago, country, sourceOf, time } from "./stats";

/* The observatory's dome, showing real visits. Each star is one visit from the last 7 days:
   around the dome by hour of the day, higher the longer they stayed. Live visitors pulse.
   Plain 2D canvas on purpose: it also draws where the browser has no 3D graphics (WebGL). */
const R = 4.5;
const COLOURS = { phone: "#ff6a5c", tablet: "#ffb547", desktop: "#8fb8ff" };
const LIVE = "#62d394";
const TAU = Math.PI * 2;
const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) / 4294967296;
const onDome = (alt, az, r = R) => [Math.sin(az) * Math.cos(alt) * r, Math.sin(alt) * r, -Math.cos(az) * Math.cos(alt) * r];

const DUST = Array.from({ length: 700 }, (_, i) => onDome(Math.asin((i * 0.618) % 1), i * 2.399));
const RINGS = [Math.PI / 6, Math.PI / 3].map((alt) => Array.from({ length: 73 }, (_, i) => onDome(alt, (i / 72) * TAU)));
const RIBS = Array.from({ length: 12 }, (_, k) => Array.from({ length: 17 }, (_, i) => onDome((i / 16) * (Math.PI / 2), (k * Math.PI) / 6)));

const starOf = (v) => {
  const d = new Date(v.started_at);
  const stay = Math.sqrt(Math.min(1, (v.active_secs || 0) / 600));
  return { v, live: Date.now() - new Date(v.last_at) < 120e3, p: onDome(0.1 + stay * 1.2, ((d.getHours() + d.getMinutes() / 60) / 24) * TAU + (hash(v.id) - 0.5) * 0.12) };
};

/** A fixed camera in front of the dome, a little above it, looking slightly down. */
const EYE = [0, 5.6, 13];
const LEN = Math.hypot(3.9, 13);
const DOWN = 3.9 / LEN;
const FAR = 13 / LEN;
function camera(w, h) {
  const focal = Math.min(h * 1.5, w * 1.25);
  const mid = h * 0.485; // leaves room for the legend under the rim
  return ([x, y, z]) => {
    const dy = y - EYE[1];
    const dz = z - EYE[2];
    const depth = -dy * DOWN - dz * FAR;
    return [w / 2 + (x / depth) * focal, mid - ((dy * FAR - dz * DOWN) / depth) * focal, focal / depth, depth];
  };
}

export default function Sky({ visits, onOpen }) {
  const canvas = useRef(null);
  const stars = useRef([]);
  const overRef = useRef(null);
  const [over, setOver] = useState(null);

  useEffect(() => { stars.current = visits.slice(0, 250).map(starOf); }, [visits]);

  useEffect(() => {
    const c = canvas.current;
    const ctx = c.getContext("2d");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let turn = 0;
    let last = 0;
    let mouse = null;

    const draw = (now) => {
      raf = requestAnimationFrame(draw);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const w = c.clientWidth;
      const h = c.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
        c.width = Math.round(w * dpr);
        c.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      if (!still && !overRef.current) turn += dt * 0.05;
      const cos = Math.cos(turn);
      const sin = Math.sin(turn);
      const see = camera(w, h);
      const spin = ([x, y, z]) => see([x * cos + z * sin, y, z * cos - x * sin]);
      const trace = (points) => points.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));

      // the glass: faint in the middle, brighter towards its edge
      const [cx, cy, , depth] = see([0, 0, 0]);
      const radius = (see([0, 0, 0])[2] * depth * R) / Math.sqrt(depth * depth - R * R);
      const glass = ctx.createRadialGradient(cx, cy, radius * 0.6, cx, cy, radius);
      glass.addColorStop(0, "rgba(150,170,255,0.015)");
      glass.addColorStop(0.8, "rgba(150,170,255,0.09)");
      glass.addColorStop(1, "rgba(170,185,255,0.3)");
      ctx.fillStyle = glass;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, Math.PI, 0);
      const foot = see([0, 0, 2])[1]; // down to where the floor is widest
      ctx.lineTo(cx + radius, foot);
      ctx.lineTo(cx - radius, foot);
      ctx.fill();

      // the floor and its red rim
      const rim = Array.from({ length: 97 }, (_, i) => see(onDome(0, (i / 96) * TAU, R + 0.04)));
      ctx.beginPath();
      trace(rim);
      ctx.fillStyle = "#0a0607";
      ctx.fill();
      ctx.strokeStyle = "#ff3b30";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.strokeStyle = "rgba(255,106,92,0.17)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      RINGS.forEach((l) => trace(l.map(see)));
      RIBS.forEach((l) => trace(l.map(spin)));
      ctx.stroke();

      ctx.fillStyle = "rgba(207,216,255,0.36)";
      for (const p of DUST) { const [x, y] = spin(p); ctx.fillRect(x, y, 1, 1); }

      let near = null;
      let best = 16;
      const shown = stars.current.map((s) => {
        const at = spin(s.p);
        if (mouse) {
          const d = Math.hypot(at[0] - mouse[0], at[1] - mouse[1]);
          if (d < best) { best = d; near = s.v; }
        }
        return [s, at];
      }).sort((a, b) => b[1][3] - a[1][3]);
      if (near?.id !== overRef.current?.id) { overRef.current = near; setOver(near); }
      for (const [{ v, live }, [x, y, scale]] of shown) {
        const r = Math.max(2.4, scale * 0.055) * (near?.id === v.id ? 1.8 : 1) * (live && !still ? 1.4 + Math.sin(now / 250) * 0.4 : 1);
        ctx.fillStyle = live ? LIVE : COLOURS[v.device] || COLOURS.desktop;
        ctx.globalAlpha = 0.18;
        ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      }
    };
    raf = requestAnimationFrame(draw);
    const move = (e) => { mouse = [e.offsetX, e.offsetY]; };
    const leave = () => { mouse = null; };
    c.addEventListener("pointermove", move);
    c.addEventListener("pointerdown", move);
    c.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerdown", move);
      c.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div className="relative h-full min-h-[320px]" style={{ cursor: over ? "pointer" : "default" }}>
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" role="img" aria-label={`${visits.length} visits in the last 7 days, shown as stars on a dome`} onClick={() => overRef.current && onOpen(overRef.current)} />
      <div className="pointer-events-none absolute left-1 top-0">
        <h2 className="nc-label">Last 7 days</h2>
        <p className="mt-1 max-w-[16rem] text-[12.5px]" style={{ color: "var(--soft)" }}>{visits.length ? "Each star is a visit. Around by time of day, higher the longer they stayed." : "No visits yet. Each new visit adds a star here."}</p>
      </div>
      <div className="pointer-events-none absolute bottom-0 left-1 flex flex-wrap gap-x-4 gap-y-1 text-[12px]" style={{ color: "var(--soft)" }}>
        {[["Desktop", COLOURS.desktop], ["Phone", COLOURS.phone], ["Tablet", COLOURS.tablet], ["Here now", LIVE]].map(([n, c]) => <span key={n} className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full" style={{ background: c }} />{n}</span>)}
      </div>
      {over && (
        <div className="nc-tip right-1 top-0">
          <b>{ago(over.started_at)}</b><br />{over.device} · {over.browser} · {country(over.country)}<br />{sourceOf(over)} · stayed {time(over.active_secs)}
        </div>
      )}
    </div>
  );
}
