import { useSyncExternalStore } from "react";
import { onFrame } from "../motion";

/* One queue, one state. Everything that moves (the people, the board, the tags) reads `p` each frame and writes to the
   page itself, so React only works when the view or the project in front changes. */
export const wrap = (v, n) => ((v % n) + n) % n;
/** The exact step of a spring that settles without swinging past. */
function spring(x, v, to, w, dt) {
  const d = x - to, e = Math.exp(-w * dt);
  const nd = (d + (v + w * d) * dt) * e, nv = (v - w * (v + w * d) * dt) * e;
  return Math.abs(nd) < 1e-4 && Math.abs(nv) < 1e-4 ? [to, 0] : [to + nd, nv];
}
export function createQueue(n) {
  const subs = new Set();
  const q = {
    n, p: 0, target: 0, vel: 0, dragging: false, still: false, night: false,
    intro: 0, started: false, px: 0, rawPx: 0, mx: -999, my: -999, lens: 0, lensR: 0,
    rp: 0, rvel: 0, // where the tags are: with the queue, or on the project in focus in the other views
    draws: new Set(), // what is drawn every frame, after the queue has moved
    ui: { mode: "queue", sel: 0, hover: -1, front: 0 },
    set(patch) {
      const next = { ...q.ui, ...patch };
      if (Object.keys(next).every((k) => next[k] === q.ui[k])) return;
      q.ui = next;
      subs.forEach((f) => f());
    },
    skip() { q.started = true; q.intro = 1; }, // nothing to wait for: no pictures will come
    subscribe(f) { subs.add(f); return () => { subs.delete(f); }; },
    delta(a, b) { const d = wrap(b - a, n); return d > n / 2 ? d - n : d; },
    goTo(pos) { q.target = Math.round(pos); },
    call(i) { const c = Math.round(q.target); q.goTo(c + q.delta(c, i)); },
    step(d) {
      if (q.ui.mode === "detail") q.set({ sel: wrap(q.ui.sel + d, n) });
      else { if (q.ui.mode === "roll") q.set({ mode: "queue", hover: -1 }); q.goTo(Math.round(q.target) + d); }
    },
    open(i) { q.set({ mode: "detail", sel: wrap(i, n), hover: -1 }); },
    back() {
      if (q.ui.mode === "detail") { const c = Math.round(q.p); q.p = q.target = c + q.delta(c, q.ui.sel); q.vel = 0; }
      q.set({ mode: "queue", hover: -1 });
    },
    tick(dt) {
      [q.p, q.vel] = spring(q.p, q.vel, q.target, q.still ? 30 : q.dragging ? 22 : 7.4, dt);
      const { mode, sel, hover } = q.ui;
      if (mode === "queue") { q.rp = q.p; q.rvel = q.vel; } else {
        const want = mode === "detail" ? sel : hover >= 0 ? hover : wrap(Math.round(q.rp), n);
        [q.rp, q.rvel] = spring(q.rp, q.rvel, Math.round(q.rp + q.delta(q.rp, want)), q.still ? 30 : 9, dt);
      }
      q.px += (q.rawPx - q.px) * (1 - Math.exp(-dt * 4));
      if (q.started && q.intro < 1) q.intro = q.still ? 1 : Math.min(1, q.intro + dt / 2.4);
      q.set({ front: wrap(Math.round(q.rp), n) });
    },
  };
  return q;
}
export const useQueue = (q) => useSyncExternalStore(q.subscribe, () => q.ui);

/** Calls fn(dt, seconds) every frame while the element can be seen, and not at all otherwise. */
export function whileSeen(el, fn) {
  let seen = false, last = 0;
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; last = 0; }, { rootMargin: "40px" });
  io.observe(el);
  const off = onFrame((now) => {
    if (!seen) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
    last = now;
    fn(dt, now / 1000);
  });
  return () => { io.disconnect(); off(); };
}
