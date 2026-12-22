/* Where the hero's cards sit in each state, in stage pixels. Ratios are set against a 1440 x 850 screen. */
export const COUNT = 7;
export const LEAD = COUNT - 1; // the card that flies in and stays on top

export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const remap = (v, a, b) => clamp01((v - a) / (b - a));
export const smooth = (t) => t * t * (3 - 2 * t);
const easeOut = (n) => (t) => 1 - (1 - t) ** n;

export function mix(a, b, t) {
  const out = {};
  for (const k in a) out[k] = lerp(a[k], b[k], t);
  return out;
}

export function measure(W, H, fanCy) {
  const mobile = W < 768;
  const card = mobile ? Math.min(W * 0.38, H * 0.21) : Math.min(W * 0.155, H * 0.26);
  const card2 = mobile ? Math.min(W * 0.5, H * 0.25) : Math.min(W * 0.194, H * 0.33);
  return {
    W, H, mobile, card, card2,
    base: Math.ceil(Math.max(card * 1.08, card2 * 1.05)), // every card is this big and scales down
    step: card * (mobile ? 0.28 : 0.55), fanCx: W / 2, fanCy,
    x0: mobile ? W * 0.06 + card2 / 2 : W * 0.472, y0: mobile ? H * 0.71 : H * 0.694, // first place of the cascade
    dx: mobile ? W * 0.13 : W * 0.127, dy: mobile ? H * 0.035 : H * 0.071,
  };
}

/** The fan at rest: a hand of cards, edges leaning out and turned towards the middle. */
export function fanPose(g, i) {
  const t = (i - LEAD / 2) / (LEAD / 2);
  return { x: g.fanCx + (i - LEAD / 2) * g.step, y: g.fanCy + t * t * g.card * 0.1, size: g.card, rx: 4, ry: -t * 16, rz: t * 5, o: 1 };
}
/** Place `s` of the cascade: 0 is top left, higher ones run down and off the page. */
export const slotPose = (g, s) => ({ x: g.x0 + s * g.dx, y: g.y0 + s * g.dy, size: g.card2, rx: 0, ry: 0, rz: 0, o: 1 });
export const stackPose = (g) => ({ x: g.x0, y: g.y0, size: g.card2 * 0.74, rx: 0, ry: 0, rz: 0, o: 1 });

/* The entrance: the lead card rises from below, lands, then the hand fans out (seconds). */
export const INTRO_DONE = 2.3;
export function introPose(g, i, t) {
  const fly = easeOut(3)(clamp01((t - 0.12) / 1));
  const turn = easeOut(2)(clamp01((t - 0.12) / 1.35));
  const peek = easeOut(3)(clamp01((t - 1.05) / 0.3));
  const behind = LEAD - i;
  const held = {
    x: lerp(g.fanCx - g.W * 0.03, g.fanCx, fly) - behind * g.card * 0.03 * peek,
    y: lerp(g.H + g.card * 0.8, g.fanCy, fly) - behind * g.card * 0.008 * peek,
    size: g.card, rx: lerp(38, 0, fly), ry: lerp(-18, 0, fly), rz: lerp(-24, 0, turn), o: i === LEAD ? 1 : peek,
  };
  const spread = easeOut(4)(clamp01((t - 1.3) / 0.95));
  return spread > 0 ? mix(held, fanPose(g, i), spread) : held;
}
