import * as THREE from "three";
import { clamp, range } from "../../motion";
import { drawScreen } from "../screens";
import { back, damp, ease, fitWord, frame, free, inOut, lerp, lights, makeBackdrop, makeIcon, makePhone, makeWord, paintMat, sheet } from "./kit";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const bar = (g, x, y, w, h, c, r = 6) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
/* what is on each sheet, from the first pencil line to the tests */
const SHEETS = [
  ["#1746c2", (g, W, H) => { // sketch
    g.fillStyle = "#1746c2"; g.fillRect(0, 0, W, H); g.strokeStyle = "#ffffff33"; g.lineWidth = 1;
    for (let i = 0; i < W; i += 24) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, H); g.stroke(); } for (let i = 0; i < H; i += 24) { g.beginPath(); g.moveTo(0, i); g.lineTo(W, i); g.stroke(); }
    g.strokeStyle = "#fff"; g.lineWidth = 5; g.lineJoin = "round";
    [[24, 40, W - 48, 60], [24, 130, W - 48, 190], [24, 350, W / 2 - 34, 150], [W / 2 + 10, 350, W / 2 - 34, 150], [24, 530, W - 48, 60], [24, 660, W - 48, 64]].forEach((r) => { g.beginPath(); g.roundRect(...r, 10); g.stroke(); });
    g.beginPath(); g.moveTo(24, 130); g.lineTo(W - 24, 320); g.moveTo(W - 24, 130); g.lineTo(24, 320); g.stroke();
  }],
  ["#ffffff", null], // design: the project's own drawn screen
  ["#0d1b26", (g, W, H) => { // code
    g.fillStyle = "#0d1b26"; g.fillRect(0, 0, W, H);
    const c = ["#ffc917", "#8fc9ff", "#ff7a5c", "#d9f26b", "#ffffff"];
    for (let i = 0; i < 26; i++) { let x = 24 + [0, 1, 2, 2, 3, 2, 1, 0][i % 8] * 22; for (let k = 0; k < 1 + ((i * 5) % 3); k++) { const w = 34 + ((i * 47 + k * 31) % 70); bar(g, x, 34 + i * 27, Math.min(w, W - 24 - x), 12, c[(i + k * 2) % 5]); x += w + 12; if (x > W - 50) break; } }
  }],
  ["#ffc917", (g, W, H) => { // data
    g.fillStyle = "#ffc917"; g.fillRect(0, 0, W, H);
    for (let r = 0; r < 13; r++) for (let c = 0; c < 3; c++) bar(g, 22 + c * ((W - 34) / 3), 34 + r * 55, (W - 34) / 3 - 10, 44, r ? (c === 2 && r % 3 === 1 ? "#0b7a4f" : "#ffffff") : "#0d1b26");
  }],
  ["#0b7a4f", (g, W, H) => { // test
    g.fillStyle = "#0b7a4f"; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 9; i++) { const y = 36 + i * 80; bar(g, 22, y, W - 44, 62, "#ffffff", 14); bar(g, 92, y + 24, 90 + ((i * 53) % 110), 14, "#0d1b26"); g.fillStyle = "#0b7a4f"; g.beginPath(); g.arc(56, y + 31, 20, 0, 7); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.moveTo(47, y + 32); g.lineTo(54, y + 39); g.lineTo(66, y + 24); g.stroke(); }
  }],
];
const FROM = [[-3, 4, 2], [4, 3.4, 1], [-4, -3, 2.4], [4.4, -2.4, 2], [0, 5, 3], [0, -6, 4]];
export const STEP_AT = (i) => 0.02 + i * 0.125;

/** One app put together from its sheets while you scroll: each step flies in, then all of it closes into the phone. */
export function buildScene(stage, { project, paint, ctl, onStep }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1.6, 0.1, 60);
  lights(scene);
  const bg = makeBackdrop();
  scene.add(bg.mesh);
  const stack = new THREE.Group();
  stack.rotation.order = "XYZ";
  scene.add(stack);
  const layers = SHEETS.map(([edge, draw]) => {
    const g = new THREE.Group();
    const slab = new THREE.Mesh(new RoundedBoxGeometry(1.5, 3.12, 0.08, 3, 0.04), paintMat(edge));
    const top = sheet(1.44, 3.06, 0.13, 360, draw || ((c, W, H) => drawScreen(c, W, H, project, paint)));
    top.position.z = 0.045;
    g.add(slab, top);
    stack.add(g);
    return g;
  });
  const phone = makePhone(project, paint).group;
  phone.children[0].rotation.x = 0; phone.children[0].children.forEach((c) => { c.position.y = 0; });
  phone.children[1].visible = false;
  const last = new THREE.Group();
  last.add(phone); stack.add(last); layers.push(last);
  const live = makeWord("LIVE", "#ffc917", "#d8321c");
  scene.add(live.group);
  const bits = ["check", "bolt", "heart", "open", "shut", "cursor", "play", "slash"].map((n, i) => { const m = makeIcon(n, ["#ffc917", "#d8321c", "#ffffff", "#1746c2"][i % 4], 0.55); scene.add(m); return m; });
  let step = -1, night = null, sp = null;

  return {
    scene, camera,
    resize(w, h) {
      const side = w > 860 && w > h;
      const card = stage.querySelector(".ml-build-text");
      const ratio = frame(camera, 30, w, h, 90, side ? 30 : card.offsetHeight + 10, side ? card.offsetLeft + card.offsetWidth : 0);
      camera.position.set(0, 0, ratio < 0.9 ? 11.4 : 9.6);
      camera.userData.ratio = ratio;
      const room = Math.tan(Math.PI / 12) * 2 * (camera.position.z + 1.6);
      const small = ratio < 0.9;
      live.gap = small ? 0 : 5.4; // the finished phone stands in the middle of the word
      live.high = small ? 2.05 : 0.1;
      live.width = live.letters.at(-1).userData.x - live.letters[0].userData.x + 7 + live.gap * 2;
      fitWord(live, room * ratio * (small ? 0.8 : 0.86), small ? 1.5 : 4.2, 2.2);
      bg.u.aspect.value = w / h;
    },
    update({ now, dt, p }) {
      if (night !== ctl.night) { night = ctl.night; [["a", "#a9dcef", "#10233a"], ["b", "#a9dcef", "#10233a"], ["a2", "#7cc3de", "#081320"], ["b2", "#7cc3de", "#081320"]].forEach(([k, d, n]) => bg.u[k].value.set(night ? n : d)); }
      sp = sp == null || ctl.still ? p : damp(sp, p, 9, dt);
      const now2 = ctl.still ? 0 : now;
      let s = 0;
      for (let i = 0; i < 6; i++) if (p >= STEP_AT(i) + 0.03) s = i;
      if (s !== step) { step = s; onStep(s); }
      const close = inOut(range(sp, 0.8, 0.92));
      stack.rotation.set(lerp(0.42, 0, close), lerp(-0.72, 0, close) + Math.sin(now2 * 0.5) * 0.05, lerp(0.16, 0, close));
      const small = camera.userData.ratio < 0.9;
      stack.position.y = small ? -0.62 * close : 0;
      stack.scale.setScalar(lerp(small ? 0.98 : 1.12, small ? 0.95 : 1.24, close));
      layers.forEach((g, i) => {
        const k = clamp((sp - STEP_AT(i)) / 0.115);
        const e = i === 5 ? ease(k) : back(k);
        const [x, y, z] = FROM[i];
        const rest = lerp((i - 2.2) * 0.62, i === 5 ? 0.1 : -0.02 * (5 - i), close);
        g.visible = k > 0.001 && !(close > 0.97 && i < 5);
        g.position.set(lerp(x, 0, e), lerp(y, 0, e), lerp(z + rest, rest, e));
        g.rotation.set((1 - e) * 1.2 * (i % 2 ? 1 : -1), (1 - e) * 1.6, (1 - e) * 0.6);
      });
      const up = range(sp, 0.86, 0.98);
      live.group.visible = up > 0;
      live.group.position.set(0, live.high, small ? -0.4 : -1.2);
      live.letters.forEach((m, i) => { const e = back(clamp(up * 1.6 - i * 0.18)); m.position.x = m.userData.x + (i < 2 ? -live.gap : live.gap); m.rotation.x = (1 - e) * -1.6; m.position.y = (1 - e) * -8; m.scale.setScalar(Math.max(0.001, e)); });
      const pop = ease(range(sp, 0.88, 1));
      bits.forEach((m, i) => {
        const a = (i / bits.length) * 6.28 + 0.4, rx = (small ? 1.5 : 2.9) * pop, ry = 2.05 * pop;
        m.visible = pop > 0.01;
        m.position.set(Math.cos(a) * rx, Math.sin(a) * ry + Math.sin(now2 + i) * 0.07, 0.7);
        m.rotation.set(Math.sin(now2 * 0.6 + i) * 0.4, (1 - pop) * 5 + Math.sin(now2 * 0.5 + i) * 0.5, 0);
        m.scale.setScalar(0.055 * Math.max(0.001, pop));
      });
      camera.lookAt(0, 0, 0);
    },
    dispose() { free(scene); },
  };
}
