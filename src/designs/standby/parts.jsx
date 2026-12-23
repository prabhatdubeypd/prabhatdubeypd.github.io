import { useEffect, useRef, useState } from "react";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { drawScreen } from "../mainline/screens";
import { paintOf } from "./looks";

/** The mark: a spot on the floor with a P standing on it. */
export const Mark = () => (
  <svg className="sb-mark" viewBox="0 0 32 32" aria-hidden="true">
    <ellipse cx="16" cy="25" rx="14" ry="5.5" fill="#ff5a1f" />
    <path d="M12 25V5h6.4a5.6 5.6 0 0 1 0 11.2H12" fill="none" stroke="currentColor" strokeWidth="4.6" strokeLinejoin="round" />
  </svg>
);

/** A project's picture: its photo, or the small screen drawn for it. */
export function Screen({ p, i = 0 }) {
  const { lang } = useSettings();
  const [broken, setBroken] = useState(false);
  const ref = useRef(null);
  const photo = p.image && !broken, tall = p.device === "phone";
  useEffect(() => {
    if (ref.current) drawScreen(ref.current.getContext("2d"), ref.current.width, ref.current.height, p, paintOf(i));
  }, [p, i, photo]);
  const label = tx(p.title, lang);
  if (photo) return <img className="sb-screen" src={p.image} alt={label} loading="lazy" decoding="async" draggable={false} onError={() => setBroken(true)} />;
  return <canvas ref={ref} className="sb-screen" width={tall ? 400 : 800} height={tall ? 850 : 500} role="img" aria-label={label} />;
}

/** Letters that rise out of the floor one after another. Hindi moves word by word: its letters join. */
export function Rise({ children }) {
  const s = String(children), parts = /[\u0900-\u097f]/.test(s) ? s.split(/(\s+)/) : [...s];
  return <span className="sb-rise" aria-label={s} role="text">{parts.map((c, i) => <span key={i} aria-hidden="true"><i style={{ "--i": Math.min(i, 22) }}>{c}</i></span>)}</span>;
}
