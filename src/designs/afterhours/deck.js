import { boxOf, onFrame, view } from "../motion";
import { COUNT, INTRO_DONE, LEAD, clamp01, fanPose, introPose, mix, remap, slotPose, smooth, stackPose } from "./geometry";
import { put } from "./hooks";

// scroll beats, in screen heights (the stage is pinned for 1.8 of them)
const BEATS = { foldFrom: 0.06, foldTo: 0.85, swapAt: 0.9, deskOn: 0.92, deskOff: 0.85, deskRise: 1.1, spreadFrom: 1.0, spreadTo: 1.75, extrasOn: 0.92 };
const LAG = 0.025; // the deck opens like an accordion: near cards land a touch first

/** Where card `i` sits for a carousel shift. Wrapping cards fade out past the end and back in at the start. */
function slotOf(i, shift) {
  const s = (((i + shift) % COUNT) + COUNT) % COUNT;
  if (s <= LEAD) return { pos: s, a: 1, z: s };
  const u = s - LEAD;
  return u < 0.5 ? { pos: LEAD + u * 2, a: 1 - u * 2, z: COUNT } : { pos: -1 + (u - 0.5) * 2, a: (u - 0.5) * 2, z: -1 };
}

/**
 * Poses the seven cards every frame: entrance, hover and tilt, fold, cascade.
 * `els` holds the elements; `input` holds refs { geo, start, shift } and { still, onPick(index, set) }.
 */
export function runDeck(els, input) {
  const { stage } = els; // kept here: the page may already be gone when this is cleaned up
  const hov = new Float32Array(COUNT);
  const zNow = new Array(COUNT).fill(null);
  const pointer = { x: 0, y: 0, inside: false };
  const tilt = { x: 0, y: 0 };
  let shift = 0, swapped = false, deskOn = false, extrasOn = false, last = 0, hot = -1;
  let q1 = 0, q2 = 0, live = 0, slots = [];

  const near = (p, x, y, half) => Math.abs(x - p.x) < half && Math.abs(y - p.y) < half;
  // tested against where a card rests, not where it was lifted to, so it never flickers
  const hitAt = (x, y) => {
    const g = input.geo.current;
    if (!g) return -1;
    if (q1 < 0.04 && live > 0.5) {
      for (let i = LEAD; i >= 0; i--) if (near(fanPose(g, i), x, y, g.card / 2)) return i;
    } else if (q2 > 0.96) {
      const order = slots.map((s, i) => ({ i, ...s })).sort((a, b) => b.z - a.z);
      for (const s of order) if (s.a > 0.5 && near(slotPose(g, s.pos), x, y, g.card2 / 2)) return s.i;
    }
    return -1;
  };

  const move = (e) => {
    if (e.pointerType === "touch") return;
    pointer.x = e.clientX; pointer.y = e.clientY;
    pointer.inside = stage.contains(e.target);
  };
  const leave = () => { pointer.inside = false; };
  const click = (e) => {
    if (e.target.closest("a, button")) return;
    const i = hitAt(e.clientX, e.clientY);
    if (i >= 0) input.onPick(i, swapped ? 1 : 0);
  };
  window.addEventListener("pointermove", move, { passive: true });
  document.documentElement.addEventListener("pointerleave", leave);
  stage.addEventListener("click", click);

  const stop = onFrame((now) => {
    const g = input.geo.current;
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    if (!g) return;
    const y = view.y - boxOf(els.track).top;
    const v = y / g.H;
    if (v > 3) return; // scrolled away
    q1 = smooth(remap(v, BEATS.foldFrom, BEATS.foldTo));
    q2 = remap(v, BEATS.spreadFrom, BEATS.spreadTo);
    const t = input.still ? 99 : input.start.current == null ? 0 : (now - input.start.current) / 1000;
    live = clamp01((t - INTRO_DONE + 0.4) / 0.6);

    // the carousel springs towards its target, and goes home once you scroll back up
    if (q2 < 0.9) input.shift.current = Math.round(shift / COUNT) * COUNT;
    shift += (input.shift.current - shift) * (1 - Math.exp(-dt * 7));
    if (Math.abs(input.shift.current - shift) < 0.0005) shift = input.shift.current;
    slots = Array.from({ length: COUNT }, (_, i) => slotOf(i, shift));

    const k = 1 - Math.exp(-dt * 6);
    tilt.x += ((pointer.inside ? (pointer.x / g.W) * 2 - 1 : 0) - tilt.x) * k;
    tilt.y += ((pointer.inside ? (pointer.y / g.H) * 2 - 1 : 0) - tilt.y) * k;
    const hit = pointer.inside ? hitAt(pointer.x, pointer.y) : -1;
    if ((hit >= 0) !== (hot >= 0)) stage.style.cursor = hit >= 0 ? "pointer" : "";
    hot = hit;
    const kh = 1 - Math.exp(-dt * 11);
    for (let i = 0; i < COUNT; i++) hov[i] += ((i === hit ? 1 : 0) - hov[i]) * kh;

    const w = input.still ? 0 : (1 - q1) * live;
    const len = Math.hypot(g.dx, g.dy), ux = g.dx / len, uy = g.dy / len, B = g.base;
    for (let i = 0; i < COUNT; i++) {
      let p = introPose(g, i, t);
      if (w > 0) {
        let push = 0;
        for (let j = 0; j < COUNT; j++) if (j !== i && hov[j] > 0.001) push += (hov[j] * Math.sign(i - j) * g.card * 0.16) / Math.abs(i - j);
        const lift = hov[i] * w;
        p.x += push * w + tilt.x * 10 * w;
        p.y += -lift * g.card * 0.12 + tilt.y * 6 * w + Math.sin(now * 0.0011 + i * 0.9) * g.card * 0.012 * w;
        p.rz *= 1 - 0.7 * lift;
        p.ry = p.ry * (1 - 0.6 * lift) + tilt.x * 7 * w;
        p.rx += -tilt.y * 6 * w;
        p.size *= 1 + 0.06 * lift;
      }
      if (q1 > 0) p = mix(p, stackPose(g), q1);
      const slot = slots[i];
      if (q2 > 0) {
        const c = slotPose(g, slot.pos);
        c.o = slot.a;
        // a hovered card rises; those in front slide down the diagonal to show more of it
        let push = 0;
        for (let j = 0; j < COUNT; j++) if (j !== i && hov[j] > 0.001 && slot.pos > slots[j].pos) push += hov[j] * g.card2 * 0.2;
        c.x += push * ux - hov[i] * g.card2 * 0.03;
        c.y += push * uy - hov[i] * g.card2 * 0.07;
        c.size *= 1 + 0.035 * hov[i];
        p = mix(p, c, smooth(clamp01((q2 - Math.max(0, slot.pos) * LAG) / (1 - LEAD * LAG))));
      }
      const el = els.cards[i];
      put(el, "transform", `translate3d(${(p.x - B / 2).toFixed(2)}px,${(p.y - B / 2).toFixed(2)}px,0) perspective(900px) rotateX(${p.rx.toFixed(2)}deg) rotateY(${p.ry.toFixed(2)}deg) rotateZ(${p.rz.toFixed(2)}deg) scale(${(p.size / B).toFixed(4)})`);
      put(el, "opacity", p.o.toFixed(2));
      const z = q2 > 0.5 ? Math.round((slot.z + 2) * 10) : i * 10 + (hov[i] > 0.35 && q1 < 0.5 ? 200 : 0);
      if (z !== zNow[i]) { el.style.zIndex = z; zNow[i] = z; }
      // light rolls across a card as it turns
      put(els.sheens[i], "transform", `translate3d(${((p.ry * -1.6 + p.rz * 1.2) * B * 0.012).toFixed(0)}px,0,0)`);
      const show = hov[i] * (q1 < 0.04 || q2 > 0.96 ? 1 : 0);
      put(els.captions[i], "opacity", show.toFixed(2));
      put(els.captions[i], "transform", `translate3d(0,${((1 - show) * 10).toFixed(1)}px,0)`);
    }

    // while the deck is folded flat, the hidden cards change to the second set
    const swap = v > BEATS.swapAt;
    if (swap !== swapped) { swapped = swap; els.deck.dataset.set = swap ? "2" : "1"; }
    put(els.hero, "transform", `translate3d(0,${(-Math.max(0, y)).toFixed(1)}px,0)`);
    put(els.hero, "visibility", v > 1.3 ? "hidden" : "visible");
    const on = deskOn ? v > BEATS.deskOff : v > BEATS.deskOn;
    if (on !== deskOn) { deskOn = on; els.desk.dataset.on = on ? "1" : "0"; }
    put(els.desk, "transform", `translate3d(0,${((1 - smooth(remap(v, BEATS.deskOff, BEATS.deskRise))) * g.H * 0.05).toFixed(1)}px,0)`);
    const ex = q2 > BEATS.extrasOn;
    if (ex !== extrasOn) { extrasOn = ex; els.extras.dataset.on = ex ? "1" : "0"; }
  });

  return () => {
    stop();
    window.removeEventListener("pointermove", move);
    document.documentElement.removeEventListener("pointerleave", leave);
    stage.removeEventListener("click", click);
  };
}
