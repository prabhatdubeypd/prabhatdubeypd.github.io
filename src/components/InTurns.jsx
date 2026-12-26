import { Children, startTransition, useEffect, useState } from "react";
import { returning } from "../lib/place";
import { isPreview } from "../lib/preview";

const idle = (fn) => (window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 400 }) : setTimeout(fn, 60));
// somebody who comes for one place on the page (#story, a shared book or game) needs the whole page at once, and so does a refresh halfway down
const whole = () => isPreview || !!returning || window.location.hash.length > 1 || [...new URLSearchParams(window.location.search).keys()].some((k) => !/^(design|utm_\w+|fbclid|gclid|igsh|igshid|psln|ref)$/.test(k));

/** Puts its children on the page one after another, starting once the first screen has been painted.
    Building and measuring everything at once froze phones for two seconds before anything could be seen or tapped. */
export default function InTurns({ children }) {
  const list = Children.toArray(children);
  const [n, setN] = useState(() => (whole() ? Infinity : 0));
  useEffect(() => {
    if (n >= list.length) return undefined;
    let off = false;
    // two frames: what is there already is on the screen before the next piece is built. The timer is for a tab in the background.
    const go = () => { if (off) return; off = true; idle(() => startTransition(() => setN((v) => v + 1))); };
    const frame = requestAnimationFrame(() => requestAnimationFrame(go));
    const id = setTimeout(go, 500);
    return () => { off = true; cancelAnimationFrame(frame); clearTimeout(id); };
  }, [n, list.length]);
  return list.slice(0, n);
}
