import { onFrame, view } from "../motion";

/* The crew: twelve cursors that build the page in front of the visitor. A block marked data-b="Type" waits, unseen, until it
   scrolls into view. Then a free cursor flies over, drags a frame around it, and the block appears inside, typed out
   if it holds <Typed>. Only transforms move per frame; every place on the page is measured before anything is written. */
export const CREW = [
  ["Grid", "#ffd43b"], ["Type", "#5ce08a"], ["Color", "#ffa94d"], ["Motion", "#ff8fc7"], ["Copy", "#4fd8e8"], ["Pixel", "#5ba6ff"],
  ["Ship", "#ff7a50"], ["Review", "#ff8787"], ["Mobile", "#b197fc"], ["Speed", "#b2f06b"], ["Lint", "#f4f4f6"], ["QA", "#d9c2ff"],
];
// where they rest, as a share of the screen: along the edges, out of the way of the words
const REST = [[0, 0.18], [1, 0.2], [0, 0.4], [1, 0.42], [0, 0.6], [1, 0.62], [0.2, 0.1], [0.74, 0.1], [0, 0.78], [1, 0.78], [0.13, 0.94], [0.72, 0.94]];
const ARROW = '<svg viewBox="0 0 20 22" width="20" height="22"><path d="M2 1.6 17.6 11l-7 1.5-3.4 6.6z" fill="var(--k)" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>';
const FACE = '<svg viewBox="0 0 16 12" width="16" height="12"><rect width="16" height="12" rx="4" fill="#0b0b14"/><circle cx="5" cy="6" r="1.7" fill="var(--k)"/><circle cx="11" cy="6" r="1.7" fill="var(--k)"/></svg>';

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const out = (t) => 1 - Math.pow(1 - t, 3);
const make = (cls, html = "") => { const el = document.createElement("div"); el.className = cls; el.innerHTML = html; return el; };
const px = (n) => n.toFixed(1);

/** What the bar at the bottom shows. */
export function createDesk() {
  const heard = new Set();
  let snap = { on: true, going: true, size: CREW.length, log: [] };
  return {
    get: () => snap,
    listen: (f) => { heard.add(f); return () => heard.delete(f); },
    set(v) { snap = { ...snap, ...v }; heard.forEach((f) => f()); },
    note(who, what) { this.set({ log: [...snap.log.slice(-23), { id: performance.now(), who, what }] }); },
  };
}

export function mountCrew({ root, air, floor, desk, still }) {
  const small = window.matchMedia("(max-width: 860px)").matches;
  const crew = CREW.slice(0, small ? 6 : 12).map(([name, color], i) => {
    const el = make("cw-hand", `<i class="cw-streak"></i><span class="cw-tag">${ARROW}<b>${FACE}${name}</b></span>`);
    const frame = make("cw-frame", "<b></b><i></i><i></i><i></i><i></i>");
    el.style.setProperty("--k", color);
    air.append(el);
    floor.append(frame);
    const side = i % 2 ? 1.08 : -0.12;
    return { i, name, el, frame, streak: el.firstChild, label: frame.firstChild, x: side * window.innerWidth, y: Math.random() * window.innerHeight, px: 0, py: 0, v: 0, job: null, hop: 0, spot: i, ox: 0, oy: 0 };
  });
  desk.set({ size: crew.length });
  const queue = [];
  const typing = new Set();
  const mouse = { x: -999, y: -999 };
  let on = !still, going = true, ready = false, W = window.innerWidth, meet = null, meetBox = null, lastMeet = 0, last = 0, lastGo = 0;

  /* ---- the words ---- */
  const typedIn = (el) => [...el.querySelectorAll("[data-typed]")];
  const write = (t, n) => { if (t.n === n) return; t.n = n; t.a.data = t.text.slice(0, n); t.b.data = t.text.slice(n); };
  const startTyping = (el) => {
    const parts = typedIn(el).map((s) => {
      const a = s.children[0], b = s.children[1];
      if (!a.firstChild) a.append("");
      return { a: a.firstChild, b: b.firstChild, text: s.dataset.typed, n: -1 };
    }).filter((t) => t.b);
    if (!parts.length) return 0;
    const len = Math.max(...parts.map((t) => t.text.length)), dur = Math.min(1100, 180 + len * 13);
    parts.forEach((t) => write(t, 0));
    el.dataset.typing = "";
    typing.add({ el, parts, t0: performance.now(), dur });
    return dur;
  };
  const endTyping = (w) => { w.parts.forEach((t) => write(t, t.text.length)); delete w.el.dataset.typing; typing.delete(w); };

  /* ---- the blocks ---- */
  const show = (el, plain) => { if (plain) el.dataset.plain = ""; el.dataset.built = "1"; };
  const enqueue = (el) => { if (el.dataset.built || queue.some((q) => q.el === el) || crew.some((c) => c.job?.el === el)) return; queue.push({ el, at: performance.now(), first: !!el.closest("[data-first]") }); };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const el = e.target;
      if (el.dataset.built) { io.unobserve(el); return; }
      if (!on || !going) { if (e.isIntersecting || e.boundingClientRect.top < 0) { show(el, true); io.unobserve(el); } return; }
      if (e.isIntersecting) { enqueue(el); io.unobserve(el); return; }
      if (e.boundingClientRect.bottom < 0) { show(el, true); io.unobserve(el); } // it went past before anybody got to it
    });
  }, { rootMargin: "0px 0px -7% 0px" });
  const watch = () => root.querySelectorAll("[data-b]:not([data-built])").forEach((el) => io.observe(el));
  const mo = new MutationObserver(watch);

  const take = (c, el, now, slow) => {
    const r = el.getBoundingClientRect(), y = r.top + window.scrollY;
    if (r.bottom < -80 || !r.width) { show(el, true); return; }
    const x0 = Math.max(8, r.left - 7), x1 = Math.min(W - 8, r.right + 7);
    const far = Math.hypot(x0 - c.x, r.top - c.y);
    const say = el.dataset.say || "placing";
    c.job = { el, x0, x1, y0: y - 5, y1: y + r.height + 5, sx: c.x, sy: c.y, t0: now, fly: Math.min(620, 230 + far * 0.32) * slow, pull: Math.min(420, 210 + (x1 - x0) * 0.16) * slow, step: 0, bend: (c.i % 2 ? 1 : -1) * Math.min(70, far * 0.12), say };
    c.label.textContent = `${c.name} · ${Math.round(r.width)} × ${Math.round(r.height)}`;
  };
  const release = (c) => { const j = c.job; c.job = null; c.frame.dataset.on = "0"; delete c.el.dataset.busy; c.hop = 0; if (j) desk.note(c.i, j.el.dataset.name || j.say); };

  const work = (c, now) => {
    const j = c.job, t = now - j.t0, top = view.y;
    if (j.step === 0) {
      const k = Math.min(1, t / j.fly), e = ease(k), b = Math.sin(k * Math.PI) * j.bend;
      c.x = j.sx + (j.x0 - j.sx) * e + b * 0.4;
      c.y = j.sy + (j.y0 - top - j.sy) * e - Math.abs(b);
      if (k === 1) { j.step = 1; j.t0 = now; c.frame.dataset.on = "1"; }
    } else if (j.step === 1) {
      const e = out(Math.min(1, t / j.pull)), w = (j.x1 - j.x0) * e, h = (j.y1 - j.y0) * e;
      c.x = j.x0 + w; c.y = j.y0 + h - top;
      c.frame.style.transform = `translate3d(${px(j.x0)}px,${px(j.y0)}px,0)`;
      c.frame.style.width = `${px(w)}px`; c.frame.style.height = `${px(h)}px`;
      if (t >= j.pull) { j.step = 2; j.t0 = now; j.hold = Math.max(240, startTyping(j.el) + 120); c.label.textContent = `${c.name} · ${j.say}`; show(j.el); }
    } else {
      c.x = j.x1 + Math.sin(now / 90 + c.i) * 1.6; c.y = j.y1 - top + Math.cos(now / 110 + c.i) * 1.6;
      if (t >= j.hold) release(c);
    }
  };
  const rest = (c, now, dt) => {
    let hx, hy;
    const vh = view.vh;
    if (meet) { // the last screen: everybody gathers around the dot
      const a = c.i * 2.4 + now / 5200, r = small ? 40 + (c.i % 3) * 17 : 74 + (c.i % 3) * 30;
      hx = meet.x + Math.cos(a) * r * (small ? 1.5 : 1.35) - 20; hy = meet.y + Math.sin(a) * r;
    } else {
      if (now > c.hop) { c.hop = now + 5200 + Math.random() * 5200; const s = Math.floor(Math.random() * REST.length); if (Math.random() < 0.5 && !crew.some((o) => o.spot === s)) c.spot = s; else if (Math.random() < 0.3) { const o = crew[Math.floor(Math.random() * crew.length)]; [c.spot, o.spot] = [o.spot, c.spot]; } }
      const [u, v] = REST[c.spot];
      hx = 12 + u * (small ? W - 38 : W - 118) + Math.sin(now / 1900 + c.i * 1.7) * (small ? 5 : 12);
      hy = v * vh + Math.cos(now / 2300 + c.i * 2.3) * (small ? 14 : 26) + (c.i % 4) * 10;
    }
    const dx = c.x - mouse.x, dy = c.y - mouse.y, d = Math.hypot(dx, dy) || 1, shy = d < 130 ? (130 - d) * 0.9 : 0;
    const k = 1 - Math.exp(-dt * 2.6);
    c.x += (hx + (dx / d) * shy - c.x) * k; c.y += (hy + (dy / d) * shy - c.y) * k;
  };

  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    typing.forEach((w) => { const k = (now - w.t0) / w.dur; if (k >= 1) endTyping(w); else w.parts.forEach((t) => write(t, Math.max(0, Math.floor(k * t.text.length)))); });
    if (!on || !going || !ready) return;
    // read first
    if (now - lastMeet > 160) {
      lastMeet = now;
      const el = root.querySelector("[data-meet]");
      const b = el?.getBoundingClientRect();
      meetBox = b && b.top < view.vh * 0.96 && b.bottom > 0 ? { x: b.left + b.width / 2, y: b.top + b.height / 2 + view.y } : null;
      root.dataset.met = meetBox ? "1" : "0";
    }
    meet = meetBox && { x: meetBox.x, y: meetBox.y - view.y };
    if (queue.length && now - lastGo > (queue[0].first ? 170 : 45)) {
      const q = queue[0], r = q.el.isConnected && crew.filter((c) => !c.job);
      if (!r) queue.shift();
      else if (r.length) {
        lastGo = now;
        const want = r.find((c) => c.name === q.el.dataset.b) || r[Math.floor(Math.random() * r.length)];
        queue.shift(); take(want, q.el, now, q.first ? 1.45 : 1);
      } else if (now - q.at > (q.first ? 6000 : 1500)) { queue.shift(); show(q.el, true); } // never let anybody wait for the show
    }
    crew.forEach((c) => {
      const [ox, oy] = [c.x, c.y];
      if (c.job) work(c, now); else rest(c, now, dt);
      const vx = c.x - ox, vy = c.y - oy, sp = Math.min(1, Math.hypot(vx, vy) / dt / 2400);
      c.v += (sp - c.v) * 0.45;
      c.el.style.transform = `translate3d(${px(c.x)}px,${px(c.y)}px,0)`;
      const len = c.v < 0.14 ? 0 : c.v;
      if (len || c.len) { c.streak.style.transform = `rotate(${px((Math.atan2(vy, vx) * 180) / Math.PI)}deg) scaleX(${len.toFixed(3)})`; c.len = len; }
      const flip = c.x > W - (small ? 74 : 92);
      if (flip !== c.flip) { c.flip = flip; c.el.dataset.flip = flip ? "1" : "0"; }
      if (!!c.job !== !!c.busy) { c.busy = !!c.job; if (c.busy) c.el.dataset.busy = ""; else delete c.el.dataset.busy; }
    });
  };

  const inView = () => [...root.querySelectorAll("[data-b]")].filter((el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight; });
  /** Everything that is half done is finished at once. */
  const finish = () => {
    [...typing].forEach(endTyping);
    queue.splice(0).forEach((q) => show(q.el, true));
    crew.forEach((c) => { if (c.job) { show(c.job.el, true); release(c); } });
    root.querySelectorAll("[data-b]:not([data-built])").forEach((el) => { show(el, true); io.unobserve(el); });
  };
  const again = () => { inView().forEach((el) => { delete el.dataset.built; delete el.dataset.plain; enqueue(el); }); };

  const onMove = (e) => { if (e.pointerType !== "mouse") return; mouse.x = e.clientX; mouse.y = e.clientY; };
  const onSize = () => { W = window.innerWidth; crew.forEach((c) => { if (c.job) { show(c.job.el, true); release(c); } }); };
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("resize", onSize);
  const off = onFrame(tick);
  // nobody starts before the opening screen has left
  let tries = 0;
  const wait = setInterval(() => {
    const l = document.querySelector("[data-cw-loader]");
    if (l && l.dataset.cwLoader !== "off" && tries++ < 80) return;
    clearInterval(wait);
    ready = true;
    root.dataset.ready = "1";
    if (!on) finish();
    watch();
    mo.observe(root, { childList: true, subtree: true });
  }, 60);
  if (!on) { root.dataset.off = "1"; desk.set({ on: false }); }

  return {
    toggle() { on = !on; root.dataset.off = on ? "0" : "1"; if (on) { going = true; root.dataset.stop = "0"; desk.set({ on, going }); again(); } else { finish(); desk.set({ on }); } },
    pause() {
      if (!on) { this.toggle(); return; }
      going = !going;
      root.dataset.stop = going ? "0" : "1";
      if (going) again(); else finish();
      desk.set({ going });
    },
    stop() {
      off(); io.disconnect(); mo.disconnect(); clearInterval(wait);
      [...typing].forEach(endTyping);
      window.removeEventListener("pointermove", onMove); window.removeEventListener("resize", onSize);
      crew.forEach((c) => { c.el.remove(); c.frame.remove(); });
    },
  };
}
