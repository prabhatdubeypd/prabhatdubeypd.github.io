import { useEffect, useRef } from "react";
import { bitmap, glyph } from "./dotfont";
import { wrap } from "./queue";

/* The board over the queue. The number rolls with the queue, dot row by dot row; under it the project's name and tools
   crawl by. It is only drawn again when a dot changes. */
const [COLS, ROWS, PAD, TALL, PERIOD] = [70, 28, 2, 14, 16];
const LIT = "255, 116, 52", ICE = "196, 216, 255";

export default function Led({ q, list }) {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current, g = cv.getContext("2d"), dark = document.createElement("canvas");
    let pitch = 4, dpr = 1, old = "";
    const size = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      pitch = cv.clientWidth / COLS;
      cv.width = dark.width = Math.round(cv.clientWidth * dpr);
      cv.height = dark.height = Math.round(pitch * ROWS * dpr);
      const b = dark.getContext("2d");
      b.scale(dpr, dpr);
      b.fillStyle = "rgba(255,255,255,.075)";
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { b.beginPath(); b.arc((x + 0.5) * pitch, (y + 0.5) * pitch, pitch * 0.3, 0, 7); b.fill(); }
      old = "";
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(cv);
    const NOW = [bitmap("NOW"), bitmap("SERVING")], ALL = [bitmap("ALL"), bitmap("IN LINE")];
    const line = (i) => { const p = list[i]; return bitmap(`${[p.title.en, p.status === "live" && "LIVE", ...p.platforms, ...p.tags].filter(Boolean).join(" · ")} · `); };
    let at = -1, bits = [[]], was = bits, roll = 1, crawl = 0;
    const draw = (dt) => {
      const base = Math.floor(q.rp), shift = Math.round((q.rp - base) * PERIOD), i = wrap(Math.round(q.rp), list.length);
      if (i !== at) { was = bits; roll = at < 0 ? 1 : 0; at = i; bits = line(i); }
      roll = Math.min(1, roll + dt / 0.28);
      if (!q.still) crawl += dt * 15;
      const up = Math.round(roll * 8), boot = q.started ? Math.min(1, q.intro * 1.8) : 0, sweep = Math.round(boot * (COLS + ROWS));
      const key = [base, shift, at, up, Math.floor(crawl), sweep, q.ui.mode === "roll"].join();
      if (key === old) return;
      old = key;
      const lit = [];
      const on = (x, y, c, a = 1) => { if (x >= 0 && x < COLS && y >= 0 && y < ROWS && x + y * 0.8 < sweep) lit.push([x, y, c, a]); };
      for (let r = 0; r < TALL; r++) {
        const src = r + shift, which = src < PERIOD ? 0 : 1, gr = src - which * PERIOD;
        if (gr >= TALL) continue;
        const num = String(wrap(base + which, list.length) + 1).padStart(2, "0");
        for (let d = 0; d < 2; d++) glyph(num[d])[Math.floor(gr / 2)].forEach((b, c) => { if (b) { on(PAD + d * 12 + c * 2, PAD + r, LIT); on(PAD + d * 12 + c * 2 + 1, PAD + r, LIT); } });
      }
      (q.ui.mode === "roll" ? ALL : NOW).forEach((b, k) => b.forEach((row, r) => row.forEach((v, c) => v && on(PAD + 25 + c, PAD + k * 8 + r, LIT, 0.85))));
      const my = PAD + TALL + 3;
      const paint = (b, dy) => { const w = b[0].length; if (w) for (let r = 0; r < 7; r++) { const y = r + dy; if (y >= 0 && y < 7) for (let c = 0; c < COLS - PAD * 2; c++) if (b[r][(c + Math.floor(crawl)) % w]) on(PAD + c, my + y, ICE, 0.92); } };
      if (roll < 1) paint(was, -up);
      paint(bits, 8 - up);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, cv.width, cv.height);
      g.drawImage(dark, 0, 0);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const [glow, r] of [[0.16, 0.62], [1, 0.34]]) for (const [color, a] of [[LIT, 1], [LIT, 0.85], [ICE, 0.92]]) {
        g.fillStyle = `rgba(${color}, ${glow * a})`;
        g.beginPath();
        for (const [x, y, c, al] of lit) if (c === color && al === a) { const [px, py] = [(x + 0.5) * pitch, (y + 0.5) * pitch]; g.moveTo(px + pitch * r, py); g.arc(px, py, pitch * r, 0, 7); }
        g.fill();
      }
    };
    q.draws.add(draw);
    return () => { q.draws.delete(draw); ro.disconnect(); };
  }, [q, list]);
  return <div className="sb-led" aria-hidden="true"><canvas ref={ref} /></div>;
}
