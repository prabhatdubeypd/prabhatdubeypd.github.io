import * as THREE from "three";
import { BlendFunction, BloomEffect, EffectComposer, EffectPass, NoiseEffect, RenderPass, ToneMappingEffect, ToneMappingMode, VignetteEffect } from "postprocessing";
import { mulberry32 } from "./noise.js";
import { moteFragmentShader, moteVertexShader, particleFragmentShader, particleVertexShader } from "./shaders.js";
import { buildShapes, SHAPES } from "./shapes.js";
import { BACKGROUND, EXPOSURE } from "./theme.js";
import { clamp, damp, ease, fitOf, lerp, liftOf, RAD } from "./view.js";

const countFor = (w, still) => (still ? 30000 : w < 700 ? 34000 : w < 1100 ? 62000 : w < 1700 ? 104000 : 132000);
const LAST = SHAPES.length - 1;

/* The grains are worked out away from the page, once per visit, so nothing on it stutters meanwhile. */
let grains = null;
function loadGrains(n) {
  grains ||= new Promise((ok) => {
    const here = () => ok(buildShapes(n));
    try {
      const w = new Worker(new URL("./grains.worker.js", import.meta.url), { type: "module" });
      w.onmessage = (e) => { ok(e.data); w.terminate(); };
      w.onerror = () => { w.terminate(); here(); };
      w.postMessage(n);
    } catch { here(); }
  });
  return grains;
}

function dust() {
  const N = 1200, rnd = mulberry32(0xcafe1234);
  const [pos, size, phase, rise] = [new Float32Array(N * 3), new Float32Array(N), new Float32Array(N), new Float32Array(N)];
  for (let i = 0; i < N; i++) {
    pos.set([(rnd() - 0.5) * 44, (rnd() - 0.5) * 30, -8 - rnd() * 24], i * 3);
    size[i] = rnd() < 0.012 ? 1.6 + rnd() * 0.8 : 0.33 + Math.pow(rnd(), 3) * 0.95;
    phase[i] = rnd() * Math.PI * 2;
    rise[i] = 0.05 + rnd() * 0.16;
  }
  const g = new THREE.BufferGeometry();
  for (const [k, a, n] of [["position", pos, 3], ["aSize", size, 1], ["aPhase", phase, 1], ["aRise", rise, 1]]) g.setAttribute(k, new THREE.BufferAttribute(a, n));
  return points(g, moteVertexShader, moteFragmentShader, { uTime: 0, uPixelRatio: 1, uParallaxX: 0, uParallaxY: 0 });
}

function points(geometry, vertexShader, fragmentShader, values) {
  const uniforms = Object.fromEntries(Object.entries(values).map(([k, value]) => [k, { value }]));
  const mesh = new THREE.Points(geometry, new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
  mesh.frustumCulled = false; // the cloud is always the subject, and measuring it costs a pass over every grain
  return mesh;
}

/** The cloud: every grain knows its place in all five subjects; scrolling moves it from one to the next. */
function cloud(g) {
  const geo = new THREE.BufferGeometry(), rnd = mulberry32(0x51ed270b);
  const attr = (a, n) => new THREE.BufferAttribute(a, n);
  const sets = SHAPES.map((_, i) => ({ Pos: attr(g.positions[i], 3), Col: attr(g.colors[i], 3), Size: attr(g.sizes[i], 1), Orb: attr(g.orbits[i], 1) }));
  geo.setAttribute("position", sets[0].Pos); // never read by the shader; three counts the grains with it
  geo.setAttribute("aRand", attr(Float32Array.from({ length: g.count * 3 }, rnd), 3));
  // all subjects go to the graphics card with the first picture, so no section stutters when it starts
  sets.forEach((s, i) => Object.entries(s).forEach(([k, a]) => geo.setAttribute(`warm${k}${i}`, a)));
  const mesh = points(geo, particleVertexShader, particleFragmentShader, {
    uTime: 0, uMorph: 0, uSize: 1, uExposure: EXPOSURE, uPixelRatio: 1, uMouse: new THREE.Vector3(999, 999, 0), uMouseForce: 0, uMouseGlow: 0,
    uSpinY: 0, uSpinZ: 0, uTiltX: 0, uOriginY: 0, uRim: 0, uIntro: 0, uVelocity: 0, uDriftY: 0, uFit: 1, uShut: 0,
  });
  let pair = "";
  mesh.userData.pair = (a, b) => {
    if (pair === `${a}${b}`) return;
    pair = `${a}${b}`;
    for (const k of ["Pos", "Col", "Size", "Orb"]) { geo.setAttribute(`a${k}A`, sets[a][k]); geo.setAttribute(`a${k}B`, sets[b][k]); }
  };
  mesh.userData.pair(0, 1);
  return mesh;
}

/** Puts the canvas into `host`. Returns { draw(dt, seconds), stop } or null when the browser has no WebGL. */
export function mountStage(host, v, on) {
  const canvas = document.createElement("canvas");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: "high-performance" });
  } catch { return null; }
  renderer.toneMapping = THREE.NoToneMapping; // the last pass does it, after the glow
  host.append(canvas);

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
  scene.background = new THREE.Color(BACKGROUND);
  const composer = new EffectComposer(renderer, { multisampling: 0, depthBuffer: false, stencilBuffer: false, frameBufferType: THREE.HalfFloatType });
  composer.addPass(new RenderPass(scene, camera));
  // the threshold sits just above the backdrop: it never glows by itself, a single dim grain still does
  const noise = new NoiseEffect({ premultiply: true, blendFunction: BlendFunction.SOFT_LIGHT });
  noise.blendMode.opacity.value = 0.24; // hides the bands that dark gradients are full of
  composer.addPass(new EffectPass(camera,
    new BloomEffect({ intensity: 1.5, luminanceThreshold: 0.13, luminanceSmoothing: 0.42, mipmapBlur: true, radius: 0.86 }),
    new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
    new VignetteEffect({ eskil: false, offset: 0.32, darkness: 0.6 }), noise));

  // sharpness steps down when a device cannot keep up
  const sharp = [devicePixelRatio > 2 ? 1.35 : 1.75, 1.25, 1, 0.75].map((x) => Math.min(x, devicePixelRatio)).filter((x, i, l) => !i || x < l[i - 1]);
  let level = 0, slow = 0, seen = 0, dead = false, field = null, dirty = true, since = 0;
  const size = () => {
    v.w = host.clientWidth || 1; v.h = host.clientHeight || 1;
    renderer.setPixelRatio(sharp[level]);
    composer.setSize(v.w, v.h);
    camera.aspect = v.w / v.h;
    camera.updateProjectionMatrix();
    dirty = true;
  };
  const ro = new ResizeObserver(size);
  ro.observe(host);
  size();

  const motes = v.w >= 820 ? dust() : null;
  if (motes) scene.add(motes);
  loadGrains(countFor(v.w, v.still)).then((g) => {
    if (dead) return;
    field = cloud(g);
    scene.add(field);
    dirty = true;
    on.ready(g.count);
  });
  const lost = (e) => { e.preventDefault(); on.lost(); };
  canvas.addEventListener("webglcontextlost", lost);

  const spinY = SHAPES.map(() => 0), spinZ = SHAPES.map(() => 0);
  let was = 0, wasRaw = -1;
  const draw = (dt, time) => {
    // with motion turned off a picture is only drawn when the page has moved
    if (v.still && !dirty && Math.abs(v.raw - wasRaw) < 0.0005) return;
    dirty = false; wasRaw = v.raw;
    if (!v.still) {
      slow = lerp(slow, dt, 0.06);
      if (++seen > 90 && slow > 0.024 && level < sharp.length - 1) { level++; seen = 0; slow = 0; size(); }
    }
    const [px, py] = [v.sx, v.sy], step = Math.max(dt, 1 / 240);
    v.sx = damp(v.sx, v.px, 4.5, dt); v.sy = damp(v.sy, v.py, 4.5, dt);
    const rest = clamp(1 - (Math.hypot(v.sx - px, v.sy - py) / step) * 1.6);
    v.dwell = damp(v.dwell, rest, rest > v.dwell ? 1.6 : 7, dt); // the light swells while the pointer holds still

    const a = v.at, b = Math.min(a + 1, LAST), m = v.morph, A = SHAPES[a], B = SHAPES[b], mix = (k) => lerp(A[k], B[k], m);
    if ((a === 2 || a === 3) && was !== 2 && was !== 3 && was !== LAST) spinY[3] = -0.3; // India turns to the front as the globe comes together
    was = a;
    if (!v.still) SHAPES.forEach((s, i) => { if (i !== 3 || a === 3 || (a === 2 && m > 0.3)) spinY[i] += s.spinY * dt; spinZ[i] += s.spinZ * dt; });
    const t = v.still ? 0 : time, ratio = renderer.getPixelRatio();
    v.camZ = v.still ? mix("camZ") : damp(v.camZ, mix("camZ"), 3, dt);
    camera.position.set(v.still ? 0 : v.sx * 0.42, v.still ? 0 : v.sy * 0.3, v.camZ);
    camera.lookAt(0, 0, 0);

    if (motes) {
      const u = motes.material.uniforms;
      u.uTime.value = t; u.uPixelRatio.value = ratio; u.uParallaxX.value = -v.sx * 1.3; u.uParallaxY.value = -v.sy * 0.95;
    }
    if (field) {
      if (v.go && v.intro < 1) { since += dt; v.intro = 1 - Math.pow(1 - clamp(since / 1.9), 2); }
      field.userData.pair(a, b);
      const u = field.material.uniforms, halfH = RAD * v.camZ;
      const set = (k, x) => { u[k].value = Number.isFinite(x) ? x : 0; }; // one NaN would turn the whole cloud black
      set("uTime", t); set("uMorph", m); set("uIntro", v.intro); set("uVelocity", v.speed);
      set("uSpinY", lerp(spinY[a], spinY[b], m)); set("uSpinZ", lerp(spinZ[a], spinZ[b], m));
      set("uTiltX", lerp(lerp(A.tiltFrom, A.tiltTo, ease(v.local)), B.tiltFrom, a === LAST ? 0 : m));
      set("uDriftY", mix("driftY") * v.local); set("uOriginY", mix("originY") + lerp(liftOf(v, a), liftOf(v, b), m)); set("uRim", mix("rim"));
      set("uFit", lerp(fitOf(v, a), fitOf(v, b), m)); set("uShut", a === LAST ? v.shut : 0);
      set("uSize", clamp(v.h / 860, 0.78, 1.62)); set("uPixelRatio", ratio);
      u.uMouse.value.set(v.sx * halfH * camera.aspect, v.sy * halfH, 0);
      set("uMouseForce", v.still ? 0 : mix("mouseForce")); set("uMouseGlow", v.still ? 0 : mix("mouseGlow") * (0.45 + v.dwell * 0.55));
    }
    composer.render(dt);
  };
  return {
    draw,
    stop() {
      dead = true;
      ro.disconnect();
      canvas.removeEventListener("webglcontextlost", lost);
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
      composer.dispose(); renderer.dispose(); renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
