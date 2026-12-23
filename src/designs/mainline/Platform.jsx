import { useRef } from "react";
import { Bot, CreditCard, Gamepad2, Phone, Share2 } from "lucide-react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { put, useReveal, useTick } from "../afterhours/hooks";
import { fire } from "../afterhours/works";
import { boxOf, clamp, useReducedMotion } from "../motion";
import { useCopy } from "./copy";
import { Board, Words } from "./parts";

/** Prabhat on the platform, with a train running through behind and the station's signs beside. */
export default function Platform() {
  const { lang } = useSettings();
  const { profile, roles, features, t } = useData();
  const copy = useCopy();
  const root = useReveal(0.2);
  const still = useReducedMotion();
  const [train, near, me] = [useRef(null), useRef(null), useRef(null)];
  const L = (en, hi) => (lang === "hi" ? hi : en);
  const tr = (k, d) => { const v = t(k); return !v || v === k ? d : v; };
  useTick(({ y, vh }) => {
    const b = boxOf(root.current);
    const p = (y + vh - b.top) / (vh + b.height);
    if (p < 0 || p > 1 || still) return;
    put(train.current, "transform", `translate3d(${(70 - p * 190).toFixed(2)}%,0,0)`);
    const k = clamp(p * 1.4 - 0.2);
    put(near.current, "transform", `scale(${(1 + k * 0.35).toFixed(4)})`);
    put(me.current, "transform", `scale(${(1 + k * 0.07).toFixed(4)})`);
  });
  const signs = [
    features.kingGames !== false && [Gamepad2, L("Games", "गेम"), "open-king-games", "#1746c2", "#fff"],
    [Bot, L("Ask the assistant", "असिस्टेंट से पूछें"), "open-bot", "#0b7a4f", "#fff"],
    [Phone, tr("book_call", "Book a call"), null, "#ffc917", "#0d1b26"],
    [CreditCard, tr("utility_card", "My card"), "open-king-card", "#d8321c", "#fff"],
    [Share2, tr("share_site", "Share this site"), "open-share", "#0d1b26", "#fff"],
  ].filter(Boolean);
  return (
    <section ref={root} id="about" data-scroll-offset="0" className="ml-platform">
      <div className="ml-scene" aria-hidden="true">
        <div className="ml-roof" />
        <div className="ml-pass"><div ref={train}>{[0, 1, 2, 3].map((i) => <i key={i} />)}</div></div>
        <div className="ml-floor" />
      </div>
      <div className="ml-me">
        <div className="ml-hang"><Board as="p" name={profile.name} sub={tx(profile.location, lang)} /></div>
        {profile.photo && <img ref={me} src={profile.photo} alt={tx(profile.name, lang)} loading="lazy" decoding="async" />}
      </div>
      <div ref={near} className="ml-pillars" aria-hidden="true"><i /><i /></div>
      <div className="ml-notice">
        <h2 className="ml-h2"><Words>{copy.about}</Words></h2>
        <ul className="ml-roles">{roles.map((r) => <li key={r.id}><b>{tx(r.label, lang)}</b>{tx(r.tagline, lang) && <span>{tx(r.tagline, lang)}</span>}</li>)}</ul>
        <div className="ml-signs">
          {signs.map(([Icon, label, event, bg, ink]) => (
            <button key={label} type="button" data-book-call={event ? undefined : ""} onClick={event ? (e) => { const r = e.currentTarget.getBoundingClientRect(); fire(event, { x: r.left + r.width / 2, y: r.top })(); } : undefined}>
              <i style={{ background: bg, color: ink }}><Icon size={24} /></i><span>{label}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
