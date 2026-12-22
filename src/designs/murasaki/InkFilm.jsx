import { useEffect, useRef } from "react";
import { clamp, onFrame, usePortrait, useReducedMotion } from "./motion";

/* The ink films are decoded WebP frame sequences, not <video>: scrubbing a video by writing
   currentTime drops seeks under fast scrolling, picking a frame from an array never does.
   Paper is pure white in every frame, so `multiply` leaves only the ink on the page's own paper. */
const COUNT = { hero: 241, wind: 236, heron: 241 };
/** Frames per second of the source clips: the playhead never moves slower. */
const FPS = 24;

export const frameUrl = (film, set, i) =>
  `${import.meta.env.BASE_URL}murasaki/frames/${film}/${set}/f${String(i + 1).padStart(3, "0")}.webp`;

/** Coarse to fine: a fast scroller always has a nearby frame while the gaps fill in. */
function loadOrder(count, finest) {
  const seen = new Set([0]);
  const order = [0];
  for (let stride = 32; stride >= finest; stride /= 2)
    for (let i = 0; i < count; i += stride) if (!seen.has(i)) { seen.add(i); order.push(i); }
  if (!seen.has(count - 1)) order.push(count - 1);
  return order;
}

async function loadOne(src) {
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  await img.decode();
  return img;
}

/** Streams a sequence, the first frame alone and then six at a time. Returns a cancel function. */
function loadSequence(count, finest, urlFor, onLoad) {
  const queue = loadOrder(count, finest);
  let off = false;
  const next = async () => {
    const i = queue.shift();
    try {
      const img = await loadOne(urlFor(i));
      if (!off) onLoad(i, img);
    } catch { /* a missing frame: its neighbour is painted instead */ }
  };
  const worker = async () => { while (!off && queue.length) await next(); };
  next().then(() => { for (let k = 0; k < 6; k++) worker(); });
  return () => { off = true; };
}

/** Phones and data-saving connections get every second frame: half the download, still smooth. */
const isLight = (portrait) => {
  const c = navigator.connection;
  return portrait || !!c?.saveData || /(^|-)[23]g$/.test(c?.effectiveType || "");
};

/** A film played by scrolling. `progress` is a ref holding 0–1, written by the parent every frame. */
export default function InkFilm({ film, progress, label, focusX = 0.5, focusY = 0.5 }) {
  const portrait = usePortrait();
  const reduced = useReducedMotion();
  const set = portrait ? "m" : "d";
  const n = COUNT[film];
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const frames = useRef([]);
  const dirty = useRef(true);

  // frames only start streaming once the film is within about a screen of the viewport
  useEffect(() => {
    let cancel;
    frames.current = new Array(n);
    dirty.current = true;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || cancel) return;
      cancel = loadSequence(n, isLight(portrait) ? 2 : 1, (i) => frameUrl(film, set, i), (i, img) => {
        frames.current[i] = img;
        dirty.current = true;
      });
      io.disconnect();
    }, { rootMargin: "120% 0px" });
    io.observe(wrapRef.current);
    return () => { io.disconnect(); cancel?.(); };
  }, [film, set, n, portrait]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const sync = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      dirty.current = true;
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let playhead = 0;
    let last = 0;
    let lastImg;
    const nearest = (i) => {
      for (let d = 0; d < n; d++) {
        const img = frames.current[i - d] || frames.current[i + d];
        if (img) return img;
      }
      return undefined;
    };
    return onFrame((time) => {
      const dt = last ? Math.min(0.1, (time - last) / 1000) : 1 / 60;
      last = time;
      const r = wrapRef.current?.getBoundingClientRect();
      if (!r || r.bottom < 0 || r.top > window.innerHeight || !r.width) return;

      const target = clamp(progress.current ?? 0) * (n - 1);
      const diff = target - playhead;
      if (reduced) playhead = target;
      else if (Math.abs(diff) > 0.001) {
        const step = Math.max(FPS * 1.25, Math.abs(diff) * 3.2) * dt;
        playhead = Math.abs(diff) <= step ? target : playhead + Math.sign(diff) * step;
      }
      const img = nearest(Math.round(playhead));
      if (!img || (!dirty.current && img === lastImg)) return;
      lastImg = img;
      dirty.current = false;

      // object-fit: cover, anchored at the focus point
      const { width: cw, height: ch } = canvas;
      const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      const w = img.naturalWidth * s;
      const h = img.naturalHeight * s;
      ctx.clearRect(0, 0, cw, ch);
      ctx.drawImage(img, (cw - w) * focusX, (ch - h) * focusY, w, h);
    });
  }, [n, progress, focusX, focusY, reduced]);

  return (
    <div ref={wrapRef} className="mk-film" role="img" aria-label={label}>
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}
