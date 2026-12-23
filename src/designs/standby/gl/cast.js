import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { drawPhoto, drawScreen } from "../../mainline/screens";
import { lookOf, paintOf } from "../looks";

/* The people in the queue. Each project is a phone or a browser with arms, legs and winter clothes, built from simple
   shapes and photographed once from above through a wide lens (big on top, small feet). The queue then moves those
   photographs around, which costs a fraction of moving the models. Feet stand on y = 0. */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const cloth = (color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness });
const gloss = (color, roughness = 0.32) => new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat: 0.7, clearcoatRoughness: 0.25 });
// the same shapes come back for everybody, so each is made once and thrown away when the last person has been photographed
const shapes = new Map();
const kept = (key, make) => { if (!shapes.has(key)) shapes.set(key, make()); return shapes.get(key); };
const box = (w, h, d, r) => kept(`b${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, w * h > 1 ? 6 : 3, Math.min(r, w / 2.02, h / 2.02, d / 2.02)));
const ball = (r, n = 28) => kept(`s${r},${n}`, () => new THREE.SphereGeometry(r, n, Math.round(n * 0.7)));
function part(to, geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  to.add(m);
  return m;
}
const tube = (to, pts, r, mat) => part(to, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, r, 14), mat);

function shoe(to, x, z, turn, color) {
  const g = new THREE.Group();
  const upper = gloss(color, 0.5), sole = cloth("#f7f7f4", 0.6);
  part(g, box(0.4, 0.13, 0.84, 0.06), sole, 0, 0.07, 0.12);
  const top = part(g, ball(1), upper, 0, 0.15, 0.1); top.scale.set(0.19, 0.2, 0.39);
  const toe = part(g, ball(1), sole, 0, 0.13, 0.36); toe.scale.set(0.175, 0.13, 0.17);
  const heel = part(g, box(0.3, 0.3, 0.3, 0.1), upper, 0, 0.24, -0.08); heel.rotation.x = -0.1;
  for (let i = 0; i < 3; i++) { const l = part(g, box(0.2, 0.025, 0.04, 0.012), sole, 0, 0.33 - i * 0.035, 0.09 + i * 0.075); l.rotation.x = 0.5; }
  g.position.set(x, 0, z);
  g.rotation.y = turn;
  to.add(g);
}
/** A padded sleeve: rings of down, one after another, ending in a glove. */
function sleeve(to, pts, coat, glove) {
  const c = new THREE.CatmullRomCurve3(pts), n = 7, up = V(0, 1, 0);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 0.6), m = part(to, ball(1, 24), coat);
    m.position.copy(c.getPoint(t));
    m.quaternion.setFromUnitVectors(up, c.getTangent(t));
    const r = 0.27 - t * 0.06;
    m.scale.set(r, (c.getLength() / n) * 1.05, r);
  }
  const hand = c.getPoint(1), dir = c.getTangent(1);
  const cuff = part(to, new THREE.TorusGeometry(0.13, 0.05, 10, 24), glove); cuff.position.copy(c.getPoint(0.94)); cuff.quaternion.setFromUnitVectors(V(0, 0, 1), dir);
  part(to, ball(0.175), glove, hand.x, hand.y, hand.z).scale.set(1, 1.12, 0.9);
  part(to, ball(0.075), glove, hand.x - Math.sign(hand.x) * 0.14, hand.y + 0.08, hand.z + 0.06);
  return hand;
}
function fluff(to, r, mat, x, y, z) {
  const g = new THREE.IcosahedronGeometry(r, 5), p = g.attributes.position, v = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + 0.16 * Math.sin(v.x * 71 + v.y * 37) * Math.sin(v.z * 63 - v.y * 45)); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals();
  return part(to, g, mat, x, y, z);
}
const HATS = {
  beanie(g, w, ink, bobble) {
    const wool = cloth(ink, 0.95), r = Math.min(w * 0.43, 0.66);
    const cap = part(g, new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), wool, 0, 0.12, 0); cap.scale.set(r, 0.62, 0.44);
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; part(g, box(0.105, 0.27, 0.075, 0.035), wool, Math.cos(a) * (r + 0.01), 0.08, Math.sin(a) * 0.45).rotation.y = Math.PI / 2 - a; }
    if (bobble) fluff(g, 0.24, cloth("#ffffff", 1), 0, 0.88, 0);
  },
  bobble(g, w, ink) { HATS.beanie(g, w, ink, true); },
  bucket(g, w, ink) {
    const felt = cloth(ink), r = Math.min(w * 0.4, 0.6);
    const crown = part(g, new THREE.CylinderGeometry(r * 0.84, r, 0.46, 44), felt, 0, 0.3, 0); crown.scale.z = 0.72;
    const brim = part(g, new THREE.CylinderGeometry(r, r * 1.42, 0.24, 44, 1, true), new THREE.MeshStandardMaterial({ color: ink, roughness: 0.85, side: THREE.DoubleSide }), 0, 0.02, 0); brim.scale.z = 0.76;
    const band = part(g, new THREE.CylinderGeometry(r * 0.99, r * 1.02, 0.09, 44), cloth("#14161b"), 0, 0.16, 0); band.scale.z = 0.73;
  },
  muffs(g, w, ink) {
    tube(g, [V(-w / 2 - 0.08, -0.5, 0), V(-w / 2 - 0.02, -0.02, 0), V(0, 0.24, 0), V(w / 2 + 0.02, -0.02, 0), V(w / 2 + 0.08, -0.5, 0)], 0.05, gloss("#14161b"));
    for (const s of [-1, 1]) fluff(g, 0.3, cloth(ink, 1), s * (w / 2 + 0.12), -0.55, 0).scale.x = 0.62;
  },
  phones(g, w, ink) {
    const shell = gloss(ink);
    tube(g, [V(-w / 2 - 0.1, -0.5, 0), V(-w / 2 - 0.05, 0.02, 0), V(0, 0.27, 0), V(w / 2 + 0.05, 0.02, 0), V(w / 2 + 0.1, -0.5, 0)], 0.075, shell);
    for (const s of [-1, 1]) {
      part(g, new THREE.CylinderGeometry(0.27, 0.27, 0.16, 36), shell, s * (w / 2 + 0.15), -0.55, 0).rotation.z = Math.PI / 2;
      part(g, new THREE.TorusGeometry(0.2, 0.075, 12, 32), cloth("#14161b"), s * (w / 2 + 0.05), -0.55, 0).rotation.y = Math.PI / 2;
    }
  },
};
/* Where elbows and hands go, from the shoulder. [left, right], each [elbow, hand]; x points away from the body. */
const POSES = {
  hips: [[[0.62, -0.32, 0.02], [0.16, -0.86, 0.26]], [[0.62, -0.32, 0.02], [0.16, -0.86, 0.26]]],
  coffee: [[[0.42, -0.5, 0.1], [0.34, -1.02, 0.28]], [[0.56, -0.36, 0.2], [0.34, 0.08, 0.74]]],
  wave: [[[0.6, -0.34, 0.02], [0.16, -0.86, 0.26]], [[0.58, 0.12, 0.08], [0.66, 0.86, 0.2]]],
  snow: [[[0.5, 0.02, 0.1], [0.94, 0.42, 0.3]], [[0.5, 0.02, 0.1], [0.94, 0.42, 0.3]]],
  bag: [[[0.5, 0.08, 0.1], [0.56, 0.72, 0.26]], [[0.46, -0.42, 0.08], [0.5, -0.88, 0.3]]],
  ticket: [[[0.42, -0.5, 0.1], [0.36, -1.0, 0.26]], [[0.52, 0.08, 0.12], [0.5, 0.74, 0.42]]],
};
const PROPS = {
  coffee(g, h) {
    const c = new THREE.Group();
    part(c, new THREE.CylinderGeometry(0.17, 0.125, 0.42, 30), cloth("#f7f4ee", 0.55), 0, 0, 0);
    part(c, new THREE.CylinderGeometry(0.168, 0.145, 0.19, 30), cloth("#b98a5a"), 0, -0.01, 0).scale.set(1.05, 1, 1.05);
    part(c, new THREE.CylinderGeometry(0.165, 0.185, 0.07, 30), gloss("#17191e"), 0, 0.24, 0);
    c.position.set(h.x, h.y + 0.24, h.z + 0.06); g.add(c);
  },
  bag(g, h) {
    const kraft = cloth("#cfa673", 0.9), c = new THREE.Group();
    part(c, box(0.62, 0.72, 0.28, 0.02), kraft, 0, -0.72, 0);
    for (const z of [-0.1, 0.1]) tube(c, [V(-0.15, -0.38, z), V(-0.12, -0.1, z * 0.5), V(0.12, -0.1, z * 0.5), V(0.15, -0.38, z)], 0.018, cloth("#8a6238"));
    part(c, new THREE.CylinderGeometry(0.15, 0.15, 0.012, 32), cloth("#ff5a1f"), 0, -0.72, 0.146).rotation.x = Math.PI / 2;
    c.position.copy(h); g.add(c);
  },
  ticket(g, h, no) {
    const cv = document.createElement("canvas"); cv.width = 200; cv.height = 300;
    const c = cv.getContext("2d", { willReadFrequently: true });
    c.fillStyle = "#ff5a1f"; c.fillRect(0, 0, 200, 300); c.fillStyle = "#fff"; c.font = "800 118px Archivo, Arial"; c.textAlign = "center"; c.fillText(no, 100, 170); c.fillRect(24, 214, 152, 9); c.fillRect(24, 240, 100, 9);
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;
    const t = part(g, new THREE.PlaneGeometry(0.46, 0.69), new THREE.MeshStandardMaterial({ map, roughness: 0.8, side: THREE.DoubleSide }), h.x, h.y + 0.42, h.z + 0.1);
    t.rotation.set(-0.5, 0, -0.1);
  },
  snow(g, h, no, both) { for (const p of both) for (const [x, y, z, r] of [[0, 0.26, 0.04, 0.12], [0.13, 0.42, 0, 0.055], [-0.16, 0.5, 0.05, 0.07]]) part(g, ball(r), cloth("#ffffff", 0.9), p.x + x, p.y + y, p.z + z); },
};

/** What is on its screen: the project's photo, or a small drawing of what it does. */
function screenOf(p, i, img, tall) {
  const cv = document.createElement("canvas");
  [cv.width, cv.height] = tall ? [560, 1120] : [1120, 720];
  const g = cv.getContext("2d", { willReadFrequently: true });
  g.beginPath(); g.roundRect(0, 0, cv.width, cv.height, tall ? 74 : 40); g.clip();
  const bar = tall ? 0 : 52;
  if (bar) { g.fillStyle = "#e9ebee"; g.fillRect(0, 0, cv.width, bar); ["#ff5a1f", "#ffb23e", "#2340ff"].forEach((c, k) => { g.fillStyle = c; g.beginPath(); g.arc(34 + k * 32, bar / 2, 10, 0, 7); g.fill(); }); g.fillStyle = "#fff"; g.beginPath(); g.roundRect(150, 11, cv.width - 190, bar - 22, 15); g.fill(); }
  g.save();
  g.translate(0, bar);
  g.beginPath(); g.rect(0, 0, cv.width, cv.height - bar); g.clip();
  if (img) drawPhoto(g, cv.width, cv.height - bar, img); else drawScreen(g, cv.width, cv.height - bar, p, paintOf(i));
  g.restore();
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
function person(p, i, img) {
  const look = lookOf(i), g = new THREE.Group(), tall = p.device === "phone";
  const [W, H, D, legs] = tall ? [1.36, 2.6, 0.34, 1.12] : [2.5, 1.74, 0.4, 1.34];
  const coat = gloss(look.coat, 0.42), pants = cloth(look.legs), glove = cloth(look.hatInk === "#ffffff" ? "#ff5a1f" : look.hatInk);
  const spread = tall ? 0.33 : 0.44, lean = i % 2 ? 1 : -1;
  for (const s of [-1, 1]) {
    const fx = s * (spread + 0.1), fz = s === lean ? 0.2 : -0.06;
    tube(g, [V(s * spread, legs + 0.25, 0), V(s * (spread + 0.05), legs * 0.55, 0.06 + fz * 0.4), V(fx, 0.3, fz)], 0.215, pants);
    part(g, new THREE.TorusGeometry(0.2, 0.055, 10, 28), pants, fx, 0.33, fz).rotation.x = Math.PI / 2;
    shoe(g, fx, fz, s * 0.24, look.shoe);
  }
  const body = new THREE.Group();
  body.position.set(0, legs + H / 2, 0);
  body.rotation.set(-0.05, 0, lean * 0.03);
  part(body, box(W, H, D, 0.17), coat);
  part(body, box(W - 0.07, H - 0.07, D + 0.03, 0.14), gloss("#0d0f13", 0.25));
  const glass = part(body, new THREE.PlaneGeometry(W - 0.17, H - 0.17), new THREE.MeshBasicMaterial({ map: screenOf(p, i, img, tall), transparent: true, toneMapped: false }), 0, 0, D / 2 + 0.018);
  glass.castShadow = glass.receiveShadow = false;
  // the coat hangs under the screen like a hem
  part(body, box(W + 0.1, 0.3, D + 0.14, 0.13), coat, 0, -H / 2 + 0.02, 0);
  const hat = new THREE.Group();
  hat.position.set(tall ? 0 : lean * 0.42, H / 2, 0);
  if (look.hat === "phones" || look.hat === "muffs") hat.position.x = 0;
  else hat.rotation.z = -lean * 0.07;
  HATS[look.hat](hat, look.hat === "phones" || look.hat === "muffs" || tall ? W : 1.5, look.hatInk);
  body.add(hat);
  const at = V(W / 2 - 0.02, H * (tall ? 0.14 : 0.08), 0.02);
  const hands = POSES[look.pose].map((pose, k) => {
    const s = k ? 1 : -1;
    return sleeve(body, [V(s * at.x, at.y, at.z), ...pose.map(([x, y, z]) => V(s * (at.x + x), at.y + y, at.z + z))], coat, glove);
  });
  PROPS[look.pose]?.(body, hands[1], String(i + 1).padStart(2, "0"), hands);
  g.add(body);
  g.rotation.y = lean * (tall ? 0.2 : 0.13);
  return g;
}

/** Empty border kept around everybody, in px of the picture: a blurred edge needs room to fade out. */
export const EDGE = 64;
/** Cuts the rest of the empty space away, so that the feet stand on the border. The edges are looked for in a small copy. */
function trim(src) {
  const K = 4, w = Math.ceil(src.width / K), h = Math.ceil(src.height / K), look = document.createElement("canvas");
  look.width = w; look.height = h;
  const g = look.getContext("2d", { willReadFrequently: true });
  g.drawImage(src, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  let [l, t, r, b] = [w, h, -1, 0];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { if (x < l) l = x; if (x > r) r = x; if (y < t) t = y; if (y > b) b = y; }
  if (r < 0) return null;
  const out = document.createElement("canvas");
  out.width = (r + 1 - l) * K + EDGE * 2; out.height = (b + 1 - t) * K + EDGE * 2;
  out.getContext("2d", { willReadFrequently: true }).drawImage(src, EDGE - l * K, EDGE - t * K);
  return out;
}
const photo = (src) => new Promise((ok) => {
  if (!src) { ok(null); return; }
  const im = new Image();
  im.crossOrigin = "anonymous";
  im.onload = () => im.decode().then(() => ok(im), () => ok(im));
  im.onerror = () => ok(null);
  im.src = src;
});
const idle = () => new Promise((ok) => (window.requestIdleCallback ? requestIdleCallback(ok, { timeout: 400 }) : setTimeout(ok, 60)));

/** Photographs everybody, one at a time while nothing else is happening. onReady(index, canvas) */
export async function photograph(list, size, onReady, alive) {
  const gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  const [w, h] = [size, Math.round(size * 1.2)];
  gl.setPixelRatio(1);
  gl.setSize(w, h, false);
  gl.setClearColor(0, 0);
  gl.toneMapping = THREE.NeutralToneMapping;
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(gl);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.62;
  const sun = new THREE.DirectionalLight("#fff4e6", 2.5);
  sun.position.set(-3.2, 7, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3.6, bottom: -3, near: 1, far: 16 });
  Object.assign(sun.shadow, { bias: -0.0006, normalBias: 0.02, radius: 4 });
  const rim = new THREE.DirectionalLight("#bcd0ff", 1.5);
  rim.position.set(4, 3, -4);
  scene.add(sun, rim);
  const cam = new THREE.PerspectiveCamera(56, w / h, 0.1, 40);
  cam.position.set(0, 5.35, 4.7);
  cam.lookAt(0, 2.3, 0);
  await Promise.race([document.fonts?.load?.('800 40px Archivo'), new Promise((ok) => setTimeout(ok, 1200))]).catch(() => {});
  const used = new Set();

  const shoot = async (i, img) => {
    const who = person(list[i], i, img);
    await idle(); // building and photographing in two steps: neither holds up a frame for long
    if (!alive()) return;
    scene.add(who);
    gl.render(scene, cam);
    const cv = trim(gl.domElement);
    scene.remove(who);
    // the materials stay until the end: throwing the last one of a kind away makes the next person compile it again
    who.traverse((o) => { if (o.material) { o.material.map?.dispose(); used.add(o.material).add(o.geometry); } });
    if (cv) onReady(i, cv);
  };
  const waits = list.map((p) => photo(p.image));
  const late = [];
  for (let i = 0; i < list.length && alive(); i++) {
    // a slow photo does not hold up the queue: that one is photographed again when it arrives
    const img = await Promise.race([waits[i], new Promise((ok) => setTimeout(() => ok(undefined), i < 2 ? 800 : 200))]);
    await idle();
    if (!alive()) break;
    await shoot(i, img || null);
    if (img === undefined) late.push(waits[i].then(async (im) => { await idle(); if (im && alive()) await shoot(i, im); }));
  }
  await Promise.all(late);
  used.forEach((m) => m.dispose());
  shapes.clear();
  scene.environment.dispose();
  pm.dispose();
  sun.shadow.map?.dispose();
  gl.dispose();
  gl.forceContextLoss();
}
