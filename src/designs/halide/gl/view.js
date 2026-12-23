import { SHAPES } from "./shapes.js";

/* What the page tells the canvas, and back. One plain object, changed every frame, never React state. */
export const HOLD = 0.46; // how long a subject holds still before it starts to become the next one
const RAD = Math.tan(Math.PI / 8); // half of the camera's 45 degrees
const NEED = [3.9, 1.5, 4.7, 3.15, 3.3]; // half the width each subject wants to be seen in
const OPEN = 1.42; // radius of the iris opening

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (x) => x * x * (3 - 2 * x);
/** Easing that feels the same at 60 and at 144 pictures a second. */
export const damp = (now, to, k, dt) => now + (to - now) * (1 - Math.exp(-k * dt));
/** The words of a section leave with the scroll; they arrive on their own. */
export const wordsAt = (local) => 1 - ease(clamp((local - 0.44) / 0.24));

export const createView = (still) => ({
  still, raw: 0, at: 0, local: 0, morph: 0, speed: 0, intro: still ? 1 : 0, go: still, shut: 0,
  px: 0, py: 0, sx: 0, sy: 0, dwell: 0, w: 1, h: 1, camZ: SHAPES[0].camZ,
});

export function scrollTo(v, raw) {
  const r = clamp(raw, 0, SHAPES.length);
  v.raw = raw;
  v.at = Math.min(SHAPES.length - 1, Math.floor(r));
  v.local = clamp(r - v.at);
  v.morph = ease(clamp((v.local - HOLD) / (1 - HOLD)));
}

const LIFT = [0.7, 0, 0.3, 0.55, 0]; // on tall screens the words below need more room
export const liftOf = (v, i) => (v.w < v.h ? LIFT[i] : 0);
export const fitOf = (v, i) => Math.min(1, (RAD * SHAPES[i].camZ * v.w) / v.h / NEED[i]);
/** Where the opening of the iris is on the screen, in pixels. */
export function irisOf(v) {
  const s = SHAPES[4], px = v.h / 2 / (RAD * s.camZ);
  return { x: v.w / 2, y: v.h / 2 - s.originY * px, r: OPEN * fitOf(v, 4) * px };
}
export { RAD };
