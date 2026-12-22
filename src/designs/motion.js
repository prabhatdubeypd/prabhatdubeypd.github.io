import { useEffect, useRef, useSyncExternalStore } from "react";
import { boxOf, onFrame, view } from "../lib/frame";

export { boxOf, onFrame, view };

export const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
/** Where `v` sits between `a` and `b`, clamped to 0–1. */
export const range = (v, a, b) => clamp((v - a) / (b - a));
export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

/**
 * Scroll progress through a tall section whose child is `position: sticky`.
 * 0 when the section's top meets the viewport top, 1 when the child is about to unpin.
 */
export function pinProgress(el) {
  const b = boxOf(el);
  const top = b.top - view.y;
  return { p: clamp(-top / Math.max(1, b.height - (b.inner || view.vh))), top, bottom: top + b.height, vh: view.vh };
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
/** Portrait screens get a film's tall frame set. */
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
