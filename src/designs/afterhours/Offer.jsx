import { useEffect, useRef, useState } from "react";
import { Bug, Code2, Coffee, Cpu, Database, GitBranch, Globe, Layers, Moon, PenTool, Rocket, Smartphone, Sparkles, Terminal } from "lucide-react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { boxOf, useReducedMotion } from "../motion";
import { useCopy } from "./copy";
import Cover from "./covers";
import { delay, put, useReveal, useTick } from "./hooks";
import { Drift, Lines } from "./parts";
import { fire } from "./works";

/** Three overlapping cards, one for each kind of work. The one you choose comes to the front. */
export function Offer({ kinds }) {
  const { lang } = useSettings();
  const { t } = useData();
  const copy = useCopy();
  const root = useReveal(0.25);
  const [picked, setPicked] = useState(1);
  if (!kinds.length) return null;
  const show = kinds.slice(0, 3);
  const at = Math.min(picked, show.length - 1);
  const mid = (show.length - 1) / 2;
  return (
    <section ref={root} className="ah-sec ah-offer">
      <div>
        <h2 className="ah-h2"><Lines lines={[copy.offer_title]} /></h2>
        <p className="ah-lede ah-rv" style={delay(0.3)}>{t("cta_body")}</p>
        <div className="ah-row ah-rv" style={delay(0.45)}><button type="button" className="ah-pill" onClick={fire("open-hire", { topic: show[at].name.en })}>{copy.start} {tx(show[at].name, lang)}</button></div>
      </div>
      <div className="ah-plans" role="group" aria-label={copy.offer_title}>
        {show.map((c, k) => (
          <div key={c.id} className="ah-plan-at" style={{ "--x": k - mid, zIndex: k === at ? 5 : k }}>
            <div className="ah-pop" style={delay(0.15 + k * 0.1)}>
              <button type="button" className="ah-plan" aria-pressed={k === at} onClick={() => setPicked(k)}>
                <b>{tx(c.name, lang)}</b>
                <strong>{c.works.length}<small>{lang === "hi" ? "बनाए" : "built"}</small></strong>
                <ul>{(tx(c.facts, lang) || []).slice(0, 4).map((f) => <li key={f}>{f}</li>)}</ul>
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

const ICONS = [Code2, Smartphone, Database, GitBranch, Terminal, Rocket, Bug, PenTool, Coffee, Globe, Cpu, Moon, Layers, Sparkles];
const GRAVITY = 2600, BOUNCE = 0.28;

/** One small step of the falling icons. Returns whether the pointer is pushing any of them. */
function step(all, W, r, floor, at, h) {
  let busy = false;
  for (const a of all) {
    if (!a.live) continue;
    a.vy += GRAVITY * h;
    const dx = a.x - at[0], dy = a.y - at[1], d = Math.hypot(dx, dy), reach = r * 3.2;
    if (d < reach && d > 1) { const f = (1 - d / reach) * 5200 * h; a.vx += (dx / d) * f; a.vy += (dy / d) * f; busy = true; }
    a.vx *= 0.995;
    a.x += a.vx * h;
    a.y += a.vy * h;
    if (a.y > floor) { a.y = floor; a.vy *= -BOUNCE; a.vx *= 0.9; }
    if (a.x < r) { a.x = r; a.vx = Math.abs(a.vx) * BOUNCE; } else if (a.x > W - r) { a.x = W - r; a.vx = -Math.abs(a.vx) * BOUNCE; }
  }
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], c = all[j];
    if (!a.live || !c.live) continue;
    const dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy), min = r * 2.04;
    if (d >= min || d === 0) continue;
    const nx = dx / d, ny = dy / d, push = (min - d) / 2;
    a.x -= nx * push; a.y -= ny * push; c.x += nx * push; c.y += ny * push;
    const rel = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
    if (rel < 0) { const j2 = (-(1 + BOUNCE) * rel) / 2; a.vx -= j2 * nx; a.vy -= j2 * ny; c.vx += j2 * nx; c.vy += j2 * ny; }
  }
  return busy;
}

/** A poster whose headline runs with the scroll, while icons drop in, pile up and get pushed about by the cursor. */
export function Poster({ words, photos }) {
  const panel = useRef(null);
  const dots = useRef([]);
  const still = useReducedMotion();
  const st = useRef({ W: 800, H: 500, r: 28, out: 0, next: 0, calm: 0, all: null });
  const pointer = useRef([-1e4, -1e4]);

  useEffect(() => {
    st.current.all = ICONS.map(() => ({ x: 0, y: -200, vx: 0, vy: 0, live: false }));
    const el = panel.current;
    const ro = new ResizeObserver(() => {
      const s = st.current;
      Object.assign(s, { W: el.clientWidth, H: el.clientHeight, r: Math.max(26, Math.min(el.clientWidth * 0.045, 60)), calm: 0 });
      dots.current.forEach((d) => { if (d) d.style.width = d.style.height = `${s.r * 2}px`; });
    });
    ro.observe(el);
    const move = (e) => { const r = el.getBoundingClientRect(); pointer.current = [e.clientX - r.left, e.clientY - r.top]; st.current.calm = 0; };
    el.addEventListener("pointermove", move, { passive: true });
    const leave = () => { pointer.current = [-1e4, -1e4]; };
    el.addEventListener("pointerleave", leave);
    return () => { ro.disconnect(); el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
  }, []);

  useTick(({ now, dt, y, vh }) => {
    const b = boxOf(panel.current), s = st.current, all = st.current.all;
    if (y + vh < b.top + b.height * 0.6 || y > b.top + b.height || !all) return;
    if (s.calm > 90) return; // everything has settled
    const { W, H, r } = s;
    if (s.out < all.length && now >= s.next) {
      Object.assign(all[s.out], { x: r + ((s.out * 0.618) % 1) * (W - 2 * r), y: -r * 2, vx: (((s.out * 0.37) % 1) - 0.5) * 240, vy: 0, live: true });
      s.out++;
      s.next = now + 110;
    }
    const floor = H - r - Math.max(14, H * 0.04);
    const steps = still ? 60 : 3; // without motion they are simply already there
    const h = still ? 1 / 90 : Math.min(dt, 1 / 30) / steps;
    let busy = s.out < all.length;
    for (let it = 0; it < steps; it++) {
      if (step(all, W, r, floor, pointer.current, h)) busy = true;
    }
    let moved = 0;
    all.forEach((a, i) => {
      if (a.live) { moved = Math.max(moved, Math.abs(a.x - (a.px ?? -99)) + Math.abs(a.y - (a.py ?? -99))); a.px = a.x; a.py = a.y; }
      put(dots.current[i], "opacity", a.live ? "1" : "0");
      put(dots.current[i], "transform", `translate3d(${(a.x - r).toFixed(1)}px,${(a.y - r).toFixed(1)}px,0) rotate(${(a.x * 0.6).toFixed(1)}deg)`);
    });
    s.calm = busy || moved > 0.4 ? 0 : s.calm + 1;
  });

  return (
    <section className="ah-poster-at" aria-hidden="true">
      <div ref={panel} className="ah-poster">
        <Drift speed={70} follow>
          {[0, 1].flatMap((n) => words.map((w, k) => (
            <span key={`${n}${k}`} className="ah-poster-word">{w}{photos.length > 0 && <i><Cover crop p={photos[(k + n) % photos.length]} /></i>}</span>
          )))}
        </Drift>
        {ICONS.map((Icon, i) => <span key={i} ref={(el) => { dots.current[i] = el; }} className="ah-dot" style={{ opacity: 0 }}><Icon /></span>)}
      </div>
    </section>
  );
}
