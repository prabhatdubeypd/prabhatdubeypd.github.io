import { useEffect, useRef, useState } from "react";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { drawScreen } from "../mainline/screens";
import { paintOf } from "../standby/looks";

/** Words a cursor types. The whole text always holds its place, so nothing on the page jumps. */
export const Typed = ({ children }) => {
  const s = String(children ?? "");
  return <span key={s} data-typed={s}><span /><span className="cw-un">{s}</span></span>;
};

/** A two-line heading, the second line lit. */
export const Head = ({ label, a, b, children }) => (
  <div className="cw-head">
    <p className="cw-label" data-b="Copy" data-say="typing" data-name="label"><Typed>{label}</Typed></p>
    <h2 className="cw-h2"><span data-b="Type" data-say="typing" data-name="headline"><Typed>{a}</Typed></span><em data-b="Color" data-say="typing" data-name="headline"><Typed>{b}</Typed></em></h2>
    {children}
  </div>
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
  if (photo) return <img className="cw-screen" src={p.image} alt={label} width={tall ? 720 : 1280} height={tall ? 1558 : 800} loading="lazy" decoding="async" draggable={false} onError={() => setBroken(true)} />;
  return <canvas ref={ref} className="cw-screen" width={tall ? 400 : 800} height={tall ? 850 : 500} role="img" aria-label={label} />;
}
