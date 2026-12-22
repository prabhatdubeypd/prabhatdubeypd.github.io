import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "../motion";
import Door, { Drum } from "./Door";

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
export function Clip({ src, muted = true, label, onRatio, onReady, onFail }) {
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
      onLoadedMetadata={(e) => { const v = e.currentTarget; if (v.videoWidth) onRatio?.(v.videoWidth / v.videoHeight); }} onLoadedData={onReady} onError={onFail} />
  );
}

/** What stands in for a project with nothing to show: its first letter behind the machine door. */
export const Letter = ({ title, tone, className = "" }) => <Door tone={tone} className={className}><Drum /><em>{[...title][0]}</em></Door>;

/** A project's video or photo inside a phone or a browser window that takes the media's own shape. Nothing is cropped. */
export default function Screen({ p, title, tone, show = "video", muted }) {
  const [ratio, setRatio] = useState(p.device === "phone" ? 0.47 : 1.6);
  const [ready, setReady] = useState(null);
  const [broken, setBroken] = useState([]); // files that would not load: the next best thing is shown instead
  const wanted = show === "video" ? [p.video, p.image] : [p.image, p.video];
  const src = wanted.find((u) => u && !broken.includes(u));
  if (!src) return <Letter title={title} tone={tone} className="sl-item-door" />;
  const fail = () => setBroken((b) => [...b, src]);
  const done = () => setReady(src);
  return (
    <span className={`sl-screen ${ratio < 0.9 ? "is-phone" : "is-wide"} ${ready === src ? "" : "is-loading"}`} style={{ "--r": ratio }}>
      <span className="sl-glass">
        {src === p.video && p.image && !broken.includes(p.image) && <img className="sl-poster" src={p.image} alt="" loading="lazy" decoding="async" onError={() => setBroken((b) => [...b, p.image])} />}
        {src === p.video
          ? <Clip key={src} src={src} muted={muted} label={title} onRatio={setRatio} onReady={done} onFail={fail} />
          : <img key={src} src={src} alt={title} loading="lazy" decoding="async" onLoad={(e) => { const i = e.currentTarget; if (i.naturalWidth) setRatio(i.naturalWidth / i.naturalHeight); done(); }} onError={fail} />}
      </span>
    </span>
  );
}
