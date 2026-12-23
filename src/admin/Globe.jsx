import { useEffect, useMemo, useRef, useState } from "react";
import { landAt } from "../designs/halide/gl/earth";
import { cityOf, placeOf } from "./places";
import { ago, country, sourceOf, time } from "./stats";

/* A globe of light with a dot where each visitor is: pulsing green now, amber for the last 24 hours.
   Plain 2D canvas, so it also draws without 3D graphics. */
const RAD = Math.PI / 180;
const TAU = Math.PI * 2;
const LIVE = "#62d394";
const DAYLIGHT = "#ffb547";
const TILT = 0.3;
const at = (lat, lon) => [Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)];

let grid = null;
/** Evenly spread points: bright on land, a few faint ones at sea. */
function points() {
  if (grid) return grid;
  const land = [];
  const sea = [];
  const n = 11000;
  for (let i = 0; i < n; i++) {
    const lat = Math.asin(1 - (2 * (i + 0.5)) / n) / RAD;
    const lon = ((i * 137.50776) % 360) - 180;
    if (landAt(lat, lon) > 0.5) land.push(at(lat, lon)); else if (i % 5 === 0) sea.push(at(lat, lon));
  }
  grid = { land, sea };
  return grid;
}

export default function Globe({ visits, onOpen }) {
  const canvas = useRef(null);
  const dots = useRef([]);
  const overRef = useRef(null);
  const [over, setOver] = useState(null);
  const placed = useMemo(() => {
    const now = Date.now(); // eslint-disable-line react-hooks/purity -- the list is read again every 20 seconds
    return visits.map((v) => ({ v, live: now - new Date(v.last_at) < 120e3, p: placeOf(v) })).filter((d) => d.p);
  }, [visits]);
  const live = placed.filter((d) => d.live);

  useEffect(() => { dots.current = placed.slice(0, 300).map((d) => ({ ...d, p: at(...d.p), lon: d.p[1] })).sort((a, b) => a.live - b.live); }, [placed]);

  useEffect(() => {
    const c = canvas.current;
    const ctx = c.getContext("2d");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const { land, sea } = points();
    let raf = 0;
    let turn = -79 * RAD; // India first
    let faced = false;
    let last = 0;
    let mouse = null;
    let grab = null;
    let moved = 0;

    const draw = (now) => {
      raf = requestAnimationFrame(draw);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const w = c.clientWidth;
      const h = c.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const newest = dots.current.at(-1);
      if (!faced && newest) { turn = -newest.lon * RAD; faced = true; }
      if (!still && !overRef.current && !grab) turn += dt * 0.045;
      const cx = w / 2;
      const cy = (h - 26) / 2;
      const R = Math.min(w, h - 26) * 0.46;
      const cos = Math.cos(turn);
      const sin = Math.sin(turn);
      const ct = Math.cos(TILT);
      const st = Math.sin(TILT);
      const see = ([x, y, z]) => {
        const a = x * cos + z * sin;
        const b = z * cos - x * sin;
        return [cx + a * R, cy - (y * ct - b * st) * R, y * st + b * ct];
      };

      const air = ctx.createRadialGradient(cx, cy, R * 0.86, cx, cy, R * 1.16);
      air.addColorStop(0, "rgba(110,120,255,0)");
      air.addColorStop(0.46, "rgba(110,130,255,0.34)");
      air.addColorStop(1, "rgba(110,120,255,0)");
      ctx.fillStyle = air;
      ctx.fillRect(0, 0, w, h);
      const body = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.4, R * 0.1, cx, cy, R);
      body.addColorStop(0, "#151a3c");
      body.addColorStop(0.7, "#0a0b1c");
      body.addColorStop(1, "#12143a");
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.fill();

      // three brightness steps are enough for a round look, and far cheaper than one colour per point
      const size = Math.max(1.4, R / 125);
      for (const [list, rgb, k] of [[sea, "120,120,255", 0.34], [land, "128,245,190", 1]]) {
        const steps = [[], [], []];
        for (const p of list) { const s = see(p); if (s[2] > 0.03) steps[Math.min(2, Math.floor(s[2] * 3))].push(s); }
        steps.forEach((step, i) => { ctx.fillStyle = `rgba(${rgb},${k * [0.4, 0.72, 1][i]})`; for (const s of step) ctx.fillRect(s[0], s[1], size, size); });
      }

      let hit = null;
      let best = 15;
      const shown = [];
      for (const d of dots.current) {
        const s = see(d.p);
        if (s[2] < 0) continue;
        shown.push([d, s]);
        if (mouse) { const far = Math.hypot(s[0] - mouse[0], s[1] - mouse[1]); if (far < best) { best = far; hit = d.v; } }
      }
      if (hit?.id !== overRef.current?.id) { overRef.current = hit; setOver(hit); }
      for (const [d, [x, y]] of shown) {
        ctx.fillStyle = d.live ? LIVE : DAYLIGHT;
        const r = (d.live ? 4.6 : 2.6) * (hit?.id === d.v.id ? 1.6 : 1);
        if (d.live) {
          const wave = still ? 0.5 : (now / 1900) % 1;
          ctx.strokeStyle = LIVE;
          ctx.globalAlpha = 1 - wave;
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(x, y, r + wave * 20, 0, TAU); ctx.stroke();
        }
        ctx.globalAlpha = 0.25;
        ctx.beginPath(); ctx.arc(x, y, r * 2.3, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      }
    };
    raf = requestAnimationFrame(draw);
    const where = (e) => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    const move = (e) => {
      mouse = where(e);
      if (!grab) return;
      const by = mouse[0] - grab;
      grab = mouse[0];
      moved += Math.abs(by);
      turn += by / 180;
    };
    const down = (e) => { mouse = where(e); grab = mouse[0]; moved = 0; faced = true; c.setPointerCapture(e.pointerId); };
    const up = () => { grab = null; };
    const leave = () => { mouse = null; };
    const click = () => { if (moved < 6 && overRef.current) onOpen(overRef.current); };
    const on = { pointermove: move, pointerdown: down, pointerup: up, pointercancel: up, pointerleave: leave, click };
    Object.entries(on).forEach(([k, f]) => c.addEventListener(k, f));
    return () => { cancelAnimationFrame(raf); Object.entries(on).forEach(([k, f]) => c.removeEventListener(k, f)); };
  }, [onOpen]);

  const lost = visits.length - placed.length;
  return (
    <div className="relative h-full min-h-[320px]">
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" style={{ cursor: over ? "pointer" : "grab", touchAction: "pan-y" }} role="img" aria-label={`${live.length} visitors here now and ${placed.length - live.length} in the last 24 hours, on a globe`} />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-center gap-x-4 text-[12px]" style={{ color: "var(--faint)" }}>
        {over ? <span style={{ color: "var(--ink)" }}>{country(over.country)}{cityOf(over.tz) && `, ${cityOf(over.tz)} time`} · {sourceOf(over)} · {over.device} · {time(over.active_secs)} · {ago(over.last_at)}</span> : (
          <>
            <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full" style={{ background: LIVE }} />{live.length} here now</span>
            <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full" style={{ background: DAYLIGHT }} />{placed.length - live.length} in the last 24 hours</span>
            <span>Places are approximate{lost > 0 && `, ${lost} unknown`}</span>
          </>
        )}
      </div>
    </div>
  );
}
