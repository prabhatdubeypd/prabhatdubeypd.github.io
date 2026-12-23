import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { drawPhoto, drawScreen } from "../screens";
import { icon, letter } from "./glyphs";

export const TAU = Math.PI * 2;
export const ease = (t) => 1 - Math.pow(1 - t, 3);
export const inOut = (t) => t * t * (3 - 2 * t);
export const back = (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
export const lerp = (a, b, t) => a + (b - a) * t;
/** Moves towards a target at the same pace on every screen refresh rate. */
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const paintMat = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0, ...more });

/** Frees everything a scene made. Letters and icons are shared, so they stay. */
export function free(scene) {
  scene.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    if (o.geometry && !o.geometry.userData.keep && o.geometry.type !== "ExtrudeGeometry") o.geometry.dispose();
    (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m) { m.map?.dispose(); m.dispose(); } });
  });
}
export function lights(scene, power = 1) {
  const key = new THREE.DirectionalLight("#ffffff", 1.75 * power);
  key.position.set(-5, 9, 10);
  const rim = new THREE.DirectionalLight("#ffffff", 0.6 * power);
  rim.position.set(8, 3, -6);
  scene.add(key, rim);
}

/* ---- words ---- */
export function makeWord(text, front, side) {
  const group = new THREE.Group();
  const mats = [paintMat(front, { roughness: 0.85, envMapIntensity: 0.7 }), paintMat(side, { roughness: 0.55 })];
  let x = 0;
  const letters = [...text].map(letter).filter(Boolean).map(({ geo, w }) => {
    const mesh = new THREE.Mesh(geo, mats);
    mesh.position.x = x + w / 2;
    x += w + 0.75;
    group.add(mesh);
    return mesh;
  });
  const width = Math.max(1, x - 0.75);
  letters.forEach((m) => { m.position.x -= width / 2; m.userData.x = m.position.x; });
  return { group, letters, mats, width };
}
/** Scales a word to a width, stretched taller when there is height to fill. Returns its height. */
export function fitWord(word, maxW, maxH, stretch = 2) {
  const s = Math.min(maxW / word.width, maxH / 10);
  const k = Math.min(stretch, maxH / (s * 10));
  word.group.scale.set(s, s * k, s);
  return s * k * 10;
}

/** Centres the view on the part of the stage that is not covered by the top bar or the page's own panel. */
export function frame(camera, fov, w, h, top, bottom, left = 0) {
  const free2 = Math.max(200, h - top - bottom);
  camera.fov = (Math.atan(Math.tan((fov * Math.PI) / 360) * (h / free2)) * 360) / Math.PI;
  camera.aspect = w / h;
  camera.setViewOffset(w, h, -left / 2, (bottom - top) / 2, w, h);
  return (w - left) / free2;
}

/* ---- screens and devices ---- */
function panel(w, h, r) {
  const s = new THREE.Shape();
  const [x, y] = [-w / 2, -h / 2];
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const geo = new THREE.ShapeGeometry(s, 6);
  const [p, uv] = [geo.attributes.position, geo.attributes.uv];
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return geo;
}
/** A picture drawn on a canvas, as a flat glowing sheet. */
export function sheet(w, h, r, px, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = px; canvas.height = Math.round((px * h) / w);
  const g = canvas.getContext("2d");
  draw(g, canvas.width, canvas.height);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(panel(w, h, r), new THREE.MeshBasicMaterial({ map }));
  mesh.userData.redraw = (fn) => { fn(g, canvas.width, canvas.height); map.needsUpdate = true; };
  return mesh;
}
function screenOf(p, paint, w, h, r, px) {
  const mesh = sheet(w, h, r, px, (g, W, H) => drawScreen(g, W, H, p, paint));
  // text drawn before the typeface arrived is drawn again
  let photo = false;
  document.fonts?.load?.('700 20px "Anek Latin"').then(() => { if (!photo) mesh.userData.redraw((g, W, H) => drawScreen(g, W, H, p, paint)); }).catch(() => {});
  if (p.image) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => { photo = true; mesh.userData.redraw((g, W, H) => drawPhoto(g, W, H, img)); };
    img.src = p.image + (p.image.includes("?") ? "&" : "?") + "gl=1"; // its own address: a copy saved for <img> may not be allowed into WebGL
  }
  return mesh;
}
const BODY = { color: "#10171d", roughness: 0.3, metalness: 0.5 };
export function makePhone(p, paint) {
  const g = new THREE.Group();
  const shell = new THREE.Mesh(new RoundedBoxGeometry(1.56, 3.2, 0.17, 4, 0.085), new THREE.MeshStandardMaterial(BODY));
  const screen = screenOf(p, paint, 1.44, 3.06, 0.15, 512);
  screen.position.z = 0.09;
  g.add(shell, screen);
  g.children.forEach((c) => { c.position.y += 1.72; });
  g.rotation.x = -0.07;
  const stand = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.16, 0.8, 3, 0.07), paintMat("#ffc917"));
  stand.position.y = 0.08;
  const out = new THREE.Group();
  out.add(g, stand);
  return { group: out, w: 1.6, face: new THREE.Vector3(0.12, 1.6, 0.25) };
}
export function makeLaptop(p, paint) {
  const out = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: "#c9d3d8", roughness: 0.35, metalness: 0.55 });
  const base = new THREE.Mesh(new RoundedBoxGeometry(4.3, 0.14, 2.5, 3, 0.06), metal);
  base.position.set(0, 0.08, 0.35);
  const keys = sheet(3.7, 1.15, 0.05, 512, (g, W, H) => {
    g.fillStyle = "#b9c5cb"; g.fillRect(0, 0, W, H); g.fillStyle = "#1a242c";
    for (let r = 0; r < 5; r++) for (let c = 0; c < 13; c++) { if (r === 4 && c > 3 && c < 9) continue; g.beginPath(); g.roundRect(c * (W / 13) + 3, r * (H / 5) + 3, W / 13 - 6, H / 5 - 6, 4); g.fill(); }
    g.beginPath(); g.roundRect((W / 13) * 4 + 3, (H / 5) * 4 + 3, (W / 13) * 5 - 6, H / 5 - 6, 4); g.fill();
  });
  keys.rotation.x = -Math.PI / 2; keys.position.set(0, 0.156, 0.02);
  const lid = new THREE.Group();
  const cover = new THREE.Mesh(new RoundedBoxGeometry(4.3, 2.58, 0.09, 3, 0.04), new THREE.MeshStandardMaterial(BODY));
  const screen = screenOf(p, paint, 4.12, 2.4, 0.06, 1024);
  screen.position.z = 0.05;
  lid.add(cover, screen);
  lid.children.forEach((c) => { c.position.y += 1.31; });
  lid.position.set(0, 0.12, -0.86); lid.rotation.x = -0.14;
  out.add(base, keys, lid);
  return { group: out, w: 4.4, face: new THREE.Vector3(0.5, 1.5, -0.7) };
}

/* ---- icons ---- */
export function makeIcon(name, color, size) {
  const m = new THREE.Mesh(icon(name), paintMat(color));
  m.scale.setScalar(size / 10);
  return m;
}

/* ---- the painted background ---- */
export function makeBackdrop() {
  const u = { a: { value: new THREE.Color() }, a2: { value: new THREE.Color() }, b: { value: new THREE.Color() }, b2: { value: new THREE.Color() }, stripe: { value: new THREE.Color() }, t: { value: 9 }, dir: { value: 1 }, aspect: { value: 1.6 } };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false,
    vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 1., 1.); }",
    fragmentShader: `
      varying vec2 v; uniform vec3 a, a2, b, b2, stripe; uniform float t, dir, aspect;
      // eight trains cross the screen side by side; each leaves its new colour behind it
      void main(){
        float d = smoothstep(.1, 1.05, length((v - vec2(.5, .6)) * vec2(min(aspect, 1.5) * .72, 1.)));
        vec3 from = mix(a, a2, d), to = mix(b, b2, d);
        float lanes = 8., id = floor(v.y * lanes), ly = fract(v.y * lanes) - .5;
        float wait = fract(sin(id * 12.98 + 4.1) * 43758.5) * .5;
        float nose = sqrt(max(0., .25 - ly * ly)) / lanes / aspect;
        float x = dir > 0. ? v.x : 1. - v.x;
        float front = (t - wait) * 1.9 - .08 + nose;
        float px = fwidth(v.x) * 1.5;
        float passed = smoothstep(front + px, front - px, x), body = smoothstep(front - .3 - px, front - .3 + px, x);
        vec3 c = mix(from, mix(to, stripe, body), passed);
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  return { mesh, u };
}
