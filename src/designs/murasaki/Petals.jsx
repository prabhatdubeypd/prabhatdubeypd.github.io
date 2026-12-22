import { useEffect, useRef } from "react";
import { onFrame, useReducedMotion } from "./motion";

const COUNT = 34;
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
      dpr = Math.min(window.devicePixelRatio || 1, 2);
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
    let lastScroll = window.scrollY;
    let stir = 0;
    const stop = onFrame((time) => {
      const dt = last ? Math.min(0.05, (time - last) / 1000) : 0;
      last = time;
      const sy = window.scrollY;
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
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = `rgba(${TONES[p.tone]},0.75)`;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r * 1.5, p.r, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    });
    return () => { stop(); window.removeEventListener("resize", resize); };
  }, [reduced]);
  return <canvas ref={canvas} aria-hidden="true" className="mk-petals" />;
}
