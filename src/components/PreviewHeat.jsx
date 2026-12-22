import { useEffect, useRef } from "react";

const SPOT = 34;

/** Heatmap drawn over the page inside the admin preview. Points are stored per section, so they stay on the
    right content at any screen size. `points`: [{ s: section id, x: 0–1, y: 0–1 }] */
export default function PreviewHeat({ points }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    const ramp = document.createElement("canvas");
    ramp.width = 256;
    ramp.height = 1;
    const rc = ramp.getContext("2d");
    const g = rc.createLinearGradient(0, 0, 256, 0);
    [[0.1, "#2b4cff"], [0.4, "#17c3a6"], [0.65, "#ffd23b"], [1, "#ff2d1a"]].forEach(([at, col]) => g.addColorStop(at, col));
    rc.fillStyle = g;
    rc.fillRect(0, 0, 256, 1);
    const colours = rc.getImageData(0, 0, 256, 1).data;

    // the canvas covers the screen, not the document (a very tall canvas would be blank in some browsers)
    const draw = () => {
      const w = (c.width = window.innerWidth);
      const h = (c.height = window.innerHeight);
      const boxes = {};
      let any = false;
      for (const p of points) {
        const r = (boxes[p.s] ??= document.getElementById(p.s)?.getBoundingClientRect() || 0);
        if (!r) continue;
        const x = p.x * w;
        const y = r.top + p.y * r.height;
        if (y < -SPOT || y > h + SPOT) continue;
        any = true;
        const spot = ctx.createRadialGradient(x, y, 0, x, y, SPOT);
        spot.addColorStop(0, "rgba(0,0,0,.3)");
        spot.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = spot;
        ctx.fillRect(x - SPOT, y - SPOT, SPOT * 2, SPOT * 2);
      }
      if (!any) return;
      const im = ctx.getImageData(0, 0, w, h);
      const d = im.data;
      for (let i = 3; i < d.length; i += 4) {
        if (!d[i]) continue;
        const k = d[i] * 4;
        d[i - 3] = colours[k];
        d[i - 2] = colours[k + 1];
        d[i - 1] = colours[k + 2];
        d[i] = Math.min(225, 60 + d[i] * 1.4);
      }
      ctx.putImageData(im, 0, 0);
    };
    let raf = 0;
    const queue = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };
    draw();
    const late = setTimeout(draw, 1500);
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => { clearTimeout(late); cancelAnimationFrame(raf); window.removeEventListener("scroll", queue); window.removeEventListener("resize", queue); };
  }, [points]);
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0" style={{ zIndex: 9000 }} />;
}
