/* A pendulum on a rope that cannot stretch but can go slack, with a solid body hanging from its end.
   Two points in screen pixels (y points down): A is the end of the rope, C is the middle of the body.
   A gentle push keeps the swing at the height the page asks for. */
const wrap = (a) => (a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a);
const slowDown = (p, old, max) => {
  const [vx, vy] = [p.x - old.x, p.y - old.y], v = Math.hypot(vx, vy);
  if (v > max) { old.x = p.x - (vx * max) / v; old.y = p.y - (vy * max) / v; }
};
const LIGHT = 0.32; // weight of the rope's end, against 1 for the body

export default class Pendulum {
  P = { x: 0, y: -800 }; // where the rope is tied
  L = 1400; g = 7000; d = 60;
  A = { x: 0, y: 0 }; Ap = { x: 0, y: 0 }; C = { x: 0, y: 0 }; Cp = { x: 0, y: 0 };
  amp = 0.3; drive = true; air = 0.035;
  hand = null; // { x, y, ox, oy, k } while somebody holds the body
  theta = 0; omega = 0; phi = 0; phiDot = 0; snapped = false; tight = true;

  place(theta, r, body = theta) {
    const { P } = this;
    this.A = { x: P.x + Math.sin(theta) * r, y: P.y + Math.cos(theta) * r };
    this.C = { x: this.A.x + Math.sin(body) * this.d, y: this.A.y + Math.cos(body) * this.d };
    this.Ap = { ...this.A }; this.Cp = { ...this.C };
    this.theta = theta; this.phi = body; this.omega = 0; this.phiDot = 0;
  }
  get reach() { return Math.hypot(this.A.x - this.P.x, this.A.y - this.P.y); }

  step(dt) {
    if (!(dt > 0)) return; // the very first frame can take no time at all
    const h = Math.min(dt, 1 / 30) / 6;
    for (let i = 0; i < 6; i++) this.part(h);
  }
  part(h) {
    const { A, Ap, C, Cp, P, g, L } = this;
    let ax = 0, ay = g;
    if (this.drive && !this.hand && this.reach >= L * 0.985) {
      const c = Math.cos(this.theta) - (this.omega * this.omega * L) / (2 * g);
      const now = Math.acos(Math.max(-1, Math.min(1, c)));
      const miss = this.amp - now;
      const way = now < 0.015 ? 1 : Math.sign(this.omega) || 1;
      const push = Math.max(-0.22 * g, Math.min(0.22 * g, (way * (miss > 0 ? 2.4 : 0.55) * miss * g * 1.57) / Math.max(0.5, Math.sqrt(g / L))));
      ax += Math.cos(this.theta) * push;
      ay -= Math.sin(this.theta) * push;
    }
    const air = Math.exp(-this.air * h);
    const va = [(A.x - Ap.x) * air, (A.y - Ap.y) * air], vc = [(C.x - Cp.x) * air, (C.y - Cp.y) * air];
    // calms the body's own wobble without slowing the swing
    const rx = C.x - A.x, ry = C.y - A.y;
    const calm = (this.phiDot - this.omega) * h * (1 - Math.exp(-2.4 * h));
    vc[0] -= ry * calm; vc[1] += rx * calm;
    Ap.x = A.x; Ap.y = A.y; Cp.x = C.x; Cp.y = C.y;
    A.x += va[0] + ax * h * h; A.y += va[1] + ay * h * h;
    C.x += vc[0] + ax * h * h; C.y += vc[1] + ay * h * h;

    for (let i = 0; i < 3; i++) {
      if (this.hand) {
        const k = 1 - Math.exp(-this.hand.k * h);
        C.x += (this.hand.x + this.hand.ox - C.x) * k;
        C.y += (this.hand.y + this.hand.oy - C.y) * k;
      }
      const dx = C.x - A.x, dy = C.y - A.y, dist = Math.hypot(dx, dy) || 1e-6, off = (dist - this.d) / dist;
      A.x += (dx * off) / (1 + LIGHT); A.y += (dy * off) / (1 + LIGHT);
      C.x -= (dx * off * LIGHT) / (1 + LIGHT); C.y -= (dy * off * LIGHT) / (1 + LIGHT);
      const r = this.reach;
      if (r > L) { A.x = P.x + ((A.x - P.x) * L) / r; A.y = P.y + ((A.y - P.y) * L) / r; }
    }
    slowDown(A, Ap, 5200 * h);
    slowDown(C, Cp, 5200 * h);

    const th = Math.atan2(A.x - P.x, A.y - P.y), ph = Math.atan2(C.x - A.x, C.y - A.y);
    this.omega = wrap(th - this.theta) / h; this.theta = th;
    this.phiDot = wrap(ph - this.phi) / h; this.phi = ph;
    const tight = this.reach >= L * 0.999;
    if (tight && !this.tight) this.snapped = true;
    this.tight = tight;
  }
}
