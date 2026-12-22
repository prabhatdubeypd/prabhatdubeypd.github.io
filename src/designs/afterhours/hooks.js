import { useEffect, useRef, useState } from "react";
import { onFrame, view } from "../motion";

/* Writing a style that has not changed still costs the browser work, so per-frame styles go through here. */
const wrote = new WeakMap();
export function put(el, prop, value) {
  if (!el) return;
  let m = wrote.get(el);
  if (!m) wrote.set(el, (m = {}));
  if (m[prop] === value) return;
  m[prop] = value;
  el.style[prop] = value;
}

/** Runs the latest `fn` every frame with { now, dt, y, vh, speed }. `speed` is how far the page moved, smoothed. */
export function useTick(fn) {
  const ref = useRef(fn);
  useEffect(() => { ref.current = fn; });
  useEffect(() => {
    let last = 0, y0 = view.y, speed = 0;
    return onFrame((now) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      speed += (view.y - y0 - speed) * 0.25;
      y0 = view.y;
      ref.current({ now, dt, y: view.y, vh: view.vh, speed });
    });
  }, []);
}

/** Sets data-on="1" once part of the element has been seen; what is inside then arrives by its own delay. */
export function useReveal(threshold = 0.2) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.dataset.on = "1"; io.disconnect(); } }, { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return ref;
}

/** The inside size of an element, kept up to date. */
export function useBox(first = { W: 1440, H: 850 }) {
  const ref = useRef(null);
  const [size, setSize] = useState(first);
  useEffect(() => {
    const el = ref.current;
    const ro = new ResizeObserver(() => setSize({ W: el.clientWidth, H: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size];
}

export const delay = (d, extra) => ({ "--d": `${d.toFixed(3)}s`, ...extra });
