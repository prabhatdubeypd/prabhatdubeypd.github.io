import { useEffect, useRef, useState } from "react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { onFrame, useReducedMotion } from "../motion";
import { makePortrait, readyPortrait } from "./portrait";

/** The photo from the admin, black and white. Colour follows the cursor, as in Classic. */
export default function Me() {
  const { lang } = useSettings();
  const { profile, features } = useData();
  const still = useReducedMotion();
  const url = profile.photo, hover = features.hoverEffects !== false;
  const [made, setMade] = useState({}); // { url, pair }
  const [near, setNear] = useState(false); // the colour picture is only fetched once somebody points
  const [seen, setSeen] = useState(""); // the picture that has arrived
  const box = useRef(null), color = useRef(null);
  const ready = readyPortrait(url);
  const pair = ready || (made.url === url ? made.pair : null);

  useEffect(() => {
    if (!url || ready) return undefined;
    let gone = false;
    makePortrait(url).then((p) => { if (!gone) setMade({ url, pair: p || [url, url], plain: !p }); });
    return () => { gone = true; };
  }, [url, ready]);

  useEffect(() => {
    const hero = box.current?.closest("section");
    if (!hero || !hover) return undefined;
    const now = { x: 0, y: 0, r: 0 }, want = { x: 0, y: 0, r: 0 };
    let last = 0, off = null;
    const step = (t) => {
      const dt = Math.min(0.05, (t - last) / 1000 || 0.016), k = still ? 1 : 1 - Math.exp(-dt * 14), kr = still ? 1 : 1 - Math.exp(-dt * 9);
      last = t;
      now.x += (want.x - now.x) * k; now.y += (want.y - now.y) * k; now.r += (want.r - now.r) * kr;
      const el = color.current;
      if (el) {
        const mask = `radial-gradient(circle ${Math.max(1, now.r).toFixed(1)}px at ${now.x.toFixed(1)}px ${now.y.toFixed(1)}px, #000 52%, transparent)`;
        el.style.webkitMaskImage = mask; el.style.maskImage = mask;
        el.style.visibility = now.r > 1 ? "visible" : "hidden";
      }
      if (Math.abs(want.r - now.r) + Math.abs(want.x - now.x) + Math.abs(want.y - now.y) < 0.4) { off(); off = null; }
    };
    const go = () => { if (!off) { last = performance.now(); off = onFrame(step); } };
    const move = (e) => {
      const b = box.current.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
      const over = x > 0 && x < b.width && y > 0 && y < b.height && !e.target.closest("a, button");
      if (over && now.r < 2) { now.x = x; now.y = y; } // it opens right under the cursor
      if (over) { want.x = x; want.y = y; setNear(true); }
      want.r = over ? Math.min(190, b.width * 0.3) : 0;
      go();
    };
    const leave = () => { want.r = 0; go(); };
    hero.addEventListener("pointermove", move, { passive: true });
    hero.addEventListener("pointerdown", move, { passive: true });
    hero.addEventListener("pointerleave", leave);
    hero.addEventListener("pointercancel", leave);
    return () => {
      off?.();
      hero.removeEventListener("pointermove", move); hero.removeEventListener("pointerdown", move);
      hero.removeEventListener("pointerleave", leave); hero.removeEventListener("pointercancel", leave);
    };
  }, [hover, still]);

  const main = pair?.[0], here = !!main && seen === main;
  // the colour picture comes along once the first one is there, so it is ready before anybody points
  useEffect(() => {
    if (!here || !hover || !window.matchMedia("(hover: hover)").matches || navigator.connection?.saveData) return undefined;
    const id = setTimeout(() => setNear(true), 1200);
    return () => clearTimeout(id);
  }, [here, hover]);

  const plain = !ready && made.plain;
  return (
    <div ref={box} className="cw-face" data-b="Pixel" data-name="portrait" data-plain-photo={plain || undefined}>
      {pair && <img key={main} ref={(el) => { if (el?.complete && el.naturalWidth) setSeen(main); }} src={main} alt={tx(profile.name, lang)} fetchPriority="high" draggable={false} onLoad={() => setSeen(main)} />}
      {pair?.[2] && <img className="is-soft" data-gone={here || undefined} src={pair[2]} alt="" aria-hidden="true" draggable={false} />}
      {pair && hover && near && <img ref={color} className="is-color" src={pair[1]} alt="" aria-hidden="true" draggable={false} style={{ visibility: "hidden" }} />}
    </div>
  );
}
