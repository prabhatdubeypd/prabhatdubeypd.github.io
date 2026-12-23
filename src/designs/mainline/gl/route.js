import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { clamp } from "../../motion";
import { damp, frame, free, inOut, lerp, lights, makeWord, paintMat } from "./kit";

const LEG = 15; // from one stop to the next
/** The line on the ground: straight runs joined by the 45° bends of a metro map. */
function layLine(stops) {
  const pts = [[0, 10]];
  let x = 0, z = 10 - LEG * 0.55;
  for (let i = 0; i < stops + 1; i++) {
    pts.push([x, z + 1]); // the end of a straight run, where a station stands
    const side = i % 2 ? -4.5 : 4.5;
    pts.push([x, z - 4], [x + side, z - 8.5]);
    x += side; z -= LEG;
  }
  pts.push([x, z - 14]);
  const v = pts.map(([a, b]) => new THREE.Vector3(a, 0, b));
  const path = new THREE.CurvePath();
  let from = v[0];
  for (let i = 1; i < v.length - 1; i++) {
    const cut = 1.6, a = v[i].clone().lerp(v[i - 1], Math.min(0.45, cut / v[i].distanceTo(v[i - 1]))), b = v[i].clone().lerp(v[i + 1], Math.min(0.45, cut / v[i].distanceTo(v[i + 1])));
    path.add(new THREE.LineCurve3(from, a)); path.add(new THREE.QuadraticBezierCurve3(a, v[i], b));
    from = b;
  }
  path.add(new THREE.LineCurve3(from, v.at(-1)));
  return path;
}
function ribbon(points, width, y, shift = 0) {
  const pos = [], idx = [], d = new THREE.Vector3();
  points.forEach((p, i) => {
    d.subVectors(points[Math.min(points.length - 1, i + 1)], points[Math.max(0, i - 1)]).normalize();
    for (const s of [-1, 1]) pos.push(p.x - d.z * (shift + (s * width) / 2), y, p.z + d.x * (shift + (s * width) / 2));
    if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const DAY = { sky: "#a9dcef", ground: "#d3e6cf", wall: ["#ffffff", "#f3a6bd", "#ffd9a3", "#8fc9ff", "#f6f1e4"], tree: "#0b7a4f", sign: "#0d1b26", glass: "#1746c2", light: 1 };
const DARK = { sky: "#0a131b", ground: "#13232d", wall: ["#2b4152", "#4a3040", "#3d3a33", "#23405e", "#34434d"], tree: "#0d4633", sign: "#ffc917", glass: "#ffd75a", light: 0.55 };

/** A small world with one line through it. The train goes where you scroll and stops at every year. */
export function routeScene(stage, { years, ctl, onStop }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1.6, 0.1, 120);
  scene.fog = new THREE.Fog("#fff", 20, 46);
  scene.background = new THREE.Color("#fff");
  lights(scene, 1);
  const suns = scene.children.filter((o) => o.isLight).map((l) => [l, l.intensity]);
  const n = years.length;
  const line = layLine(n);
  const points = line.getSpacedPoints(520);
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); scene.add(m); return m; };
  const ground = add(new THREE.PlaneGeometry(160, 260), paintMat("#fff", { roughness: 1, envMapIntensity: 0.6 }));
  ground.rotation.x = -Math.PI / 2; ground.position.z = -60;
  add(ribbon(points, 1.5, 0.02), paintMat("#ffc917", { roughness: 0.8, side: THREE.DoubleSide }));
  const steel = paintMat("#ffffff", { roughness: 0.3, side: THREE.DoubleSide });
  add(ribbon(points, 0.09, 0.09, 0.34), steel); add(ribbon(points, 0.09, 0.09, -0.34), steel);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const ties = new THREE.InstancedMesh(new THREE.BoxGeometry(1.02, 0.05, 0.16), paintMat("#0d1b26"), 260);
  for (let i = 0; i < 260; i++) { const a = points[i * 2], b = points[i * 2 + 1]; ties.setMatrixAt(i, m4.compose(v3(a.x, 0.045, a.z), q.setFromAxisAngle(Y, Math.atan2(b.x - a.x, b.z - a.z)), v3(1, 1, 1))); }
  scene.add(ties);

  /* where on the line each station is */
  const total = line.getLength();
  const at = years.map((_, i) => {
    const z = 10 - LEG * 0.55 - i * LEG + 2.4;
    let best = 0;
    points.forEach((p, k) => { if (Math.abs(p.z - z) < Math.abs(points[best].z - z)) best = k; });
    return best / 520;
  });
  const names = years.map((y, i) => {
    const p = points[Math.round(at[i] * 520)], side = 1;
    const slab = add(new RoundedBoxGeometry(2.6, 0.34, 5.6, 2, 0.08), paintMat("#ffffff"));
    slab.position.set(p.x + side * 2.25, 0.17, p.z);
    const strip = add(new THREE.BoxGeometry(0.26, 0.02, 5.4), paintMat("#d8321c"));
    strip.position.set(p.x + side * 1.18, 0.35, p.z);
    const word = makeWord(String(y).replace(/\D/g, "").slice(0, 4) || "1", "#0d1b26", "#d8321c");
    word.group.scale.setScalar(0.15);
    word.group.position.set(p.x + side * 2.5, 0.34 + 0.75, p.z - 1.5);
    word.group.rotation.y = -side * 0.3;
    scene.add(word.group);
    return word;
  });

  /* a town along the way */
  const spots = [];
  for (let i = 0; i < 150; i++) {
    const r = (k) => { const s = Math.sin(i * 91.7 + k * 47.3) * 43758.5; return s - Math.floor(s); };
    const z = 8 - r(1) * (LEG * (n + 1) + 24), side = r(2) > 0.5 ? 1 : -1;
    const near = points.reduce((a, p) => (Math.abs(p.z - z) < Math.abs(a.z - z) ? p : a));
    const x = near.x + side * (5.4 + r(3) * 17);
    const h = 0.8 + r(4) * r(4) * 5.5;
    if (spots.some((s) => Math.hypot(s.x - x, s.z - z) < 2)) continue;
    spots.push({ x, z, h, w: 1.1 + r(5) * 0.9, c: Math.floor(r(6) * 5), tree: r(7) > 0.62 });
  }
  const homes = spots.filter((s) => !s.tree), trees = spots.filter((s) => s.tree);
  const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), paintMat("#fff", { roughness: 0.9 }), homes.length);
  homes.forEach((s, i) => walls.setMatrixAt(i, m4.compose(v3(s.x, s.h / 2, s.z), q.identity(), v3(s.w, s.h, s.w))));
  const panes = homes.flatMap((s) => Array.from({ length: Math.max(1, Math.floor(s.h / 0.62)) }, (_, k) => ({ ...s, y: 0.45 + k * 0.6 })));
  const glass = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.24, 1), new THREE.MeshBasicMaterial({ color: "#1746c2" }), panes.length);
  panes.forEach((s, i) => glass.setMatrixAt(i, m4.compose(v3(s.x, s.y, s.z + 0.02), q.identity(), v3(s.w * 0.72, 1, s.w + 0.01))));
  const crowns = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.62, 1), paintMat("#0b7a4f", { roughness: 1, flatShading: true }), trees.length);
  trees.forEach((s, i) => crowns.setMatrixAt(i, m4.compose(v3(s.x, 0.85, s.z), q.identity(), v3(1, 1.25, 1))));
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.11, 0.6, 6), paintMat("#6b4a2f"), trees.length);
  trees.forEach((s, i) => trunks.setMatrixAt(i, m4.compose(v3(s.x, 0.25, s.z), q.identity(), v3(1, 1, 1))));
  scene.add(walls, glass, crowns, trunks);

  /* the train */
  const red = paintMat("#d8321c", { roughness: 0.3 }), white = paintMat("#ffffff", { roughness: 0.3 }), dark = paintMat("#0d1b26", { roughness: 0.15 });
  const lamp = new THREE.MeshBasicMaterial({ color: "#fff3c4" });
  const cars = [0, 1, 2].map((k) => {
    const g = new THREE.Group();
    const part = (geo, mat, y, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(0, y, z); g.add(m); };
    part(new RoundedBoxGeometry(1, 0.95, 2.5, 4, 0.2), red, 0.72);
    part(new THREE.BoxGeometry(1.015, 0.13, 2.16), white, 0.45);
    part(new THREE.BoxGeometry(1.02, 0.3, k ? 2 : 1.7), dark, 0.86, k ? 0 : -0.16);
    part(new RoundedBoxGeometry(0.7, 0.12, 1.7, 2, 0.05), white, 1.22);
    if (!k) { part(new RoundedBoxGeometry(0.76, 0.36, 0.12, 2, 0.05), dark, 0.88, 1.22); for (const s of [-0.28, 0.28]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), lamp); m.position.set(s, 0.46, 1.22); g.add(m); } }
    scene.add(g);
    return g;
  });
  const smoothU = { v: null };
  let night = null, stop = -1;
  const P = new THREE.Vector3(), Q = new THREE.Vector3(), eye = new THREE.Vector3(), look = new THREE.Vector3();
  const pointAt = (u, out) => { const f = clamp(u) * 520, i = Math.min(519, Math.floor(f)); return out.lerpVectors(points[i], points[i + 1], f - i); };

  return {
    scene, camera,
    resize(w, h) {
      const side = w > 860 && w > h;
      const card = stage.querySelector(".ml-route-text");
      const ratio = frame(camera, 38, w, h, side ? 0 : 60, side ? 0 : card.offsetHeight * 0.75, side ? w * 0.3 : 0);
      camera.userData.far = ratio < 0.95 ? 1.35 : 1.12;
    },
    update({ dt, p }) {
      if (night !== ctl.night) {
        night = ctl.night;
        const c = night ? DARK : DAY;
        scene.background.set(c.sky); scene.fog.color.set(c.sky); ground.material.color.set(c.ground); glass.material.color.set(c.glass); crowns.material.color.set(c.tree);
        names.forEach((w) => w.mats[0].color.set(c.sign));
        const k = new THREE.Color();
        homes.forEach((s, i) => walls.setColorAt(i, k.set(c.wall[s.c]))); walls.instanceColor.needsUpdate = true;
        suns.forEach(([l, v]) => { l.intensity = v * c.light; });
      }
      // the train slows into every station and pulls out again
      const legs = n + 1, f = clamp(p) * legs, i = Math.min(n, Math.floor(f));
      const from = i ? at[i - 1] : 5 / total, to = i < n ? at[i] : at[n - 1] + 9 / total;
      const want = lerp(from, to, inOut(f - i));
      smoothU.v = smoothU.v == null || ctl.still ? want : damp(smoothU.v, want, 7, dt);
      const u = smoothU.v;
      const s = clamp(Math.round(f) - 1, 0, n - 1);
      if (s !== stop) { stop = s; onStop(s); }
      cars.forEach((g, k) => {
        const back = (k * 2.66) / total;
        pointAt(u - back + 1.1 / total, P); pointAt(u - back - 1.1 / total, Q);
        g.position.lerpVectors(P, Q, 0.5);
        g.rotation.y = Math.atan2(P.x - Q.x, P.z - Q.z);
      });
      pointAt(u - 2 / total, P); pointAt(u + 7 / total, Q);
      const far = camera.userData.far;
      eye.set(P.x * 0.8 - 3.6 * far, 5.4 * far, P.z + 7.6 * far);
      look.lerpVectors(P, Q, 0.3); look.x += 0.9; look.y = 0.6;
      camera.position.copy(eye); camera.lookAt(look);
    },
    dispose() { free(scene); },
  };
}
