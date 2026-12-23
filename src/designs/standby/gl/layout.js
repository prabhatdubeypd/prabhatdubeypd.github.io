/* Where everybody stands, as parts of the stage: x of its width, feet and h of its height. Blur is in px on a stage
   900 px tall.
   queue:  the front one stands large near the middle, the line goes back and up to the right. Slot -1 is the way
           out: past the lens, larger and lower, not sideways.
   roll:   everybody at once. One bowed row, or on a narrow screen rows like a class photo.
   detail: one large in front, the others a soft cobalt queue behind it. */
const S0 = -1;
//              s = -1     0      1      2      3      4      5      6      7
const X =      [0.33, 0.53, 0.72, 0.822, 0.886, 0.926, 0.956, 0.98, 1.0];
const FEET =   [1.36, 0.955, 0.795, 0.7, 0.642, 0.606, 0.584, 0.569, 0.558];
const TALL =   [1.42, 0.845, 0.565, 0.415, 0.335, 0.285, 0.253, 0.232, 0.217];
const BLUR =   [15, 0, 1.6, 4.2, 7.5, 10.5, 13, 15, 17];
const HAZE =   [0, 0, 0.03, 0.1, 0.21, 0.33, 0.45, 0.57, 0.7];
const ALPHA =  [0, 1, 1, 1, 0.98, 0.92, 0.78, 0.5, 0];
const cl = (v) => Math.min(1, Math.max(0, v));

function sample(tab, s) {
  const f = s - S0, n = tab.length;
  if (f <= 0) return tab[0] + (tab[1] - tab[0]) * f;
  if (f >= n - 1) return tab[n - 1];
  const i = Math.floor(f), t = f - i, t2 = t * t, t3 = t2 * t;
  const p0 = tab[Math.max(0, i - 1)], p1 = tab[i], p2 = tab[i + 1], p3 = tab[Math.min(n - 1, i + 2)];
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}
export const queuePose = (s) => ({
  x: sample(X, s), feet: sample(FEET, s), h: Math.max(0.05, sample(TALL, s)), blur: Math.max(0, sample(BLUR, s)),
  haze: cl(sample(HAZE, s)), alpha: cl(sample(ALPHA, s)), duo: 0, z: -s,
});
/** How far project i stands behind the front one when the queue is at p. It leaves at -1.5 and joins again, unseen, at the back. */
export const slotOf = (i, p, n) => ((((i - p + 1.5) % n) + n) % n) - 1.5;
/** A short queue ends before the haze does: the last one fades instead of appearing. */
export const tailOf = (s, n) => cl((n - 1.5 - s) / 0.7);

export function rollPose(i, n, narrow) {
  const base = { blur: 0, haze: 0, alpha: 1, duo: 0 };
  if (narrow) {
    const cols = n > 9 ? 4 : 3, rows = Math.ceil(n / cols), r = Math.floor(i / cols);
    const inRow = Math.min(cols, n - r * cols), k = i - r * cols;
    return { ...base, x: 0.5 + ((k - (inRow - 1) / 2) / cols) * 0.94, feet: 0.94 - (rows - 1 - r) * (0.7 / rows), h: (0.7 / rows) * 0.94, z: 10 + r };
  }
  const u = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, bow = 1 - u * u;
  return { ...base, x: 0.5 + u * 0.42, feet: 0.79 + bow * 0.05, h: 0.4 + bow * 0.06, z: 10 + bow * 4 - u * 0.01 };
}
export function detailPose(i, sel, n, narrow) {
  if (i === sel) return { x: narrow ? 0.5 : 0.65, feet: 0.97, h: 0.9, blur: 0, haze: 0, alpha: 1, duo: 0, z: 100 };
  const k = ((((i - sel) % n) + n) % n) - 1, q = queuePose(0.9 + k * 0.62);
  return { x: q.x - 0.03, feet: q.feet - 0.035, h: q.h * 1.06, blur: q.blur + 9, haze: Math.min(1, q.haze + 0.28), alpha: q.alpha * 0.85, duo: 1, z: q.z };
}
export function mixPose(a, b, t) {
  const o = {};
  for (const k in b) o[k] = a[k] + (b[k] - a[k]) * t;
  return o;
}
