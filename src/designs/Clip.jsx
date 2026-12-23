import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "./motion";

/** Calls back once the page has come to rest. Starting a video in the middle of a scroll would make the scroll stutter. */
function whenStill(fn) {
  let last = window.scrollY;
  const id = setInterval(() => {
    const y = window.scrollY;
    if (Math.abs(y - last) < 3) { clearInterval(id); fn(); }
    last = y;
  }, 140);
  return () => clearInterval(id);
}

/** A video that downloads when the visitor stops near it and plays only while it can be seen. Until then: its photo, or a skeleton. */
export default function Clip({ src, muted = true, label, onRatio, onReady, onFail }) {
  const ref = useRef(null);
  const still = useReducedMotion() || !!navigator.connection?.saveData; // the photo is enough
  const [near, setNear] = useState(false);
  const [load, setLoad] = useState(false);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    const nearby = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "60% 0px" });
    const visible = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.3 });
    nearby.observe(el);
    visible.observe(el);
    return () => { nearby.disconnect(); visible.disconnect(); };
  }, []);
  useEffect(() => (near && !load ? whenStill(() => setLoad(true)) : undefined), [near, load]);
  useEffect(() => { ref.current.muted = muted; }, [muted]);
  useEffect(() => {
    const v = ref.current;
    if (!load || !seen || still) { v.pause(); return undefined; }
    return whenStill(() => v.play().catch(() => {})); // the browser may refuse until the visitor has tapped something
  }, [load, seen, still]);
  return (
    <video ref={ref} src={load ? src : undefined} muted loop playsInline preload={load ? "metadata" : "none"} aria-label={label}
      onLoadedMetadata={(e) => { const v = e.currentTarget; if (v.videoWidth) onRatio?.(v.videoWidth / v.videoHeight); }} onLoadedData={(e) => { e.currentTarget.dataset.shown = ""; onReady?.(e); }} onError={onFail} />
  );
}
