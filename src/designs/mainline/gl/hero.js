import * as THREE from "three";
import { iconsOf, paintOf, wordOf } from "../worlds";
import { TAU, back, damp, ease, fitWord, frame, free, inOut, lerp, lights, makeBackdrop, makeIcon, makeLaptop, makePhone, makeWord, paintMat } from "./kit";
import { icon } from "./glyphs";

const R = 5.3, FLOOR = -1.75, FOV = 32, AUTO = 7.5, EDGE = 7.5;
/* where the icons hover: across and up as parts of half the view, and how near */
const SPOTS = [[-0.86, 0.5, 1.5], [0.88, 0.36, 1], [-0.68, -0.12, 4], [0.74, -0.18, 4.4], [-0.94, -0.42, 3], [0.94, 0.8, 1.6], [-0.9, 0.9, 0.4]];

/** The turntable: up to six projects standing on a railway turntable, the one in front lit by its own colours. */
export function heroScene(stage, { stops, ctl, onChange, onOpen }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1.6, 0.1, 80);
  const n = stops.length, STEP = TAU / Math.max(3, n);
  lights(scene);
  const back0 = makeBackdrop();
  scene.add(back0.mesh);

  /* the table */
  const table = new THREE.Group();
  table.position.y = FLOOR;
  const top = paintMat("#0c2a86", { roughness: 0.22, metalness: 0.15, transparent: true, opacity: 0.86 });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(EDGE, EDGE, 0.34, 96), top);
  disc.position.y = -0.17; disc.renderOrder = 2;
  const hole = new THREE.Mesh(new THREE.CircleGeometry(EDGE, 96), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilZPass: THREE.ReplaceStencilOp }));
  hole.rotation.x = -Math.PI / 2; hole.renderOrder = -6;
  const steel = paintMat("#eef3f5", { roughness: 0.25, metalness: 0.6 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(EDGE, 0.075, 8, 120), paintMat("#ffc917"));
  rim.rotation.x = Math.PI / 2;
  table.add(hole, disc, rim);
  for (const r of [6.5, 6.98]) { const rail = new THREE.Mesh(new THREE.TorusGeometry(r, 0.035, 6, 120), steel); rail.rotation.x = Math.PI / 2; rail.position.y = 0.05; table.add(rail); }
  const ties = new THREE.InstancedMesh(new THREE.BoxGeometry(0.78, 0.05, 0.16), paintMat("#0d1b26"), 84);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 84; i++) { const a = (i / 84) * TAU; ties.setMatrixAt(i, m4.compose(new THREE.Vector3(Math.sin(a) * 6.74, 0.02, Math.cos(a) * 6.74), q.setFromAxisAngle(up, a + Math.PI / 2), one)); }
  table.add(ties);
  scene.add(table);

  /* devices, and the same devices upside down in the polished floor */
  const items = stops.map((p, i) => {
    const d = (p.device === "phone" ? makePhone : makeLaptop)(p, paintOf(i, false));
    const place = new THREE.Group();
    place.rotation.y = i * STEP;
    d.group.position.set(0, 0.02, R - (p.device === "phone" ? 0 : 0.5));
    const twin = d.group.clone();
    twin.traverse((o) => {
      if (!o.isMesh) return;
      o.material = o.material.clone();
      Object.assign(o.material, { stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilRef: 1 });
      o.renderOrder = -4;
    });
    const under = new THREE.Group();
    under.scale.y = -1;
    under.add(twin);
    place.add(d.group, under);
    table.add(place);
    d.group.traverse((o) => { o.userData.stop = i; });
    return { ...d, p, twin };
  });
  const words = stops.map((p, i) => {
    const w = makeWord(wordOf(p), "#fff", "#000");
    w.group.visible = false;
    w.paint = () => { const c = paintOf(i, ctl.night); w.mats[0].color.set(c.word); w.mats[1].color.set(c.side); };
    scene.add(w.group);
    return w;
  });

  const bits = SPOTS.map((s, i) => { const m = makeIcon("bolt", "#fff", 0.62 + ((i * 37) % 10) / 24); scene.add(m); return { m, s, turn: i * 1.7 }; });
  const cursor = makeIcon("cursor", "#ffffff", 0.72);
  cursor.material = [paintMat("#ffffff"), paintMat("#0d1b26")];
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 48), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, depthTest: false }));
  ring.renderOrder = 5;
  scene.add(cursor, ring);

  let pos = 0, target = 0, now = 0, at = -1, changed = -9, auto = 0, old = null, dressed = true, night = null, fit = 1, told = "";
  let drag = null, spin = 0;
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  const wrap = (i) => ((Math.round(i) % n) + n) % n;
  let ratio = 1.6;
  const halfH = (z) => Math.tan((FOV * Math.PI) / 360) * (camera.position.z - z);

  const dress = () => {
    const c = paintOf(at, ctl.night), names = iconsOf(stops[at]);
    bits.forEach((b, i) => { b.m.geometry = icon(names[i % names.length]); b.m.material.color.set(c.pop[i % 3]); });
  };
  const tint = (first) => {
    const c = paintOf(at, ctl.night), { u } = back0;
    if (!first) { u.a.value.copy(u.b.value); u.a2.value.copy(u.b2.value); }
    u.b.value.set(c.bg); u.b2.value.set(c.edge); u.stripe.value.set(c.pop[0]);
    if (first) { u.a.value.copy(u.b.value); u.a2.value.copy(u.b2.value); }
    top.userData.to = new THREE.Color(c.edge);
    if (first) top.color.copy(top.userData.to);
  };
  const turnTo = (i, dir) => {
    const first = at < 0;
    if (!first) old = { w: words[at], at: now };
    at = i; changed = first ? now - 0.2 : now; auto = 0; dressed = false;
    back0.u.dir.value = dir || 1;
    tint(first);
    words.forEach((w) => { w.group.visible = false; });
    if (old?.w === words[at]) old = null;
    if (!first) onChange(i, dir);
  };
  ctl.to = (d) => { target = Math.round(target) + d; spin = 0; auto = 0; };
  ctl.jump = (i) => { let d = i - wrap(target); if (d > n / 2) d -= n; if (d < -n / 2) d += n; ctl.to(d); };

  /* hands on the table */
  const down = (e) => {
    if (e.button || e.target.closest("a,button,[data-solid]")) return;
    drag = { x: e.clientX, y: e.clientY, from: target, moved: 0, id: e.pointerId, t: e.timeStamp, v: 0 };
  };
  const move = (e) => {
    const r = stage.getBoundingClientRect();
    if (e.pointerType !== "touch") { mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1; mouse.y = ((e.clientY - r.top) / r.height) * 2 - 1; }
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 6) { stage.setPointerCapture(e.pointerId); stage.classList.add("is-dragging"); }
    if (Math.abs(dx) > 6) drag.moved = 1;
    const next = drag.from - dx / Math.max(260, r.width * 0.32);
    drag.v = lerp(drag.v, (next - target) / Math.max(1, e.timeStamp - drag.t), 0.4); drag.t = e.timeStamp;
    if (drag.moved) { target = next; auto = 0; }
  };
  const ray = new THREE.Raycaster();
  const lift = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    stage.classList.remove("is-dragging");
    if (drag.moved) target = Math.round(target + Math.max(-1, Math.min(1, drag.v * 160)));
    else if (e.type === "pointerup") {
      const r = stage.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
      const hit = ray.intersectObjects(items.map((d) => d.group), true)[0];
      if (hit) { const i = hit.object.userData.stop; if (i === at) onOpen(stops[i]); else ctl.jump(i); }
    }
    drag = null;
  };
  const on = [["pointerdown", down], ["pointermove", move], ["pointerup", lift], ["pointercancel", lift]];
  on.forEach(([k, f]) => stage.addEventListener(k, f));

  return {
    scene, camera,
    resize(w, h) {
      ratio = frame(camera, FOV, w, h, 84, stage.querySelector(".ml-deck")?.offsetHeight || 0);
      const tall = ratio < 0.95;
      camera.position.set(0, tall ? 2.6 : 2.3, 15);
      const wide = halfH(R) * 2 * ratio;
      fit = Math.min(1, (wide * 0.9) / 4.4);
      items.forEach((d) => { const s = d.p.device === "phone" ? Math.min(1.04, fit * 1.7) : fit; d.group.scale.setScalar(s); d.twin.scale.setScalar(s); d.s = s; });
      const room = halfH(0) * 2 * ratio;
      words.forEach((wd) => { wd.h = fitWord(wd, room * (tall ? 0.9 : 0.8), tall ? 2.9 : 3.6, tall ? 2.3 : 1.9); });
      camera.userData.look = tall ? 0.3 : 0.55;
      camera.userData.word = tall ? 1.35 : 0.55;
      back0.u.aspect.value = w / h;
    },
    update({ now: t, dt, p }) {
      now = t;
      if (at < 0) turnTo(0, 1);
      if (night !== ctl.night) { night = ctl.night; tint(true); dress(); words.forEach((x) => x.paint()); }
      const still = ctl.still;
      if (ctl.auto && !still && !drag && !ctl.busy && n > 1 && p < 0.4) { auto += dt / AUTO; if (auto >= 1) ctl.to(1); }
      const shown = ctl.auto ? auto.toFixed(2) : "0";
      if (shown !== told) { told = shown; stage.style.setProperty("--auto", shown); }
      const before = pos;
      pos = still ? target : damp(pos, target, drag ? 14 : 4.2, dt);
      spin = damp(spin, (pos - before) / Math.max(dt, 0.004), 6, dt);
      const near = wrap(target);
      if (near !== at) turnTo(near, target > pos ? 1 : -1);
      const age = still ? 9 : now - changed;

      table.rotation.y = -pos * STEP;
      back0.u.t.value = age / 1.05;
      if (top.userData.to) top.color.lerp(top.userData.to, 1 - Math.exp(-5 * dt));
      mouse.sx = damp(mouse.sx, still ? 0 : mouse.x, 4, dt); mouse.sy = damp(mouse.sy, still ? 0 : mouse.y, 4, dt);
      items.forEach((d, i) => {
        const off = Math.abs(((((i - pos) % n) + n * 1.5) % n) - n / 2);
        const front = Math.max(0, 1 - off);
        d.group.rotation.y = d.twin.rotation.y = front * (mouse.sx * 0.28 + (still ? 0 : Math.sin(now * 0.8) * 0.05)) + (1 - front) * spin * 0.05;
      });

      /* words flip up letter by letter; the last one falls away */
      const show = (wd, age2, out) => {
        const x = wd.letters.length;
        wd.group.visible = !out || age2 < 0.4 + x * 0.035;
        wd.group.position.set(-mouse.sx * 0.25, camera.userData.word + wd.h / 2 + p * 1.6, 0);
        wd.letters.forEach((m, i) => {
          const k = Math.min(1, Math.max(0, (age2 - i * 0.035 - (out ? 0 : 0.16)) / (out ? 0.34 : 0.75)));
          const e = out ? 1 - k * k : back(k);
          m.rotation.x = out ? (1 - e) * 1.5 : (1 - e) * -1.6;
          m.scale.setScalar(Math.max(0.001, out ? e : Math.min(1, k * 3)));
          m.position.y = (1 - e) * (out ? 4 : -7);
          m.rotation.y = mouse.sx * 0.12 + (still ? 0 : Math.sin(now * 0.9 + i * 0.5) * 0.03);
        });
      };
      if (old && old.w !== words[at]) { show(old.w, now - old.at, true); if (now - old.at > 1.2 || still) { old.w.group.visible = false; old = null; } }
      show(words[at], age, false);

      /* icons burst out, change, and come back */
      if (!dressed && age > 0.32) { dressed = true; dress(); }
      const away = age < 0.32 ? ease(age / 0.32) : 1 - ease(Math.min(1, (age - 0.32) / 0.95));
      bits.forEach(({ m, s, turn }, i) => {
        const hh = halfH(s[2]);
        const far = 1 + away * 1.5;
        const bob = still ? 0 : Math.sin(now * 0.7 + turn) * 0.12;
        m.position.set(s[0] * hh * ratio * far * (ratio < 0.95 ? 0.95 : 1) + mouse.sx * s[2] * 0.08, camera.userData.look + s[1] * hh * far + bob + p * (1 + (i % 3)), s[2] + away * 2);
        m.rotation.set(Math.sin(now * 0.5 + turn) * 0.35 + away * 3, Math.sin(now * 0.4 + turn * 2) * 0.6 + away * 4, Math.sin(turn) * 0.4);
        m.visible = away < 0.98 && !(ratio < 0.95 && (i > 1));
      });

      /* a pointer comes in and presses the screen */
      const c = age - 1.5, it = items[at];
      const go = inOut(Math.min(1, Math.max(0, c / 0.8))) * (1 - inOut(Math.min(1, Math.max(0, (c - 1.9) / 0.6))));
      cursor.visible = !still && go > 0.01 && !drag;
      ring.visible = false;
      if (cursor.visible) {
        const [fx, fy, fz] = [it.face.x * it.s, FLOOR + it.face.y * it.s, R + it.face.z * it.s];
        const press = Math.max(0, 1 - Math.abs(c - 1.1) / 0.16);
        cursor.position.set(lerp(5 * ratio * 0.6, fx + 0.22, go), lerp(-2.5, fy - 0.28, go), fz + 0.45 - press * 0.2);
        cursor.rotation.set(0.1, -0.35, 0.06);
        const r = (c - 1.1) / 0.6;
        if (r > 0 && r < 1) { ring.visible = true; ring.position.set(fx, fy, fz + 0.3); ring.scale.setScalar(0.3 + ease(r) * 2.2); ring.material.opacity = 1 - r; }
      }

      const rise = inOut(p);
      camera.position.x = mouse.sx * 0.5;
      const y0 = ratio < 0.95 ? 2.6 : 2.3;
      camera.position.y = y0 + rise * 3.4 - mouse.sy * 0.25;
      camera.lookAt(0, camera.userData.look - rise * 0.6, 0);
    },
    dispose() { on.forEach(([k, f]) => stage.removeEventListener(k, f)); free(scene); },
  };
}
