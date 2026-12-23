import { clamp, easeOutCubic } from "../../motion";
import { wrap } from "../queue";
import { EDGE, photograph } from "./cast";
import { detailPose, mixPose, queuePose, rollPose, slotOf, tailOf } from "./layout";

/* Draws the queue. Everybody is one picture on one rectangle:
   - blur from the picture's smaller copies, so a project sharpens as it steps forward
   - a smear along its own way, so the one being served rushes past the lens
   - a cobalt tint for whoever is not in focus
   - a round magnifier with a bent edge
   Two flat canvases lie around it: the painted lane on the floor behind, the number stickers in front. */
const VS = `#version 300 es
in vec2 a; uniform vec4 u_rect; uniform vec2 u_res, u_uv0, u_uv1; out vec2 v_uv, v_a;
void main() { v_a = a; v_uv = mix(u_uv0, u_uv1, a); vec2 n = (u_rect.xy + a * u_rect.zw) / u_res * 2.0 - 1.0; gl_Position = vec4(n.x, -n.y, 0.0, 1.0); }`;
const FS = `#version 300 es
precision highp float;
uniform sampler2D u_tex; uniform int u_mode, u_taps; uniform vec2 u_blur, u_smear, u_lc, u_ls; uniform float u_lod, u_alpha, u_haze, u_duo, u_aa, u_dark; uniform vec3 u_bg, u_lo, u_hi;
in vec2 v_uv, v_a; out vec4 o;
float inside(vec2 uv) { vec2 s = step(vec2(0.0), uv) * step(uv, vec2(1.0)); return s.x * s.y; }
void main() {
  if (u_mode == 1) { // the shadow under the shoes
    vec2 d = (v_a - 0.5) * 2.0; float r = dot(d, d);
    float a = exp(-r * 3.2) * (1.0 - smoothstep(0.55, 1.0, r)) * u_alpha;
    o = vec4(vec3(0.07, 0.09, 0.16) * a * (1.0 - u_dark), a); return;
  }
  if (u_mode == 3) { // the magnifier
    vec2 d = v_a * 2.0 - 1.0; float r = length(d), edge = 1.0 - smoothstep(1.0 - u_aa, 1.0, r);
    if (edge <= 0.0) discard;
    vec2 b = d * (0.8 + 0.2 * r * r), g = u_lc + b * u_ls, e = u_lc + b * u_ls * (1.0 + 0.018 * r), f = u_lc + b * u_ls * (1.0 - 0.018 * r);
    vec4 c = textureLod(u_tex, g, 0.0) * inside(g);
    vec3 col = vec3(textureLod(u_tex, e, 0.0).r * inside(e), c.g, textureLod(u_tex, f, 0.0).b * inside(f)) + u_bg * (1.0 - c.a);
    o = vec4(col * (1.0 - 0.22 * pow(r, 5.0)), 1.0) * edge * u_alpha; return;
  }
  vec4 c = vec4(0.0);
  if (u_taps <= 1) c = textureLod(u_tex, v_uv, u_lod);
  else {
    float n = float(u_taps);
    for (int i = 0; i < u_taps; i++) { float k = float(i), r = sqrt((k + 0.5) / n), t = k * 2.39996323; c += textureLod(u_tex, v_uv + vec2(cos(t), sin(t)) * r * u_blur + u_smear * (k / (n - 1.0) - 0.5), u_lod); }
    c /= n;
  }
  if (u_duo > 0.001) { float l = smoothstep(0.04, 0.96, dot(c.rgb / max(c.a, 1e-4), vec3(0.299, 0.587, 0.114))); c.rgb = mix(c.rgb, mix(u_lo, u_hi, l) * c.a, u_duo); }
  c.rgb = mix(c.rgb, u_bg * c.a, u_haze);
  o = c * u_alpha;
}`;
const DAY = { bg: [0.905, 0.918, 0.93], lo: [0.09, 0.13, 0.52], hi: [0.86, 0.9, 1], lane: "35, 64, 255" };
const NIGHT = { bg: [0.062, 0.075, 0.106], lo: [0.03, 0.05, 0.2], hi: [0.45, 0.55, 1], lane: "108, 132, 255" };
const TANG = "255, 90, 31";
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const near = (k, dt) => 1 - Math.exp(-dt * k);

function link(gl) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  return p;
}

/** list: the projects in line. on: { open(i), ready(), lost() }. Returns a function that takes it all away, or null without WebGL. */
export function mountStage(host, q, list, on) {
  const canvases = ["floor", "gl", "over"].map((k) => { const c = document.createElement("canvas"); c.className = `sb-canvas is-${k}`; c.setAttribute("aria-hidden", "true"); return c; });
  const [floor, canvas, over] = canvases;
  const gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: true, alpha: true });
  if (!gl) return null;
  host.prepend(...canvases);
  const fg = floor.getContext("2d"), og = over.getContext("2d");
  const n = list.length;
  let dead = false;

  const prog = link(gl), U = {};
  for (const k of ["rect", "res", "uv0", "uv1", "mode", "taps", "blur", "smear", "lod", "alpha", "haze", "duo", "bg", "lo", "hi", "lc", "ls", "aa", "dark"]) U[k] = gl.getUniformLocation(prog, `u_${k}`);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(prog, "a");
  gl.enableVertexAttribArray(at);
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  gl.useProgram(prog);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const upload = (f, src) => {
    f.tex ??= gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, f.tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    [f.texW, f.texH] = [src.width, src.height];
    f.aspect = (f.texW - EDGE * 2) / (f.texH - EDGE * 2);
  };
  const people = list.map((_, i) => { const pose = queuePose(slotOf(i, q.p, n)); return { tex: null, aspect: 0.6, texH: 1, on: 0, cur: pose, from: pose, delay: 0, lx: NaN, ly: 0, sx: 0, sy: 0, hover: 0, duo: 0, air: 0 }; });
  const begin = () => { if (!dead && !q.started) { q.started = true; on.ready(); } };
  const late = setTimeout(begin, 4000);
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  photograph(list, small ? 760 : 1180, (i, cv) => { if (dead) return; upload(people[i], cv); if (people[0].tex) begin(); }, () => !dead).catch(begin);

  /* ---- size ---- */
  let [dpr, W, H] = [1, 1, 1], ratio = Math.min(window.devicePixelRatio || 1, small ? 2 : 1.5), slow = 0, seen = 0;
  const size = () => {
    dpr = ratio;
    W = Math.max(1, host.clientWidth); H = Math.max(1, host.clientHeight);
    for (const c of canvases) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
  };
  size();
  const ro = new ResizeObserver(size);
  ro.observe(host);

  /* ---- changing the view: everybody walks from where they are, one after another ---- */
  let { mode, sel } = q.ui, t0 = -1, hop = 0, dur = 1, clock = 0;
  const unsub = q.subscribe(() => {
    const u = q.ui;
    if (u.mode === mode && (u.mode !== "detail" || u.sel === sel)) return;
    const was = mode;
    mode = u.mode; sel = u.sel; t0 = clock;
    people.forEach((f, i) => {
      f.from = { ...f.cur };
      f.delay = mode === "roll" ? (slotOf(i, q.p, n) + 1.5) * 0.04 : mode === "queue" ? Math.max(0, slotOf(i, q.target, n)) * 0.04 : i === sel ? 0 : 0.06 + wrap(i - sel, n) * 0.025;
    });
    hop = mode === "roll" ? 0.05 : mode === "queue" ? 0.04 : was === "detail" ? 0.02 : 0.03;
    dur = was === "detail" && mode === "detail" ? 0.85 : 1.05;
  });

  /* ---- drawing ---- */
  let hits = [], laneW = 1, rollW = 0, lens = 0, narrow = false;
  // on a phone the queue keeps to the middle of the stage: words stand above and below it
  const place = (ps) => (narrow ? { ...ps, feet: 0.205 + ps.feet * 0.53, h: ps.h * 0.53 } : ps);
  const order = people.map((_, i) => i);
  const draw = (dt, time) => {
    clock = time;
    narrow = W / H < 0.95;
    const C = q.night ? NIGHT : DAY;
    const room = narrow ? W * 0.72 : W * 0.4; // the widest anybody may be in front
    const bs = (H / 900) * dpr * (narrow ? 0.55 : 1);
    laneW += ((mode === "queue" ? 1 : 0) - laneW) * near(6, dt);
    rollW += ((mode === "roll" ? 1 : 0) - rollW) * near(mode === "roll" ? 3.2 : 9, dt);
    people.forEach((f, i) => {
      if (f.tex) f.on = q.still ? 1 : Math.min(1, f.on + dt * 2.6);
      let to;
      if (mode === "queue") {
        const s = slotOf(i, q.p, n);
        const it = q.intro >= 1 ? 1 : easeOutCubic(clamp(q.intro * 2.4 - 0.25 - Math.max(0, s) * 0.17));
        to = place(queuePose(s + (1 - it) * 0.9));
        to.alpha *= it * tailOf(s, n);
        to.blur += (1 - it) * 10;
      } else to = mode === "roll" ? rollPose(i, n, narrow) : place(detailPose(i, sel, n, narrow));
      let pose = to, air = 0;
      if (t0 >= 0) {
        const t = q.still ? 1 : clamp((time - t0 - f.delay) / dur);
        if (t < 1) { pose = mixPose(f.from, to, ease(t)); air = Math.sin(Math.PI * t); }
      }
      const h = q.ui.hover;
      f.hover += ((mode === "roll" && h === i ? 1 : 0) - f.hover) * near(11, dt);
      f.duo += ((mode === "roll" && h >= 0 && h !== i ? 0.94 : 0) - f.duo) * near(8, dt);
      f.cur = { ...pose, feet: pose.feet - f.hover * 0.014 - air * hop, h: pose.h * (1 + f.hover * 0.04), blur: pose.blur + air * 2.2, duo: Math.min(1, pose.duo + f.duo), z: pose.z + f.hover * 50 };
      f.air = air;
    });

    fg.setTransform(dpr, 0, 0, dpr, 0, 0);
    fg.clearRect(0, 0, W, H);
    const front = people[wrap(Math.round(q.p), n)];
    if (laneW > 0.01) lane(fg, laneW * clamp(q.intro * 1.6), clamp(q.intro * 1.4), time, C.lane, Math.min(1, (W * 0.5) / (H * (narrow ? 0.26 : 0.52))), front);

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.res, canvas.width, canvas.height);
    gl.uniform3fv(U.bg, C.bg); gl.uniform3fv(U.lo, C.lo); gl.uniform3fv(U.hi, C.hi);
    gl.uniform1f(U.dark, q.night ? 1 : 0);
    order.sort((a, b) => people[a].cur.z - people[b].cur.z);
    hits = [];
    const rolling = mode === "roll";
    for (const i of order) {
      const f = people[i], ps = f.cur, alpha = ps.alpha * f.on;
      if (alpha <= 0.004 || !f.tex) { f.lx = NaN; continue; }
      // wide ones (browsers) are shorter, so they take no more room than a phone needs
      const cell = rolling && narrow ? (W * 0.94) / (n > 9 ? 4 : 3) * 1.04 : rolling ? (W * 1.5) / n + 40 : Infinity;
      const fit = Math.min(1, (room * (mode === "detail" && i === sel ? 1.08 : 1)) / (H * (narrow ? 0.448 : 0.845) * f.aspect));
      const h = Math.min(ps.h * H * (rolling ? 1 : fit), cell / f.aspect), w = h * f.aspect;
      const sway = q.still ? 0 : (q.px * 0.01 + Math.sin(time * 0.31 + i) * 0.002) * W * clamp(ps.h / 0.845) * (rolling ? 0.4 : 1);
      const cx = ps.x * W + sway, feet = ps.feet * H, x = cx - w / 2, y = feet - h;
      if (!Number.isNaN(f.lx) && dt > 0) {
        const k = q.still ? 0 : (1 / 60 / dt) * 2.4;
        f.sx += (clamp((cx - f.lx) * k, -44, 44) - f.sx) * 0.5;
        f.sy += (clamp((feet - h * 0.5 - f.ly) * k, -44, 44) - f.sy) * 0.5;
      }
      f.lx = cx; f.ly = feet - h * 0.5;
      const blur = ps.blur * bs, [mx, my] = [f.sx * dpr, f.sy * dpr], pad = blur + Math.max(Math.abs(mx), Math.abs(my)) * 0.6 + 2;
      const unit = (h * dpr) / (f.texH - EDGE * 2), [rw, rh, rim] = [f.texW * unit, f.texH * unit, EDGE * unit], scale = 1 / unit;
      const lod = Math.max(Math.log2(Math.max(1, scale)) - 0.35, Math.log2(Math.max(1, (blur * scale) / 3)), 0);
      const [sw, sh] = [Math.min(w * 0.95, h * 0.62) * dpr, Math.max(6, h * 0.075) * dpr];
      gl.uniform1i(U.mode, 1);
      gl.uniform2f(U.uv0, 0, 0); gl.uniform2f(U.uv1, 1, 1);
      gl.uniform4f(U.rect, cx * dpr - sw / 2, feet * dpr - sh * 0.72, sw, sh);
      gl.uniform1f(U.alpha, alpha * (1 - ps.haze) * 0.55 * (1 - f.air * 0.6));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindTexture(gl.TEXTURE_2D, f.tex);
      gl.uniform1i(U.mode, 0);
      gl.uniform1i(U.taps, blur > 0.35 || Math.abs(mx) + Math.abs(my) > 0.6 ? 20 : 1);
      gl.uniform2f(U.smear, mx / rw, my / rh);
      gl.uniform2f(U.uv0, -pad / rw, -pad / rh); gl.uniform2f(U.uv1, 1 + pad / rw, 1 + pad / rh);
      gl.uniform4f(U.rect, x * dpr - rim - pad, y * dpr - rim - pad, rw + pad * 2, rh + pad * 2);
      gl.uniform2f(U.blur, blur / rw, blur / rh);
      gl.uniform1f(U.lod, lod); gl.uniform1f(U.haze, ps.haze); gl.uniform1f(U.duo, ps.duo); gl.uniform1f(U.alpha, alpha);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (alpha > 0.3) hits.push({ i, x, y, w, h, z: ps.z, cx, feet });
    }

    const o = mode === "detail" && hits.find((h) => h.i === sel), [mx, my] = [q.mx, q.my];
    const onIt = o && fine.matches && !overUi && mx > o.x + o.w * 0.1 && mx < o.x + o.w * 0.9 && my > o.y && my < o.feet;
    lens += ((onIt ? 1 : 0) - lens) * near(onIt ? 10 : 14, dt);
    q.lens = lens; q.lensR = Math.min(W, H) * 0.14 * easeOutCubic(lens);
    if (lens > 0.01 && o) {
      const R = q.lensR, zoom = 2.1;
      gl.bindTexture(gl.TEXTURE_2D, people[sel].tex);
      gl.uniform1i(U.mode, 3);
      gl.uniform2f(U.uv0, 0, 0); gl.uniform2f(U.uv1, 1, 1);
      gl.uniform4f(U.rect, (mx - R) * dpr, (my - R) * dpr, R * 2 * dpr, R * 2 * dpr);
      const f = people[sel], u = o.h / (f.texH - EDGE * 2);
      gl.uniform2f(U.lc, ((mx - o.x) / u + EDGE) / f.texW, ((my - o.y) / u + EDGE) / f.texH);
      gl.uniform2f(U.ls, R / zoom / u / f.texW, R / zoom / u / f.texH);
      gl.uniform1f(U.aa, 1.5 / Math.max(1, R * dpr)); gl.uniform1f(U.alpha, 1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (rollW > 0.01 || rolled) {
      og.setTransform(dpr, 0, 0, dpr, 0, 0);
      og.clearRect(0, 0, W, H);
      rolled = rollW > 0.01;
      if (rolled) stickers(og, rollW, C.lane);
    }
    // a machine that cannot keep up gets fewer pixels, never fewer frames
    if (q.intro >= 1 && dt < 0.049 && ++seen > 60) {
      slow = slow * 0.95 + (dt > 0.024 ? 0.05 : 0);
      if (slow > 0.25 && ratio > 0.8) { ratio = Math.max(0.75, ratio - 0.25); size(); slow = 0; seen = 0; }
    }
  };
  let rolled = false;

  /* The lane: two dashed edges running up the queue, a numbered spot under each place, arrows that pulse towards the front. */
  const lane = (g, A, reveal, time, ink, fit) => {
    const P = (s) => { const p = place(queuePose(s)); return { x: p.x * W, y: p.feet * H - p.h * H * 0.012, r: p.h * H * fit * 0.3 }; };
    const cross = (s) => {
      const a = P(s - 0.05), b = P(s + 0.05), l = Math.hypot(b.x - a.x, b.y - a.y) || 1, tx = (b.x - a.x) / l, ty = (b.y - a.y) / l;
      const nx = -ty * 0.45 + 0.55, ny = tx * 0.45, m = Math.hypot(nx, ny) || 1; // lies on the floor instead of standing up
      return { nx: nx / m, ny: ny / m, tx, ty };
    };
    const last = Math.min(7, n - 1), end = -1.3 + (last + 0.6 + 1.3) * reveal;
    const fade = (s) => clamp(1 - (s - 4.2) / 3.4) * clamp((end - s) / 0.6) * A;
    g.lineCap = "butt"; g.lineJoin = "round";
    for (const side of [-1, 1]) for (let s = -1.3; s < end; s += 0.16) {
      const al = fade(s);
      if (al <= 0.01) continue;
      const a = P(s), b = P(Math.min(end, s + 0.1)), ca = cross(s), cb = cross(Math.min(end, s + 0.1));
      g.strokeStyle = `rgba(${ink}, ${0.85 * al})`;
      g.lineWidth = Math.max(1, a.r * 0.045);
      g.beginPath(); g.moveTo(a.x + side * ca.nx * a.r, a.y + side * ca.ny * a.r); g.lineTo(b.x + side * cb.nx * b.r, b.y + side * cb.ny * b.r); g.stroke();
    }
    for (let k = -1; k < last; k++) {
      const s = k + 0.5, al = fade(s);
      if (al <= 0.01) continue;
      const p = P(s), c = cross(s), z = p.r * 0.42, fx = -c.tx * z * 0.8, fy = -c.ty * z * 0.8, boost = clamp(Math.abs(q.vel) * 0.8);
      const wave = q.still ? 0.8 : 0.5 + 0.5 * Math.sin(time * 3.1 + s * 1.25);
      g.strokeStyle = `rgba(${ink}, ${al * (0.28 + 0.72 * Math.pow(wave, 3) * (1 - boost) + boost * 0.72)})`;
      g.lineWidth = Math.max(1.2, p.r * 0.07);
      g.beginPath(); g.moveTo(p.x - fx + c.nx * z, p.y - fy + c.ny * z); g.lineTo(p.x + fx, p.y + fy); g.lineTo(p.x - fx - c.nx * z, p.y - fy - c.ny * z); g.stroke();
    }
    for (let k = 0; k <= last; k++) {
      const al = fade(k);
      if (al <= 0.01) continue;
      const p = P(k), rx = p.r * 0.92, ry = rx * 0.38;
      if (!k) {
        const br = q.still ? 0.5 : 0.5 + 0.5 * Math.sin(time * 2.4);
        g.strokeStyle = `rgba(${TANG}, ${al * (0.35 + br * 0.35)})`; g.lineWidth = Math.max(1.5, rx * 0.035);
        g.beginPath(); g.ellipse(p.x, p.y, rx * (1.2 + br * 0.08), ry * (1.2 + br * 0.08), 0, 0, 7); g.stroke();
      }
      g.fillStyle = `rgba(${TANG}, ${al * (k ? 0.8 : 0.95)})`;
      g.beginPath(); g.ellipse(p.x, p.y, rx, ry, 0, 0, 7); g.fill();
    }
  };
  /* All at once: a number under everybody, larger and cobalt under the one in focus. */
  const stickers = (g, A, ink) => {
    const pts = hits.map((h) => ({ i: h.i, x: h.cx, y: h.feet })).sort((a, b) => a.x - b.x);
    if (!pts.length) return;
    const drop = narrow ? -2 : H * 0.034, fs = Math.max(13, Math.min(16, W * 0.013));
    if (!narrow) {
      g.setLineDash([5, 6]); g.strokeStyle = `rgba(${ink}, ${0.55 * A})`; g.lineWidth = 1.2; g.beginPath();
      g.moveTo(W * 0.02, pts[0].y + drop + H * 0.03); pts.forEach((p) => g.lineTo(p.x, p.y + drop)); g.lineTo(W * 0.98, pts.at(-1).y + drop + H * 0.03); g.stroke(); g.setLineDash([]);
    }
    g.globalAlpha = A; g.textAlign = "center"; g.textBaseline = "middle";
    for (const p of pts) {
      const s = 1 + people[p.i].hover * 0.28, [w, h] = [fs * 2.6 * s, fs * 1.7 * s], y = p.y + drop;
      g.fillStyle = people[p.i].hover > 0.5 ? "rgb(35, 64, 255)" : `rgb(${TANG})`;
      g.beginPath(); g.roundRect(p.x - w / 2, y - h / 2, w, h, h / 2); g.fill();
      g.fillStyle = people[p.i].hover > 0.5 ? "#fff" : "#0e1116"; g.font = `700 ${fs * s}px "Martian Mono", monospace`;
      g.fillText(String(p.i + 1).padStart(2, "0"), p.x, y + 1);
    }
    g.globalAlpha = 1;
  };
  q.draws.add(draw);

  /* ---- the visitor's hand ---- */
  const fine = window.matchMedia("(pointer: fine)");
  let id = -1, x0 = 0, p0 = 0, lx = 0, lt = 0, v = 0, moved = false, overUi = false, held = false;
  const unit = () => Math.max(200, W * 0.4);
  const local = (e) => { const r = host.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const hitAt = (x, y) => hits.reduce((b, h) => (x > h.cx - h.w * 0.4 && x < h.cx + h.w * 0.4 && y > h.y && y < h.feet && (!b || h.z > b.z) ? h : b), null);
  const down = (e) => {
    if (e.button || e.target.closest("a, button, [data-ui]")) return;
    id = e.pointerId; x0 = lx = e.clientX; lt = performance.now(); moved = false; v = 0;
    if (mode !== "queue") return;
    p0 = q.p; held = true;
  };
  const move = (e) => {
    [q.mx, q.my] = local(e);
    q.rawPx = (e.clientX / window.innerWidth) * 2 - 1;
    overUi = q.overUi = !!e.target.closest?.("a, button, [data-ui]");
    if (mode === "roll" && e.pointerType === "mouse") { const h = !overUi && hitAt(q.mx, q.my); q.set({ hover: h ? h.i : -1 }); }
    if (e.pointerId !== id) return;
    if (!moved && Math.abs(e.clientX - x0) > 6) { moved = true; if (held) { q.dragging = true; q.target = q.p; host.setPointerCapture(id); } }
    if (!q.dragging) return;
    const t = performance.now();
    v = v * 0.75 + ((e.clientX - lx) / unit() / (Math.max(1, t - lt) / 1000)) * 0.25;
    lx = e.clientX; lt = t;
    q.target = p0 - (e.clientX - x0) / unit();
  };
  const up = (e) => {
    if (e.pointerId !== id) return;
    id = -1;
    const was = q.dragging;
    q.dragging = held = false;
    if (was) {
      const raw = q.target, base = Math.round(p0);
      if (performance.now() - lt > 90) v = 0;
      const go = raw - clamp(v, -6, 6) * 0.16 + (Math.abs(raw - base) > 0.14 ? Math.sign(raw - base) * 0.34 : 0);
      q.goTo(clamp(Math.round(go), base - 3, base + 3));
      return;
    }
    if (moved || e.type === "pointercancel") return;
    const h = hitAt(...local(e));
    if (!h) return;
    if (mode === "queue" && Math.abs(slotOf(h.i, q.p, n)) >= 0.5) q.call(h.i); else if (mode === "detail" && h.i === sel) on.open(h.i); else q.open(h.i);
  };
  const leave = () => { q.mx = q.my = -999; if (mode === "roll") q.set({ hover: -1 }); };
  // sideways on a trackpad moves the queue; up and down stays with the page
  let sum = 0, wt = 0;
  const wheel = (e) => {
    if (mode === "roll" || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    const t = performance.now();
    if (t - wt > 220) sum = 0;
    if (wt > t) return;
    wt = t; sum += e.deltaX;
    if (Math.abs(sum) > 34) { q.step(Math.sign(sum)); sum = 0; wt = t + 420; }
  };
  const lost = (e) => { e.preventDefault(); on.lost(); };
  const events = [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", up], ["pointerleave", leave], ["wheel", wheel, { passive: false }]];
  events.forEach(([k, f, o]) => host.addEventListener(k, f, o));
  canvas.addEventListener("webglcontextlost", lost);

  return () => {
    dead = true;
    clearTimeout(late);
    q.draws.delete(draw);
    unsub(); ro.disconnect();
    events.forEach(([k, f]) => host.removeEventListener(k, f));
    canvas.removeEventListener("webglcontextlost", lost);
    people.forEach((f) => gl.deleteTexture(f.tex));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    canvases.forEach((c) => c.remove());
  };
}
