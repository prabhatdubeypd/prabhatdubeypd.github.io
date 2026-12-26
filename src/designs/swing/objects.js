import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/* What can hang on the rope. Everything is built here from simple shapes, one unit = one pixel, tied at
   (0, 0) and hanging down. com = distance to its middle, length = to its lowest point, half = half its width. */
const std = (color, roughness = 0.5, metalness = 0, more) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
const shiny = (color, roughness = 0.35, more) => new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat: 0.6, clearcoatRoughness: 0.25, ...more });
const GOLD = "#e0b04f";

function part(geo, mat, x = 0, y = 0, z = 0, cast = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  return m;
}
const box = (w, h, d, r = 2) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const ring = (r, wire) => new THREE.TorusGeometry(r, wire, 10, 40);
/** A drawing on a flat sheet. again(fn) draws it anew. */
function sheet(w, h, k, draw, more) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
  const g = canvas.getContext("2d", { willReadFrequently: true }); // painted in memory: drawn on the graphics card it sometimes reached three.js empty
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = part(new THREE.PlaneGeometry(w, h), std("#ffffff", 0.6, 0, { map, ...more }), 0, 0, 0, false);
  mesh.again = (fn = draw) => { g.save(); g.clearRect(0, 0, canvas.width, canvas.height); g.scale(k, k); fn(g, w, h); g.restore(); map.needsUpdate = true; };
  mesh.again();
  return mesh;
}
/** A thin cord or wire between two points. */
function wire(a, b, r, mat) {
  const [p, q] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const m = part(new THREE.CylinderGeometry(r, r, p.distanceTo(q), 8), mat);
  m.position.copy(p).add(q).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.sub(p).normalize());
  return m;
}
const text = (g, s, x, y, font, color, align = "center") => { g.font = font; g.fillStyle = color; g.textAlign = align; g.textBaseline = "middle"; g.fillText(s, x, y); };
const fill = (g, color, x, y, w, h, r = 0) => { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const SERIF = 'Georgia, "Times New Roman", serif';

/* Classic: a book from the library, on its ribbon */
function book() {
  const group = new THREE.Group();
  const [W, H, D, top] = [122, 164, 30, -24];
  const y = top - H / 2, green = shiny("#1f4a3b", 0.5), gold = std(GOLD, 0.28, 1);
  for (const z of [D / 2 - 2, -D / 2 + 2]) group.add(part(box(W, H, 4), green, 0, y, z));
  const spine = part(new THREE.CylinderGeometry(D / 2, D / 2, H, 24, 1, false, Math.PI, Math.PI), green, -W / 2 + 1, y, 0);
  spine.scale.x = 0.45;
  group.add(spine, part(box(W - 7, H - 9, D - 8, 1), std("#efe4cb", 0.95), -2, y, 0));
  const cover = sheet(W - 4, H - 4, 5, (g, w, h) => {
    fill(g, "#1f4a3b", 0, 0, w, h);
    g.strokeStyle = GOLD; g.lineWidth = 1.6; g.strokeRect(8, 8, w - 16, h - 16);
    g.lineWidth = 0.6; g.strokeRect(11.5, 11.5, w - 23, h - 23);
    for (const [x, yy] of [[8, 8], [w - 8, 8], [8, h - 8], [w - 8, h - 8]]) { g.fillStyle = "#1f4a3b"; g.fillRect(x - 5, yy - 5, 10, 10); g.save(); g.translate(x, yy); g.rotate(Math.PI / 4); g.fillStyle = GOLD; g.fillRect(-3, -3, 6, 6); g.restore(); }
    text(g, "Prabhat", w / 2, 40, `600 21px ${SERIF}`, GOLD);
    text(g, "Dubey", w / 2, 62, `600 21px ${SERIF}`, GOLD);
    g.lineWidth = 1.6; g.beginPath(); g.arc(w / 2, 108, 21, 0, 7); g.stroke();
    text(g, "P", w / 2, 109, `700 28px ${SERIF}`, GOLD);
  }, { metalness: 0.15, roughness: 0.5 });
  cover.position.set(0, y, D / 2 + 0.2);
  const back = sheet(W - 4, H - 4, 4, (g, w, h) => { fill(g, "#1f4a3b", 0, 0, w, h); g.strokeStyle = GOLD; g.lineWidth = 1.6; g.strokeRect(8, 8, w - 16, h - 16); text(g, "P", w / 2, h / 2, `700 44px ${SERIF}`, GOLD); });
  back.rotation.y = Math.PI;
  back.position.set(0, y, -D / 2 - 0.2);
  const red = std("#c22f3a", 0.7);
  const tail = part(box(9, 26, 1, 0.4), red, 26, top - H - 9, 2);
  tail.rotation.z = 0.12;
  const eye = part(ring(6, 1.8), gold, 0, -7, 0);
  group.add(cover, back, tail, eye, wire([0, -11, 0], [0, top + 2, 0], 3.4, red), part(box(14, 5, D + 3, 2), gold, 0, top + 1, 0));
  return { group, com: 104, length: 212, half: 64, twist: 0.8, rope: { color: "#c22f3a", radius: 1.9 } };
}

/* Murasaki: a branch of wisteria. Its tail follows a little late */
function wisteria() {
  const group = new THREE.Group();
  const petal = (sx, sy, sz, x, y, z) => { const s = new THREE.SphereGeometry(1, 8, 6); s.scale(sx, sy, sz); s.translate(x, y, z); return s; };
  const flower = mergeGeometries([petal(5.2, 4.6, 1.5, 0, 2.2, 0), petal(2.6, 4, 2.4, -2.2, -2.6, 1.8), petal(2.6, 4, 2.4, 2.2, -2.6, 1.8)]);
  const mat = new THREE.MeshPhysicalMaterial({ roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color("#ffffff") });
  const tones = ["#f3eafb", "#dcc6f2", "#bf9fe6", "#a07cd6", "#8159bd"].map((c) => new THREE.Color(c));
  const [o, color] = [new THREE.Object3D(), new THREE.Color()];
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const bark = std("#5b4334", 0.95);
  const links = [];
  let into = group;
  const PARTS = 6, STEP = 33;
  for (let i = 0; i < PARTS; i++) {
    const link = new THREE.Group();
    link.position.y = i ? -STEP : -16;
    into.add(link);
    links.push(link);
    into = link;
    const n = [46, 46, 38, 30, 20, 12][i];
    const mesh = new THREE.InstancedMesh(flower, mat, n);
    for (let j = 0; j < n; j++) {
      const down = (i + j / n) / PARTS, a = j * 2.4 + rnd(), r = (4 + 34 * Math.pow(1 - down, 0.75)) * (0.72 + rnd() * 0.35);
      o.position.set(Math.cos(a) * r, -(j / n) * STEP - rnd() * 6, Math.sin(a) * r);
      o.rotation.set(0.35 + rnd() * 0.5, Math.PI / 2 - a, (rnd() - 0.5) * 0.7, "YXZ");
      o.scale.setScalar((1.45 - down * 0.8) * (0.85 + rnd() * 0.3));
      o.updateMatrix();
      mesh.setMatrixAt(j, o.matrix);
      const at = Math.min(3.99, down * 4 + rnd() * 0.7);
      mesh.setColorAt(j, color.lerpColors(tones[Math.floor(at)], tones[Math.floor(at) + 1], at % 1));
    }
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    link.add(mesh, wire([0, 0, 0], [0, -STEP, 0], 1.3, std("#7d8b52", 0.8)));
  }
  group.add(wire([-46, -3, 0], [0, -9, 0], 4, bark), wire([0, -9, 0], [40, -1, 4], 3.2, bark), wire([0, 0, 0], [0, -14, 0], 3, bark));
  const leaf = new THREE.SphereGeometry(1, 10, 6);
  leaf.scale(5.5, 17, 1);
  for (const [x, y, z, r] of [[-40, -16, 4, 0.5], [-26, -18, -5, -0.2], [34, -14, 6, -0.5], [44, -8, 0, -1.1], [-52, -4, 0, 1.2]]) { const l = part(leaf, std("#71864a", 0.7), x, y, z); l.rotation.z = r; group.add(l); }
  let late = 0, speed = 0;
  return {
    group, com: 80, length: 222, half: 46, twist: 0.9, rope: { color: "#e9ddc8", radius: 1.4 },
    update(dt, sim) {
      speed += (-(late + sim.omega * 0.11) * 30 - speed * 4) * dt;
      late += speed * dt;
      links.forEach((l, i) => { if (i) l.rotation.z = Math.max(-0.2, Math.min(0.2, late * (0.5 + i * 0.12))); });
    },
  };
}

/* Soft Launch: a phone fresh out of the build, pegged on the line */
function phone() {
  const group = new THREE.Group();
  const [W, H, top] = [92, 186, -22], y = top - H / 2;
  group.add(part(box(W, H, 10, 5), shiny("#17131a", 0.3), 0, y, 0));
  const screen = sheet(W - 8, H - 8, 6, (g, w, h) => {
    g.beginPath(); g.roundRect(0, 0, w, h, 9); g.clip();
    fill(g, "#f6f2ea", 0, 0, w, h);
    fill(g, "#0e0c0d", w / 2 - 12, 5, 24, 7, 4);
    fill(g, "#f1a7b9", 7, 20, w - 14, 62, 9);
    g.fillStyle = "#0e0c0d"; g.beginPath(); g.moveTo(w / 2 - 7, 39); g.lineTo(w / 2 + 10, 51); g.lineTo(w / 2 - 7, 63); g.fill();
    fill(g, "#0e0c0d", 7, 90, 50, 7, 3.5); fill(g, "#d8d1c5", 7, 101, 64, 5, 2.5); fill(g, "#d8d1c5", 7, 110, 40, 5, 2.5);
    fill(g, "#8fb8e8", 7, 122, 32, 26, 7); fill(g, "#9fd8c3", 45, 122, 32, 26, 7);
    fill(g, "#f2c230", 7, 156, w - 14, 15, 7.5);
    text(g, "Launch", w / 2, 164, '600 8px "Host Grotesk", Arial, sans-serif', "#0e0c0d");
  }, { roughness: 0.25, emissive: "#ffffff", emissiveIntensity: 0.12, transparent: true });
  screen.position.set(0, y, 5.2);
  const lens = std("#2a242e", 0.2, 0.4);
  group.add(screen, part(box(30, 40, 3, 1.4), std("#2d2631", 0.4), -24, top - 28, -6));
  for (const [x, yy] of [[-30, -40], [-30, -58], [-17, -49]]) { const c = part(new THREE.CylinderGeometry(5.5, 5.5, 3, 24), lens, x, yy, -8); c.rotation.x = Math.PI / 2; group.add(c); }
  // the peg
  const wood = std("#e3b877", 0.8);
  for (const s of [1, -1]) { const leg = part(box(13, 50, 6, 1.5), wood, 0, -15, s * 8); leg.rotation.x = s * 0.1; group.add(leg); }
  const coil = part(new THREE.CylinderGeometry(4.4, 4.4, 17, 16), std("#c9ccd0", 0.3, 1), 0, -13, 0);
  coil.rotation.z = Math.PI / 2;
  group.add(coil);
  return { group, com: 100, length: 210, half: 50, twist: 0.8, rope: { color: "#f6f2ea", radius: 2 } };
}

/* After Hours: a picture on the gallery wire */
function picture() {
  const group = new THREE.Group();
  const [W, H, top, B] = [204, 146, -56, 13], y = top - H / 2;
  const s = new THREE.Shape([[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]].map(([a, b]) => new THREE.Vector2(a, b)));
  s.holes.push(new THREE.Path([[-W / 2 + B, -H / 2 + B], [-W / 2 + B, H / 2 - B], [W / 2 - B, H / 2 - B], [W / 2 - B, -H / 2 + B]].map(([a, b]) => new THREE.Vector2(a, b))));
  const oak = std("#c99a5f", 0.6);
  group.add(part(new THREE.ExtrudeGeometry(s, { depth: 9, bevelEnabled: true, bevelSize: 2, bevelThickness: 2, bevelSegments: 3 }), oak, 0, y, -4));
  const art = sheet(W - B * 2 + 2, H - B * 2 + 2, 5, (g, w, h) => {
    fill(g, "#f4ecdd", 0, 0, w, h);
    g.save(); g.beginPath(); g.rect(14, 12, w - 28, h - 24); g.clip();
    fill(g, "#1c1a2e", 0, 0, w, h);
    g.fillStyle = "#ff6a3d"; g.beginPath(); g.arc(w * 0.66, h * 0.44, 27, 0, 7); g.fill();
    g.fillStyle = "#bba9ff"; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * 0.62); g.quadraticCurveTo(w * 0.28, h * 0.42, w * 0.52, h * 0.7); g.quadraticCurveTo(w * 0.76, h * 0.9, w, h * 0.66); g.lineTo(w, h); g.fill();
    g.fillStyle = "#2f7d5f"; g.beginPath(); g.moveTo(0, h); g.quadraticCurveTo(w * 0.4, h * 0.66, w, h * 0.88); g.lineTo(w, h); g.fill();
    g.fillStyle = "#f4ecdd"; for (const [x, yy] of [[30, 26], [58, 40], [84, 22], [150, 24], [46, 56]]) { g.beginPath(); g.arc(x, yy, 1.4, 0, 7); g.fill(); }
    g.restore();
  });
  art.position.set(0, y, -1);
  const back = part(box(W - 6, H - 6, 3, 1), std("#8a6a45", 0.95), 0, y, -5);
  const steel = std("#e6e2da", 0.25, 1);
  group.add(art, back, part(ring(4.5, 1.3), steel, 0, -4, 0));
  for (const k of [-1, 1]) group.add(wire([0, -7, 0], [k * (W / 2 - 22), top + 3, 0], 0.9, steel), part(ring(4, 1.2), steel, k * (W / 2 - 22), top + 3, 0));
  return { group, com: 122, length: 206, half: 104, twist: 0.55, rope: { color: "#e6e2da", radius: 1.1, metal: 1 } };
}

const hand = (len, w, tail, mat) => { const g = new THREE.BoxGeometry(w, len + tail, 1.4); g.translate(0, (len - tail) / 2, 0); return part(g, mat, 0, 0, 0, false); };
const turnTo = (hands, h, m) => { hands[0].rotation.z = -((h % 12) / 12) * Math.PI * 2; hands[1].rotation.z = -(m / 60) * Math.PI * 2; };

/* Main Line: the platform clock. It shows the real time */
function clock() {
  const group = new THREE.Group();
  const [R, D] = [66, 30], y = -40 - R;
  const coal = shiny("#0d1b26", 0.35);
  const drum = part(new THREE.CylinderGeometry(R, R, D, 72), coal, 0, y, 0);
  drum.rotation.x = Math.PI / 2;
  group.add(drum, part(new THREE.CylinderGeometry(5, 5, 42, 20), coal, 0, -21, 0), part(new THREE.CylinderGeometry(11, 13, 9, 28), coal, 0, -40, 0));
  const faces = [1, -1].map((side) => {
    const f = new THREE.Group();
    f.position.set(0, y, 0);
    f.rotation.y = side > 0 ? 0 : Math.PI;
    const dial = sheet(R * 2 - 10, R * 2 - 10, 5, (g, w) => {
      const c = w / 2;
      g.fillStyle = "#ffffff"; g.beginPath(); g.arc(c, c, c, 0, 7); g.fill();
      for (let i = 0; i < 60; i++) { g.save(); g.translate(c, c); g.rotate((i / 60) * Math.PI * 2); g.fillStyle = "#0d1b26"; if (i % 5) g.fillRect(-0.7, -c + 4, 1.4, 5); else g.fillRect(-2.2, -c + 4, 4.4, 15); g.restore(); }
    }, { transparent: true, emissive: "#ffffff", emissiveIntensity: 0.12 });
    dial.position.z = D / 2 + 0.5;
    const ink = std("#0d1b26", 0.5), red = std("#d8321c", 0.4);
    const hands = [hand(31, 6.5, 9, ink), hand(47, 4.6, 10, ink), hand(41, 1.6, 14, red)];
    hands.forEach((h, i) => { h.position.z = D / 2 + 3 + i * 1.6; });
    const dot = part(new THREE.SphereGeometry(5.6, 20, 14), red, 0, 38, 0, false);
    dot.scale.z = 0.2;
    hands[2].add(dot);
    f.add(dial, part(ring(R - 2, 3.4), std("#ffc917", 0.4), 0, 0, D / 2), ...hands);
    group.add(f);
    return hands;
  });
  // the name board under it
  const plate = (g, w, h) => { fill(g, "#1746c2", 0, 0, w, h); g.strokeStyle = "#fff"; g.lineWidth = 2; g.strokeRect(4, 4, w - 8, h - 8); text(g, "MAIN LINE", w / 2, h / 2 + 1.5, '800 20px "Anek Latin", Arial, sans-serif', "#fff"); };
  const low = y - R - 26;
  group.add(part(box(134, 34, 8, 2), std("#1746c2", 0.4), 0, low, 0));
  const boards = [1, -1].map((side) => { const b = sheet(130, 30, 5, plate); b.position.set(0, low, side * 4.3); b.rotation.y = side > 0 ? 0 : Math.PI; group.add(b); return b; });
  for (const x of [-26, 26]) group.add(wire([x, y - R + 8, 0], [x, low + 14, 0], 1.6, coal));
  document.fonts?.load?.('800 20px "Anek Latin"').then(() => boards.forEach((b) => b.again())).catch(() => {});
  return {
    group, com: 112, length: 216, half: 68, twist: 0.5, rope: { color: "#0d1b26", radius: 2.6 },
    update() {
      const n = new Date(), s = n.getSeconds() + n.getMilliseconds() / 1000, m = n.getMinutes(), h = n.getHours() + m / 60;
      // a station clock: the red hand runs round in 58.5 seconds, waits, and the minute jumps
      faces.forEach((f) => { turnTo(f, h, m); f[2].rotation.z = -Math.min(1, s / 58.5) * Math.PI * 2; });
    },
  };
}

/* Standby: the paper bag you leave the counter with */
function bag() {
  const group = new THREE.Group();
  const [W, H, D, top] = [132, 150, 56, -62], y = top - H / 2, kraft = "#d6b386";
  const print = (g, w, h) => {
    fill(g, kraft, 0, 0, w, h);
    g.fillStyle = "rgba(90, 58, 20, 0.13)"; g.fillRect(0, 0, w, 13); g.fillRect(0, h - 24, w, 1.2);
    text(g, "STAND", w / 2, 50, '850 29px Archivo, Arial, sans-serif', "#2a1c0b");
    text(g, "BY", w / 2, 76, '850 29px Archivo, Arial, sans-serif', "#2a1c0b");
    fill(g, "#ff5a1f", w / 2 - 22, 97, 44, 25, 12.5);
    text(g, "01", w / 2, 110.5, '600 16px "Martian Mono", Arial, sans-serif', "#0e1116");
  };
  const paper = std(kraft, 0.9, 0, { side: THREE.DoubleSide });
  const faces = [1, -1].map((side) => { const f = sheet(W, H, 5, print, { roughness: 0.9, side: THREE.DoubleSide }); f.position.set(0, y, (side * D) / 2); f.rotation.y = side > 0 ? 0 : Math.PI; f.castShadow = true; return f; });
  group.add(...faces);
  for (const side of [1, -1]) { // each side is folded inwards down its middle
    for (const half of [1, -1]) { const w = Math.hypot(D / 2, 9), s = part(new THREE.PlaneGeometry(w, H), paper, side * (W / 2 - 4.5), y, (half * D) / 4); s.rotation.y = Math.PI / 2 + Math.atan2(9, D / 2) * side * half; group.add(s); }
  }
  const base = part(new THREE.PlaneGeometry(W, D), paper, 0, top - H, 0); base.rotation.x = Math.PI / 2;
  // two boxes sent along with the order
  group.add(base, part(box(52, 40, 20, 3), std("#c4d8ff", 0.6), -26, top - 6, 2), part(box(46, 52, 16, 3), std("#2340ff", 0.5), 27, top - 9, -6));
  const cord = std("#8a6238", 0.8);
  for (const z of [D / 2 - 1, -D / 2 + 1]) {
    const c = new THREE.CatmullRomCurve3([[-30, top - 9, z], [-28, top + 22, z * 0.75], [0, -3, 0], [28, top + 22, z * 0.75], [30, top - 9, z]].map((p) => new THREE.Vector3(...p)));
    group.add(part(new THREE.TubeGeometry(c, 40, 2.6, 10), cord));
  }
  Promise.all(['850 29px Archivo', '600 16px "Martian Mono"'].map((f) => document.fonts?.load?.(f))).then(() => faces.forEach((f) => f.again())).catch(() => {});
  return { group, com: 128, length: 214, half: 68, twist: 0.9, rope: { color: "#0e1116", radius: 2 } };
}

/* Halide: a roll of film with its first frames pulled out */
function film() {
  const group = new THREE.Group();
  const [R, H, top] = [38, 112, -40], y = top - H / 2, black = std("#0b0d10", 0.35, 0.4), metal = std("#aeb6ba", 0.3, 1);
  const c = document.createElement("canvas"); c.width = 1200; c.height = 560;
  const g = c.getContext("2d", { willReadFrequently: true }), map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const print = () => {
    const lights = g.createLinearGradient(0, 0, 0, 560);
    lights.addColorStop(0, "#5b49ff"); lights.addColorStop(1, "#241c9c");
    g.fillStyle = lights; g.fillRect(0, 0, 1200, 560);
    g.fillStyle = "#03060a"; g.fillRect(0, 392, 1200, 168);
    for (const x of [-300, 300, 900]) { // the seam faces the visitor
      g.save(); g.translate(x + 300, 206); g.rotate(-Math.PI / 2); text(g, "Halide", 0, 4, "400 112px Geist, Arial, sans-serif", "#f4f8f6"); g.restore();
      text(g, "P", x + 300, 478, "500 104px Geist, Arial, sans-serif", "#3ee5a2");
    }
    map.needsUpdate = true;
  };
  print();
  document.fonts?.load?.("400 112px Geist").then(print).catch(() => {});
  group.add(part(new THREE.CylinderGeometry(R, R, H, 56, 1, true), std("#ffffff", 0.35, 0.15, { map }), 0, y, 0));
  for (const [yy, r, h, mat] of [[top, R + 2.5, 7, black], [top - H, R + 2.5, 7, black], [top + 9, 13, 14, metal], [top - H - 7, 13, 9, black]]) group.add(part(new THREE.CylinderGeometry(r, r, h, 48), mat, 0, yy, 0));
  const eye = part(ring(9, 2.2), metal, 0, top + 23, 0); // the ring it is tied by
  group.add(eye, part(box(14, H - 4, 13, 2), black, R + 1, y, R * 0.42));
  // the strip: flat drawing bent along a soft curve
  const [L, S] = [92, H - 14], strip = sheet(L, S, 5, (k, w, h) => {
    fill(k, "#14171b", 0, 0, w, h);
    k.globalCompositeOperation = "destination-out";
    for (let x = 3; x < w - 4; x += 8.4) for (const yy of [4, h - 12]) fill(k, "#000", x, yy, 4.6, 7.4, 1.4);
    k.globalCompositeOperation = "source-over";
    [["#3ee5a2", "#0f4d3a"], ["#8d80ff", "#241c7d"]].forEach(([a, b], i) => { const q = k.createLinearGradient(0, 16, 0, h - 16); q.addColorStop(0, a); q.addColorStop(1, b); fill(k, q, 5 + i * 44, 16, 40, h - 32, 1.5); k.strokeStyle = "rgba(244,248,246,.9)"; k.lineWidth = 2; k.beginPath(); k.arc(25 + i * 44, h / 2, 11, 0, 7); k.stroke(); });
  }, { side: THREE.DoubleSide, transparent: true, alphaTest: 0.5, roughness: 0.3 });
  const wide = new THREE.PlaneGeometry(L, S, 24, 1), pos = wide.attributes.position;
  for (let i = 0; i < pos.count; i++) { const k = (pos.getX(i) + L / 2) / L; pos.setZ(i, Math.sin(k * 2.3) * 13 - 4 * k); }
  wide.computeVertexNormals();
  strip.geometry.dispose(); strip.geometry = wide; strip.castShadow = true;
  strip.position.set(R + 4 + L / 2, y, R * 0.42);
  group.add(strip);
  return { group, com: 100, length: 164, half: 92, twist: 0.9, rope: { color: "#03060a", radius: 1.8 } };
}

/* Full Crew: a cursor with its name tag */
function cursor() {
  const group = new THREE.Group();
  const pts = [[-34, -26], [66, -86], [22, -96], [2, -140]];
  const shape = (k) => { const s = new THREE.Shape(), [cx, cy] = [14, -87]; pts.forEach(([x, y], i) => s[i ? "lineTo" : "moveTo"](cx + (x - cx) * k, cy + (y - cy) * k)); s.closePath(); return s; };
  const slab = (k, d) => new THREE.ExtrudeGeometry(shape(k), { depth: d, bevelEnabled: true, bevelSize: 3, bevelThickness: 3, bevelSegments: 5 });
  group.add(part(slab(1.1, 12), shiny("#ffffff", 0.35), 0, 0, -9), part(slab(0.94, 18), shiny("#2f8bff", 0.3), 0, 0, -9));
  const y = -166;
  group.add(part(box(138, 44, 16, 8), shiny("#ffd43b", 0.35), 26, y, 0));
  for (const side of [1, -1]) {
    const face = sheet(130, 36, 5, (g, w, h) => {
      fill(g, "#0b0b14", 6, 7, 28, 22, 7);
      fill(g, "#ffd43b", 13, 15, 5, 6, 3); fill(g, "#ffd43b", 22, 15, 5, 6, 3);
      text(g, "Hire me", 42, h / 2 + 1, '700 20px "Geist Mono", Consolas, monospace', "#0b0b14", "left");
    }, { transparent: true, roughness: 0.45 });
    face.position.set(26, y, side * 8.4);
    face.rotation.y = side > 0 ? 0 : Math.PI;
    group.add(face);
  }
  group.add(part(ring(6, 1.8), std(GOLD, 0.3, 1), 0, -5, 0), wire([0, -10, 0], [-20, -34, 0], 1.6, std("#14060a", 0.8)));
  return { group, com: 104, length: 190, half: 95, twist: 0.5, rope: { color: "#14060a", radius: 1.9 } };
}

/* Back soon: the sign from a shop door. Its little clock shows when the site opens */
function sign() {
  const group = new THREE.Group();
  const [W, H, top] = [224, 158, -58], y = top - H / 2;
  group.add(part(box(W, H, 8, 4), shiny("#d9402f", 0.4), 0, y, 0));
  const words = { top: "BACK", low: "SOON", at: null, hi: false };
  const paint = (g, w, h) => {
    fill(g, "#d9402f", 0, 0, w, h, 6);
    g.strokeStyle = "#fff6e6"; g.lineWidth = 2.5; g.beginPath(); g.roundRect(7, 7, w - 14, h - 14, 6); g.stroke();
    const one = !words.low, room = words.at ? 112 : w - 36;
    const put = (s, yy, max) => { let px = max; const face = (n) => `800 ${n}px "Anek Latin", "Anek Devanagari", Arial, sans-serif`; g.font = face(px); while (g.measureText(s).width > room && px > 12) { px -= 1; g.font = face(px); } text(g, s, words.at ? 72 : w / 2, yy, g.font, "#fff6e6"); };
    if (one) put(words.top, h / 2 + 3, 66); else { put(words.top, h / 2 - 25, 54); put(words.low, h / 2 + 30, 54); }
    if (words.at) { g.fillStyle = "#fff6e6"; g.beginPath(); g.arc(w - 53, h / 2, 40, 0, 7); g.fill(); g.fillStyle = "#24110d"; for (let i = 0; i < 12; i++) { g.save(); g.translate(w - 53, h / 2); g.rotate((i / 12) * Math.PI * 2); g.fillRect(-1.3, -36, 2.6, i % 3 ? 5 : 9); g.restore(); } }
  };
  const faces = [1, -1].map((side) => {
    const f = new THREE.Group();
    f.rotation.y = side > 0 ? 0 : Math.PI;
    f.position.y = y;
    const face = sheet(W - 4, H - 4, 5, paint, { transparent: true, roughness: 0.45 });
    face.position.z = 4.3;
    const ink = std("#24110d", 0.5);
    const hands = [hand(19, 5, 4, ink), hand(30, 3.6, 5, ink)];
    hands.forEach((h, i) => h.position.set((W - 4) / 2 - 53, 0, 5.4 + i));
    f.add(face, ...hands);
    group.add(f);
    return { face, hands };
  });
  const cord = std("#fff6e6", 0.85), brass = std(GOLD, 0.3, 1);
  group.add(part(ring(5, 1.6), brass, 0, -4, 0));
  for (const k of [-1, 1]) group.add(wire([0, -8, 0], [k * (W / 2 - 24), top - 8, 2], 1.7, cord), part(new THREE.SphereGeometry(4.6, 18, 12), brass, k * (W / 2 - 24), top - 9, 4));
  const draw = () => faces.forEach((f) => { f.face.again(); f.hands.forEach((h) => { h.visible = !!words.at; }); if (words.at) { const d = new Date(words.at); turnTo(f.hands, d.getHours() + d.getMinutes() / 60, d.getMinutes()); } });
  return { group, com: 126, length: 220, half: 113, twist: 0.45, rope: { color: "#fff6e6", radius: 1.9 }, set(info) {
    Object.assign(words, info);
    draw();
    // again when the right letters (Latin or Hindi) have arrived
    document.fonts?.load?.('800 40px "Anek Latin", "Anek Devanagari"', words.top + words.low).then(draw).catch(() => {});
  } };
}

export const MAKE = { book, wisteria, phone, picture, clock, bag, film, cursor, sign };
