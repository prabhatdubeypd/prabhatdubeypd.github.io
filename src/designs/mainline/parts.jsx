import { useEffect, useRef, useState } from "react";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { drawScreen } from "./screens";
import { paintOf } from "./worlds";

/** The mark: the letter P as a piece of track with a stop at its end. */
export const Mark = () => (
  <svg className="ml-mark" viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="7" fill="#ffc917" />
    <path d="M10 26V8h8a5.5 5.5 0 0 1 0 11h-3" fill="none" stroke="#0d1b26" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="10" cy="25.5" r="2" fill="#fff" />
  </svg>
);

/** A station board in both languages, the way stations here write their names. */
export function Board({ name, as: Tag = "h2", sub, className = "" }) {
  const { lang } = useSettings();
  const [first, second] = lang === "hi" ? [name.hi, name.en] : [name.en, name.hi];
  return (
    <div className={`ml-board ${className}`}>
      <Tag>{first}</Tag>
      {second && second !== first && <p lang={lang === "hi" ? "en" : "hi"}>{second}</p>}
      {sub && <small>{sub}</small>}
    </div>
  );
}

/** A project's picture: its photo, or the small screen drawn for it. */
export function Screen({ p, i = 0, eager }) {
  const { lang } = useSettings();
  const [broken, setBroken] = useState(false);
  const ref = useRef(null);
  const photo = p.image && !broken;
  const tall = p.device === "phone";
  useEffect(() => {
    const c = ref.current;
    if (!c) return undefined;
    let alive = true;
    const paint = () => alive && drawScreen(c.getContext("2d"), c.width, c.height, p, paintOf(i, false));
    paint();
    document.fonts?.load?.('700 20px "Anek Latin"').then(paint).catch(() => {});
    return () => { alive = false; };
  }, [p, i, photo]);
  const label = tx(p.title, lang);
  if (photo) return <img className="ml-screen" src={p.image} alt={label} loading={eager ? undefined : "lazy"} decoding="async" draggable={false} onError={() => setBroken(true)} />;
  return <canvas ref={ref} className="ml-screen" width={tall ? 400 : 800} height={tall ? 850 : 500} role="img" aria-label={label} />;
}

/** Words that arrive one after another once their `data-on` parent is seen. */
export const Words = ({ children }) => String(children).split(" ").map((w, i) => <span key={i} className="ml-w" style={{ "--i": i }}><span>{w}</span> </span>);
