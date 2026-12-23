import * as THREE from "three";
import { clamp } from "../../motion";
import { back, damp, fitWord, frame, free, lights, makeBackdrop, makeIcon, makeWord } from "./kit";

const NAMES = ["open", "pin", "shut", "heart", "bolt", "less", "check", "slash", "more", "bubble", "toggle", "play", "hash", "card", "cursor", "frame"];
/** The name in letters as tall as the page allows, in a river of everything that flew past on the way here. */
export function finaleScene(stage, { word, ctl }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1.6, 0.1, 60);
  camera.position.z = 14;
  lights(scene);
  const bg = makeBackdrop();
  scene.add(bg.mesh);
  const name = makeWord(word, "#0d1b26", "#d8321c");
  scene.add(name.group);
  const river = Array.from({ length: 26 }, (_, i) => {
    const m = makeIcon(NAMES[i % NAMES.length], ["#1746c2", "#d8321c", "#ffffff"][i % 3], 0.5 + ((i * 29) % 11) / 16);
    scene.add(m);
    return { m, z: [-3.5, 1.6, 3.6][i % 3], y: (((i * 61) % 100) / 100 - 0.5) * 1.9, at: ((i * 37) % 100) / 100, v: 0.028 + (i % 3) * 0.012 };
  });
  let ratio = 1.6, night = null, come = 0, mx = 0, my = 0, tx = 0, ty = 0;
  const move = (e) => { const r = stage.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width) * 2 - 1; ty = ((e.clientY - r.top) / r.height) * 2 - 1; };
  stage.addEventListener("pointermove", move);
  return {
    scene, camera,
    resize(w, h) {
      ratio = frame(camera, 30, w, h, 84, 16);
      const tall = Math.tan(Math.PI / 12) * 28;
      fitWord(name, tall * ratio * 0.88, tall * 0.7, 2.6);
      bg.u.aspect.value = w / h;
    },
    update({ now, dt, inn }) {
      if (night !== ctl.night) {
        night = ctl.night;
        for (const [k, d, n] of [["a", "#ffc917", "#10233a"], ["b", "#ffc917", "#10233a"], ["a2", "#f5b400", "#0a131b"], ["b2", "#f5b400", "#0a131b"]]) bg.u[k].value.set(night ? n : d);
        name.mats[0].color.set(night ? "#ffc917" : "#0d1b26");
      }
      const still = ctl.still, t = still ? 0 : now;
      come = still ? 1 : clamp(come + (inn > 0.45 ? dt / 1.3 : inn < 0.05 ? -dt : 0));
      mx = damp(mx, still ? 0 : tx, 4, dt); my = damp(my, still ? 0 : ty, 4, dt);
      name.group.rotation.set(my * 0.1, mx * 0.2, 0);
      name.letters.forEach((m, i) => {
        const e = back(clamp(come * 1.7 - i * 0.1));
        m.rotation.x = (1 - e) * -1.8; m.position.y = (1 - e) * -9 + Math.sin(t * 1.1 + i * 0.6) * 0.12;
        m.scale.setScalar(Math.max(0.001, e));
      });
      river.forEach(({ m, z, y, at, v }, i) => {
        m.visible = ratio > 0.95 || i % 3 === 0; // on a phone only the ones behind the name
        const hh = Math.tan(Math.PI / 12) * (14 - z), across = hh * ratio + 1;
        const k = (at + t * v) % 1;
        m.position.set((k * 2 - 1) * across, y * hh * 0.8 + Math.sin(k * 9 + i) * 0.3, z);
        m.rotation.set(t * 0.3 + i, t * 0.4 + i * 2, 0);
      });
    },
    dispose() { stage.removeEventListener("pointermove", move); free(scene); },
  };
}
