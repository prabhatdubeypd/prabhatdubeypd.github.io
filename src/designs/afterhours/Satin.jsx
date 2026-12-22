import { useEffect, useRef } from "react";
import { onFrame, useReducedMotion, view } from "../motion";

const VERT = "attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }";
const FRAG = `precision mediump float;
uniform vec2 uRes; uniform float uTime; uniform vec2 uLight; uniform vec3 uShadow; uniform vec3 uBase; uniform vec3 uHi; uniform float uVig;
float h(vec2 p, float t) {
  float a = sin(p.x * 1.25 + sin(p.y * 0.85 + t * 0.7) * 1.7 + t * 0.3);
  float b = sin(p.y * 1.6 + p.x * 0.45 - t * 0.22 + sin(p.x * 0.75 - t * 0.5) * 1.3);
  return a * 0.62 + b * 0.38 + sin((p.x + p.y) * 2.2 + t * 0.4 + a) * 0.12;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = (uv - 0.5) * vec2(uRes.x / uRes.y, 1.0) * 2.4;
  float t = uTime * 0.05, e = 0.012, h0 = h(p, t);
  vec2 g = vec2(h(p + vec2(e, 0.0), t) - h0, h(p + vec2(0.0, e), t) - h0) / e;
  float d = clamp(dot(normalize(vec3(-g * 0.35, 1.0)), normalize(vec3(uLight, 0.75))), 0.0, 1.0);
  vec3 col = mix(uShadow, uBase, smoothstep(0.25, 0.8, d));
  col = mix(col, uHi, smoothstep(0.55, 1.0, d) * 0.55 + pow(d, 14.0) * 0.6);
  col *= 1.0 - uVig * smoothstep(0.35, 1.05, length((uv - vec2(0.5, 0.42)) * vec2(1.1, 1.0)));
  gl_FragColor = vec4(col, 1.0);
}`;
// shadow, base, highlight, darkening at the edges
const NIGHT = [11, 9, 8, 22, 18, 15, 44, 36, 29, 0.45];
const DAY = [216, 206, 191, 236, 229, 217, 250, 246, 239, 0.08];

/** Slow folds of cloth behind everything, lit from wherever the cursor is. Soft enough to draw small and at half rate. */
export default function Satin({ dark }) {
  const canvas = useRef(null);
  const goal = useRef(dark ? NIGHT : DAY);
  const still = useReducedMotion();
  useEffect(() => { goal.current = dark ? NIGHT : DAY; }, [dark]);

  useEffect(() => {
    const el = canvas.current;
    const gl = el.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) return undefined; // the page colour stays
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return undefined;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    const u = Object.fromEntries(["uRes", "uTime", "uLight", "uShadow", "uBase", "uHi", "uVig"].map((n) => [n, gl.getUniformLocation(prog, n)]));

    const size = () => {
      el.width = Math.max(1, Math.round(innerWidth * 0.4));
      el.height = Math.max(1, Math.round(innerHeight * 0.4));
      gl.viewport(0, 0, el.width, el.height);
    };
    size();
    const light = [-0.45, 0.6], to = [-0.45, 0.6];
    const move = (e) => { to[0] = -0.45 + (e.clientX / innerWidth - 0.5) * 0.5; to[1] = 0.6 - (e.clientY / innerHeight - 0.5) * 0.4; };
    window.addEventListener("resize", size);
    window.addEventListener("pointermove", move, { passive: true });

    const c = [...goal.current];
    const touch = window.matchMedia("(pointer: coarse), (max-width: 767px)").matches;
    let drawn = -99, y = -1, scrolled = -999;
    const stop = onFrame((now) => {
      if (view.y !== y) { y = view.y; scrolled = now; }
      if (now - drawn < 31 || (touch && drawn > 0 && now - scrolled < 160)) return; // a phone's effort goes to the scrolling first
      drawn = now;
      goal.current.forEach((v, i) => { c[i] += (v - c[i]) * 0.08; }); // day and night melt into each other
      light.forEach((v, i) => { light[i] += (to[i] - v) * 0.03; });
      gl.uniform2f(u.uRes, el.width, el.height);
      gl.uniform1f(u.uTime, still ? 12 : now / 1000);
      gl.uniform2f(u.uLight, ...light);
      gl.uniform3f(u.uShadow, c[0] / 255, c[1] / 255, c[2] / 255);
      gl.uniform3f(u.uBase, c[3] / 255, c[4] / 255, c[5] / 255);
      gl.uniform3f(u.uHi, c[6] / 255, c[7] / 255, c[8] / 255);
      gl.uniform1f(u.uVig, c[9]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
    return () => { stop(); window.removeEventListener("resize", size); window.removeEventListener("pointermove", move); };
  }, [still]);

  return <canvas ref={canvas} aria-hidden="true" className="ah-satin" />;
}
