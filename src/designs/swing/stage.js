import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { MAKE } from "./objects";
import Pendulum from "./physics";
import Rope from "./rope";

const PERIOD = 3; // seconds for one swing there and back
const WALL = 74; // how far behind the object its shadow falls
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

/** Draws the rope and what hangs on it, and tells the page every frame where the rope is (onLine). */
export default class Stage {
  sim = new Pendulum();
  rope = new Rope();
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(18, 1, 10, 40000);
  tilt = new THREE.Group();
  turn = new THREE.Group();
  made = new Map();
  obj = null; boxes = null; rest = false; phase = "idle"; t = 0; twist = 0; twistV = 0; cool = 0; slow = 0; seen = 0; W = 1; H = 1; S = 1;

  constructor(host, onLine) {
    this.host = host;
    this.onLine = onLine;
    this.canvas = Object.assign(document.createElement("canvas"), { className: "sw-canvas" });
    host.appendChild(this.canvas);
    try {
      const gl = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
      gl.setClearColor(0, 0);
      gl.toneMapping = THREE.NeutralToneMapping;
      gl.shadowMap.enabled = true;
      gl.shadowMap.type = THREE.VSMShadowMap;
      this.gl = gl;
      this.glow();
      this.canvas.addEventListener("webglcontextrestored", this.glow);
    } catch { this.gl = null; } // no 3D here: the page draws a plain line instead (see Swing.jsx)
    this.ratio = Math.min(window.devicePixelRatio || 1, 1.75);

    this.sun = new THREE.DirectionalLight("#fff6ea", 2.3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    Object.assign(this.sun.shadow, { radius: 7, blurSamples: 14, bias: -0.0004 });
    this.sun.position.set(-0.3, 0.6, 1).normalize().multiplyScalar(3000);
    const rim = new THREE.DirectionalLight("#ffffff", 0.7);
    rim.position.set(900, 300, -400);
    this.wall = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: 0.32 }));
    this.wall.receiveShadow = true;
    this.wall.position.z = -WALL;
    this.tilt.add(this.turn);
    this.scene.add(this.sun, this.sun.target, rim, new THREE.HemisphereLight("#ffffff", "#7c766c", 0.55), this.wall, this.rope.group, this.tilt);

    this.resize();
    this.eye = new ResizeObserver(() => this.resize());
    this.eye.observe(host);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }
  glow = () => {
    const pm = new THREE.PMREMGenerator(this.gl);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.035).texture;
    this.scene.environmentIntensity = 0.9;
    pm.dispose();
  };

  resize() {
    this.W = Math.max(1, this.host.clientWidth);
    this.H = Math.max(1, this.host.clientHeight);
    const { W, H, camera: cam } = this;
    if (this.gl) { this.gl.setPixelRatio(this.ratio); this.gl.setSize(W, H, false); }
    cam.aspect = W / H;
    cam.position.z = H / 2 / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)); // one unit is one pixel of the page
    cam.far = cam.position.z + 4000;
    cam.updateProjectionMatrix();
    this.wall.scale.set(W * 1.6, H * 1.6, 1);
    Object.assign(this.sun.shadow.camera, { left: -W * 0.72, right: W * 0.72, top: H * 0.8, bottom: -H * 0.8, near: 1000, far: 5200 });
    this.sun.shadow.camera.updateProjectionMatrix();
    this.layout();
  }

  /** Where the rope is tied, how long it is and how far it swings: all worked out from the page and its words. */
  layout() {
    const { W, H, sim, obj } = this;
    const k = lerp(0.72, 1.05, clamp((W / H - 0.55) / 0.9, 0, 1));
    this.S = clamp(H / 900, 0.4, 1.3) * (W < 640 ? 0.95 : 1.42);
    const still = this.rest && this.boxes; // standing still: hang beside the words, not across them
    sim.P = { x: still ? Math.max(W * (W < 640 ? 0.12 : 0.1), this.boxes.left - W * 0.06) : W / 2, y: -k * H };
    this.L0 = (this.restY ?? 0.36) * H - sim.P.y;
    this.Lmin = Math.max(20, -sim.P.y - (obj?.length ?? 160) * this.S - 60);
    sim.g = (4 * Math.PI * Math.PI * this.L0) / (PERIOD * PERIOD);
    sim.d = (obj?.com ?? 70) * this.S;
    sim.air = this.rest ? 1.4 : 0.035;
    sim.drive = !this.rest;
    this.aim();
    if (!obj) return;
    this.turn.scale.setScalar(this.S);
    this.rope.style(obj.rope, this.S);
    if (this.phase === "idle") { sim.L = this.L0; sim.place(this.rest ? 0 : sim.theta, this.L0); }
  }
  /** How far it has to swing so that the rope passes over all the words, without leaving the page. */
  aim() {
    const { sim, boxes: b, W } = this, m = W * 0.03;
    const far = b ? Math.max(b.right + m - sim.P.x, sim.P.x - b.left + m) / Math.max(1, b.top - sim.P.y) : 0.3;
    sim.amp = clamp(Math.atan(far) + 0.025, 0.12, Math.min(0.62, Math.asin(clamp((W * 0.48) / this.L0, 0.05, 0.95))));
  }
  setBoxes(b) { this.boxes = b; if (this.rest) this.layout(); else this.aim(); }
  setRest(on) { if (this.rest !== on) { this.rest = on; this.layout(); } }

  /* ---- changing what hangs there ---- */
  get(kind) {
    if (!this.made.has(kind)) this.made.set(kind, MAKE[kind]());
    return this.made.get(kind);
  }
  /** Pulls the present object up out of sight, tells the page, and drops the new one in. */
  show(kind, info, swap) {
    this.next = { kind, info, swap };
    if (!this.obj) this.hang();
    else if (this.phase !== "up") { this.phase = "up"; this.pt = 0; this.from = this.sim.L; this.sim.hand = null; }
  }
  hang() {
    const { kind, info, swap } = this.next;
    this.next = null;
    swap?.();
    if (this.obj) this.turn.remove(this.obj.group);
    this.obj = this.get(kind);
    this.obj.set?.(info);
    this.turn.add(this.obj.group);
    this.phase = "down";
    this.pt = 0;
    this.layout();
    this.sim.L = this.Lmin;
    this.sim.place(this.rest ? 0 : -Math.max(0.35, this.sim.amp * 1.6), this.Lmin * 0.9);
    this.twist = (Math.random() - 0.5) * 0.6;
  }
  /** Tells the object something new (the time on the sign, for example). */
  tell(info) { this.obj?.set?.(info); }
  /** The rope sweeps right across the page, so the left side fills it. */
  sweep(done) {
    this.sim.hand = null;
    this.phase = "sweep"; this.pt = 0; this.from = this.sim.theta; this.done = done;
  }
  /** Makes the other objects while nothing is happening, so changing never has to wait. */
  async prepare(kinds) {
    for (const kind of kinds) {
      await new Promise((ok) => (window.requestIdleCallback ? requestIdleCallback(ok, { timeout: 600 }) : setTimeout(ok, 120)));
      if (this.dead || !this.gl) return;
      if (this.made.has(kind)) continue;
      const { group } = this.get(kind);
      group.traverse((o) => { if (o.material?.map) this.gl.initTexture(o.material.map); });
      await this.gl.compileAsync(group, this.camera, this.scene).catch(() => {});
    }
  }

  /* ---- the visitor's hand ---- */
  hit(x, y) {
    if (!this.obj || this.phase !== "idle") return false;
    const { A, phi } = this.sim, [dx, dy] = [Math.sin(phi), Math.cos(phi)], [rx, ry] = [x - A.x, y - A.y];
    const along = rx * dx + ry * dy;
    return along > -14 && along < this.obj.length * this.S + 12 && Math.abs(rx * dy - ry * dx) < this.obj.half * this.S + 14;
  }
  grab(x, y) {
    if (!this.hit(x, y)) return false;
    const { C } = this.sim;
    this.sim.hand = { x, y, ox: C.x - x, oy: C.y - y, k: 28 };
    return true;
  }
  move(x, y) { if (this.sim.hand) Object.assign(this.sim.hand, { x, y }); }
  drop() {
    if (!this.sim.hand) return;
    this.twistV += clamp((this.sim.C.x - this.sim.Cp.x) * 1.26, -7, 7);
    this.sim.hand = null;
  }
  /** A quick swipe of the mouse knocks it, without holding it. */
  brush(x, y, vx, vy) {
    const speed = Math.hypot(vx, vy);
    if (this.cool > 0 || speed < 260 || this.sim.hand || !this.hit(x, y)) return;
    const f = (Math.min(1, 1500 / speed) * 0.42) / 360;
    this.sim.Cp.x -= vx * f;
    this.sim.Cp.y -= vy * f * 0.5;
    this.twistV += clamp(vx * 0.002, -4, 4);
    this.cool = 0.28;
  }

  frame = (now) => {
    if (this.dead) return;
    this.raf = requestAnimationFrame(this.frame);
    const gap = now - this.last, dt = clamp(gap / 1000, 0, 0.05);
    const { sim, obj } = this;
    this.last = now;
    this.t += dt;
    this.cool = Math.max(0, this.cool - dt);
    if (this.phase !== "idle") this.pt += dt;
    if (this.phase === "up") {
      const p = Math.min(1, this.pt / 0.45);
      sim.L = lerp(this.from, this.Lmin, p * p * p);
      sim.drive = false;
      if (p === 1) this.hang();
    } else if (this.phase === "down") {
      const p = Math.min(1, this.pt / 1.1);
      sim.L = lerp(this.Lmin, this.L0, 1 - Math.pow(1 - p, 3));
      sim.drive = p > 0.75 && !this.rest;
      if (p === 1) { this.phase = "idle"; sim.L = this.L0; }
    }
    if (this.phase === "sweep") {
      const p = Math.min(1, this.pt / 0.75), e = p * p * (3 - 2 * p), was = sim.theta;
      sim.place(lerp(this.from, 1.15, e), sim.L, lerp(this.from, 1.15, e) - 0.5 * Math.sin(p * Math.PI));
      sim.omega = (sim.theta - was) / Math.max(dt, 0.001);
      if (p === 1 && this.done) { const { done } = this; this.done = null; done(); }
    } else sim.step(dt);

    if (obj) {
      const aim = obj.twist * (0.55 * Math.sin(this.t * 0.83) + 0.22 * Math.sin(this.t * 0.31 + 1.3)) * (this.rest ? 0.4 : 1);
      if (sim.snapped) this.twistV += (Math.random() - 0.5) * 5;
      sim.snapped = false;
      this.twistV += (-(this.twist - aim) * (sim.tight ? 6 : 1.5) - this.twistV * (sim.tight ? 1.7 : 0.4)) * dt;
      this.twist += this.twistV * dt;
      obj.update?.(dt, sim, this.t);
      if (this.gl) {
        this.tilt.position.set(sim.A.x - this.W / 2, this.H / 2 - sim.A.y, 0);
        this.tilt.rotation.z = sim.phi;
        this.turn.rotation.set(0.05 * Math.sin(this.t * 0.6) - clamp(sim.omega * 0.03, -0.2, 0.2), this.twist, 0);
        this.rope.update(sim.P, sim.A, sim.L, dt, sim.g, this.W, this.H);
        this.gl.render(this.scene, this.camera);
      }
    }
    this.onLine(sim, this.W, this.H, this.phase);
    // a machine that cannot keep up gets fewer pixels, never fewer frames
    if (this.gl && gap < 200 && ++this.seen > 50) {
      this.slow = this.slow * 0.95 + (gap > 24 ? 0.05 : 0);
      if (this.slow > 0.25 && this.ratio > 0.8) { this.ratio = Math.max(0.8, this.ratio - 0.25); this.gl.setPixelRatio(this.ratio); this.slow = 0; this.seen = 0; }
    }
  };

  dispose() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.eye.disconnect();
    this.made.forEach((o) => { o.dispose?.(); o.group.traverse((n) => { n.geometry?.dispose(); [n.material].flat().forEach((m) => { m?.map?.dispose(); m?.dispose(); }); }); });
    this.rope.dispose();
    this.wall.geometry.dispose();
    this.wall.material.dispose();
    this.scene.environment?.dispose();
    this.gl?.dispose();
    this.gl?.forceContextLoss();
    this.canvas.remove();
  }
}
