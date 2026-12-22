import { useEffect, useRef, useSyncExternalStore } from "react";

export const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
/** Where `v` sits between `a` and `b`, clamped to 0–1. */
export const range = (v, a, b) => clamp((v - a) / (b - a));
export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

/**
 * Scroll progress through a tall section whose child is `position: sticky`.
 * 0 when the section's top meets the viewport top, 1 when the child is about to unpin.
 */
export function pinProgress(el) {
  const rect = el.getBoundingClientRect();
  const vh = window.innerHeight;
  return { p: clamp(-rect.top / Math.max(1, rect.height - vh)), rect, vh };
}

/* One animation loop for the whole page. Components read their own rects and write styles directly;
   nothing scroll-driven goes through React state. (Lenis itself runs in SiteExtras, so the smooth
   scrolling settings in the admin apply to every design.) */
const subscribers = new Set();
let raf = 0;
const loop = (time) => {
  subscribers.forEach((fn) => fn(time));
  raf = requestAnimationFrame(loop);
};
export function onFrame(fn) {
  subscribers.add(fn);
  if (!raf) raf = requestAnimationFrame(loop);
  return () => {
    subscribers.delete(fn);
    if (!subscribers.size) { cancelAnimationFrame(raf); raf = 0; }
  };
}

function useMedia(query) {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches
  );
}
export const useReducedMotion = () => useMedia("(prefers-reduced-motion: reduce)");
/** Portrait screens get the 3:4 frame set cropped around each film's subject. */
export const usePortrait = () => useMedia("(max-aspect-ratio: 1/1)");

/** Adds `.is-in` to every [data-ink] element inside the ref the first time it is seen. */
export function useReveals() {
  const ref = useRef(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("is-in");
        io.unobserve(e.target);
      }),
      { rootMargin: "0px 0px -10% 0px" }
    );
    const watch = () => root.querySelectorAll("[data-ink]:not(.is-in)").forEach((el) => io.observe(el));
    watch();
    const mo = new MutationObserver(watch);
    mo.observe(root, { childList: true, subtree: true });
    return () => { mo.disconnect(); io.disconnect(); };
  }, []);
  return ref;
}
