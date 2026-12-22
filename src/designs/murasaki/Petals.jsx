import { useEffect, useRef } from "react";
import { onFrame, useReducedMotion, view } from "../motion";

const COUNT = window.matchMedia("(pointer: coarse)").matches ? 18 : 34;
const TONES = ["182,160,216", "150,122,196", "204,188,228"];

/** Loose wisteria petals over the whole page. Scrolling fast briefly lifts and scatters them. */
export default function Petals() {
  const canvas = useRef(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const c = canvas.current;
    const ctx = c.getContext("2d");
    let w = 0;
    let h = 0;
    let dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.25); // soft little shapes: more pixels only cost time
      w = window.innerWidth;
      h = window.innerHeight;
      c.width = w * dpr;
      c.height = h * dpr;
    };
    resize();
    window.addEventListener("resize", resize);
    const seed = (top) => ({
      x: Math.random() * w,
      y: top ? -10 : Math.random() * h,
      r: 1.6 + Math.random() * 2.8,
      vy: 10 + Math.random() * 22,
      sway: 8 + Math.random() * 18,
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 1.2,
      tone: Math.floor(Math.random() * TONES.length),
    });
    const petals = Array.from({ length: COUNT }, () => seed(false));
    let last = 0;
    let lastScroll = view.y;
    let stir = 0;
    const stop = onFrame((time) => {
      const dt = last ? Math.min(0.05, (time - last) / 1000) : 0;
      last = time;
      const sy = view.y;
      stir += ((sy - lastScroll) * 0.6 - stir) * 0.08;
      lastScroll = sy;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      for (const p of petals) {
        if (!reduced) {
          p.phase += dt * 0.9;
          p.rot += p.spin * dt;
          p.y += (p.vy - stir * 0.5) * dt;
          p.x += (Math.sin(p.phase) * p.sway - 14) * dt;
          if (p.y > h + 12 || p.x < -20) Object.assign(p, seed(true), { x: Math.random() * (w + 200) });
          if (p.y < -20) p.y = h + 10;
        }
        ctx.fillStyle = `rgba(${TONES[p.tone]},0.75)`;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.r * 1.5, p.r, p.rot, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    return () => { stop(); window.removeEventListener("resize", resize); };
  }, [reduced]);
  return <canvas ref={canvas} aria-hidden="true" className="mk-petals" />;
}

/** Paper grain: a small tile made once and left still, so it costs nothing while scrolling. */
export function Grain() {
  const ref = useRef(null);
  useEffect(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 200;
    const ctx = c.getContext("2d");
    const px = ctx.createImageData(200, 200);
    for (let i = 0; i < px.data.length; i += 4) {
      px.data.set([89, 76, 64, 255 * (Math.random() + Math.random()) / 2], i);
    }
    ctx.putImageData(px, 0, 0);
    ref.current.style.backgroundImage = `url(${c.toDataURL()})`;
  }, []);
  return <div ref={ref} className="mk-grain" aria-hidden="true" />;
}
