import { useEffect, useRef, useState } from "react";
import { useSettings } from "../context/SettingsContext";
import { boxOf, clamp, onFrame, usePortrait, useReducedMotion, view } from "./motion";

/* The films are WebP frame sequences, not <video>: scrubbing a video drops seeks under fast scrolling.
   The files are kept compressed. Only the few frames around the playhead are decoded, ahead of time and off
   the main thread, so drawing never waits for a decode and memory stays small. */
const AHEAD = 9;
const BEHIND = 3;
const KEEP = 14; // decoded frames further than this from the playhead are let go
const DECODERS = 4;

/** Coarse to fine: a fast scroller always has a nearby frame while the gaps fill in. */
function loadOrder(count, finest) {
  const seen = new Set([0]);
  const order = [0];
  for (let stride = 32; stride >= finest; stride /= 2)
    for (let i = 0; i < count; i += stride) if (!seen.has(i)) { seen.add(i); order.push(i); }
  if (!seen.has(count - 1)) order.push(count - 1);
  return order;
}

/** Downloads a sequence, the first frame alone and then six at a time. Returns a cancel function. */
function download(order, urlFor, onFile) {
  const stop = new AbortController();
  const queue = [...order];
  const next = async (priority) => {
    const i = queue.shift();
    try {
      const res = await fetch(urlFor(i), { signal: stop.signal, priority });
      if (res.ok) onFile(i, await res.blob());
    } catch { /* a missing frame: its neighbour is painted instead */ }
  };
  const worker = async () => { while (!stop.signal.aborted && queue.length) await next("low"); };
  next("high").then(() => { for (let k = 0; k < 6; k++) worker(); });
  return () => stop.abort();
}

/** Phones and data-saving connections get every second frame: half the download, blended to stay smooth. */
const isLight = (portrait) => {
  const c = navigator.connection;
  return portrait || !!c?.saveData || /(^|-)[23]g$/.test(c?.effectiveType || "");
};

/**
 * A film played by scrolling, inside the nearest <section>.
 * `progress` is a ref holding 0–1, written by the parent every frame.
 * `urlFor(set, i)` gives the address of frame i in the wide ("d") or tall ("m") set. Keep it the same function between renders.
 * `paper` lays the frames on that colour (for ink drawn on white). `settle` always comes to rest on a whole frame.
 */
export default function ScrollFilm({ count: n, urlFor, progress, label, paper, settle = false, className = "", focusX = 0.5, focusY = 0.5 }) {
  const portrait = usePortrait();
  const reduced = useReducedMotion();
  const night = useSettings().theme === "dark";
  const dark = !!paper && night; // only drawings on paper change at night
  const set = portrait ? "m" : "d";
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const wrap = wrapRef.current;
    const section = wrap.closest("section");
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d", { alpha: false });
    const order = loadOrder(n, isLight(portrait) ? 2 : 1);
    const files = new Array(n);
    const decoded = new Map();
    const decoding = new Set();
    let cancel;
    let gone = false;
    let playhead = -1;
    let speed = 0;
    let last = 0;
    let drawn = "";
    let blank = true;
    const blankColour = !paper ? "#0e0c0d" : dark ? "#fff" : paper;

    // frames only start streaming once the film is within about two screens of the viewport
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      cancel = download(order, (i) => urlFor(set, i), (i, blob) => { files[i] = blob; });
    }, { rootMargin: "200% 0px" });
    io.observe(wrap);

    const decode = (i) => {
      decoding.add(i);
      createImageBitmap(files[i]).then((bmp) => {
        if (gone || Math.abs(i - playhead) > KEEP * 3) bmp.close(); else decoded.set(i, bmp);
      }, () => { files[i] = undefined; }).finally(() => decoding.delete(i));
    };
    const letGo = (far) => decoded.forEach((bmp, i) => {
      if (Math.abs(i - playhead) > far) { bmp.close(); decoded.delete(i); }
    });
    /** The closest downloaded frame to `i`, looking one way first. */
    const fileNear = (i, dir) => {
      for (let d = 0; d < 33; d++) {
        if (files[i + d * dir]) return i + d * dir;
        if (files[i - d * dir]) return i - d * dir;
      }
      return -1;
    };
    const prepare = () => {
      const dir = speed < 0 ? -1 : 1;
      // when the film runs faster than the screen refreshes, decode only frames that will be shown
      const stride = Math.max(1, Math.round(Math.abs(speed) / 60));
      const c = Math.round(playhead);
      for (let k = 0; k <= AHEAD + BEHIND && decoding.size < DECODERS; k++) {
        const step = k <= AHEAD ? k : AHEAD - k;
        const i = fileNear(clamp(c + dir * step * stride, 0, n - 1), dir);
        if (i >= 0 && !decoded.has(i) && !decoding.has(i)) decode(i);
      }
      letGo(KEEP * stride);
    };

    const cover = (bmp) => {
      const { width: cw, height: ch } = canvas;
      const s = Math.max(cw / bmp.width, ch / bmp.height);
      ctx.drawImage(bmp, (cw - bmp.width * s) * focusX, (ch - bmp.height * s) * focusY, bmp.width * s, bmp.height * s);
    };
    const paint = () => {
      let a = -1;
      let b = -1;
      for (const i of decoded.keys()) {
        if (i <= playhead && (a < 0 || i > a)) a = i;
        if (i > playhead && (b < 0 || i < b)) b = i;
      }
      if (a < 0) { a = b; b = -1; }
      if (a < 0) return;
      // between two frames both are mixed, so slow scrolling glides instead of stepping
      let mix = 0;
      if (b >= 0 && b - a <= 4) mix = Math.round(((playhead - a) / (b - a)) * 20) / 20;
      else if (b >= 0 && b - playhead < playhead - a) a = b;
      const key = `${a}:${mix ? b : ""}:${mix}`;
      if (key === drawn) return;
      drawn = key;
      cover(decoded.get(a));
      if (mix) { ctx.globalAlpha = mix; cover(decoded.get(b)); ctx.globalAlpha = 1; }
      if (paper && !dark) {
        // the frames are ink on pure white: multiplying lays that ink on the page's own paper
        ctx.globalCompositeOperation = "multiply";
        ctx.fillStyle = paper;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = "source-over";
      }
      if (blank) { blank = false; setReady(true); }
    };

    const size = () => {
      // never more pixels than the frames hold; the browser scales the rest for free
      const { clientWidth: w, clientHeight: h } = canvas;
      const s = Math.min(Math.min(window.devicePixelRatio || 1, 2), (portrait ? 960 : 1600) / Math.max(w, h, 1));
      const cw = Math.max(1, Math.round(w * s));
      const ch = Math.max(1, Math.round(h * s));
      if (cw === canvas.width && ch === canvas.height) return;
      canvas.width = cw;
      canvas.height = ch;
      ctx.fillStyle = blankColour;
      ctx.fillRect(0, 0, cw, ch);
      drawn = "";
      if (playhead >= 0) paint();
    };
    ctx.fillStyle = blankColour;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    size();
    const ro = new ResizeObserver(size);
    ro.observe(canvas);

    const stop = onFrame((time) => {
      const dt = last ? Math.min(0.1, (time - last) / 1000) : 1 / 60;
      last = time;
      const box = boxOf(section);
      const top = box.top - view.y;
      const exact = clamp(progress.current ?? 0) * (n - 1);
      const target = settle ? Math.round(exact) : exact;
      if (top + box.height < 0 || top > view.vh) {
        // off screen: hold only what is needed to come back without a gap
        if (playhead !== target) { playhead = target; speed = 0; }
        if (top < view.vh * 2 && top + box.height > -view.vh) prepare();
        else letGo(-1);
        return;
      }
      const before = playhead;
      if (playhead < 0 || reduced || Math.abs(target - playhead) < 0.02) playhead = target;
      else playhead += (target - playhead) * (1 - Math.exp(-10 * dt));
      speed += ((before < 0 ? 0 : (playhead - before) / Math.max(dt, 0.004)) - speed) * 0.3;
      prepare();
      paint();
    });

    return () => {
      gone = true;
      stop();
      io.disconnect();
      ro.disconnect();
      cancel?.();
      decoded.forEach((bmp) => bmp.close());
      decoded.clear();
    };
  }, [urlFor, set, n, portrait, paper, settle, dark, reduced, progress, focusX, focusY]);

  return (
    <div ref={wrapRef} className={`${className} ${ready ? "is-ready" : ""}`} role="img" aria-label={label}>
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}
