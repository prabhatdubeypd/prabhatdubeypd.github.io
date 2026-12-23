import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { boxOf, clamp, onFrame, view } from "../../motion";

/* One canvas for the whole page. It moves into whichever 3D stage is on screen, so it scrolls with the
   page like any other element, and nothing is drawn while no stage can be seen. */
let engine = null;
let users = 0;

function start() {
  const canvas = document.createElement("canvas");
  canvas.className = "ml-canvas";
  canvas.setAttribute("aria-hidden", "true");
  let gl;
  try {
    gl = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: "high-performance" });
  } catch {
    return { off: true };
  }
  gl.toneMapping = THREE.NoToneMapping;
  const stages = new Set();
  let env = null;
  const glow = () => {
    const pm = new THREE.PMREMGenerator(gl);
    env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    stages.forEach((s) => { if (s.view) s.view.scene.environment = env; });
  };
  glow();
  // the phone may take the graphics chip away for a moment; the light has to be made again afterwards
  canvas.addEventListener("webglcontextrestored", glow);

  const small = window.innerWidth < 768;
  let ratio = Math.min(window.devicePixelRatio || 1, small ? 1.6 : 1.75);
  const least = Math.min(ratio, small ? 1 : 0.75);
  let on = null, last = 0, w = 0, h = 0, slow = 0, seen = 0, calm = 0, y0 = 0;

  const build = (s) => {
    s.view = s.make(s.stage);
    s.view.scene.environment = env;
    s.view.scene.environmentIntensity = 0.42;
    s.view.scene.traverse((o) => { if (o.material?.map) gl.initTexture(o.material.map); });
    gl.compile(s.view.scene, s.view.camera);
  };
  const fit = (s) => {
    const [nw, nh] = [s.stage.clientWidth, s.stage.clientHeight];
    if (nw === w && nh === h && s.w === w && s.h === h && s.ratio === ratio) return;
    if (nw !== w || nh !== h || gl.getPixelRatio() !== ratio) { gl.setPixelRatio(ratio); gl.setSize(nw, nh, false); }
    [w, h] = [nw, nh];
    Object.assign(s, { w, h, ratio });
    s.view.camera.aspect = w / h;
    s.view.resize?.(w, h);
    s.view.camera.updateProjectionMatrix();
  };
  const stop = onFrame((now) => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    const gap = now - last;
    last = now;
    let best = null, most = 0, waiting = null;
    stages.forEach((s) => {
      const b = boxOf(s.track);
      const top = b.top - view.y, bottom = top + b.height;
      const share = Math.min(bottom, view.vh * 1.15) - Math.max(top, -view.vh * 0.1);
      if (share > most) { most = share; best = s; }
      if (!s.view && (!waiting || Math.abs(top) < Math.abs(waiting.top))) waiting = { s, top };
      s.p = clamp(-top / Math.max(1, b.height - view.vh));
      s.inn = clamp(1 - top / view.vh); // how far the stage has come up into the screen
    });
    // the other stages are made one at a time while the visitor is not scrolling, so no scroll has to wait for one
    calm = view.y === y0 ? calm + dt : 0;
    y0 = view.y;
    if (waiting && best?.view && calm > 0.7) { build(waiting.s); calm = 0.3; }
    if (!best) {
      if (waiting && Math.abs(waiting.top) < view.vh * 2) build(waiting.s);
      return;
    }
    if (!best.view) build(best);
    if (on !== best) { best.stage.prepend(canvas); on = best; }
    fit(best);
    best.view.update({ now: now / 1000, dt, p: best.p, inn: best.inn, w, h });
    gl.render(best.view.scene, best.view.camera);
    // a machine that cannot keep up gets fewer pixels, never fewer frames
    if (gap < 200 && ++seen > 40) {
      slow = slow * 0.95 + (gap > 24 ? 1 : 0) * 0.05;
      if (slow > 0.22 && ratio > least) { ratio = Math.max(least, ratio - 0.25); slow = 0; seen = 0; }
    }
  });

  return {
    add(s) { stages.add(s); return () => { stages.delete(s); if (on === s) { on = null; canvas.remove(); } s.view?.dispose?.(); }; },
    end() { stop(); env.dispose(); gl.dispose(); gl.forceContextLoss(); canvas.remove(); },
  };
}

/** Puts a 3D view on a stage. Returns how to take it off again, or null when this browser has no WebGL. */
export function mount(track, stage, make) {
  engine ||= start();
  if (engine.off) return null;
  users += 1;
  const mine = engine;
  const remove = mine.add({ track, stage, make });
  return () => {
    remove();
    users -= 1;
    setTimeout(() => { if (!users && engine === mine) { engine = null; mine.end(); } }, 400);
  };
}
