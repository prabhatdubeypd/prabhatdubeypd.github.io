import { useRef } from "react";
import { Bot, CreditCard, Gamepad2, Phone, Share2 } from "lucide-react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { put, useTick } from "../afterhours/hooks";
import { fire } from "../afterhours/works";
import { boxOf, useReducedMotion } from "../motion";
import { useCopy } from "./copy";
import { Mark } from "./parts";

/** Prabhat's staff pass on its lanyard. It hangs from the top of the section, swings as the page moves, and can be flicked. */
function Pass() {
  const { lang } = useSettings();
  const { profile, roles } = useData();
  const still = useReducedMotion();
  const root = useRef(null), el = useRef(null);
  const s = useRef({ a: 0, v: 0, hold: null });
  useTick(({ dt, y, vh, speed }) => {
    const b = boxOf(root.current), o = s.current;
    if (still || b.top > y + vh + 200 || b.top + b.height < y - 200) return;
    if (o.hold == null) o.v += (-o.a * 26 - o.v * 0.9) * dt + Math.max(-60, Math.min(60, speed)) * 0.014;
    else { o.v += ((o.hold - o.a) * 160 - o.v * 20) * dt; }
    o.a = Math.max(-38, Math.min(38, o.a + o.v * dt));
    put(el.current, "transform", `rotate(${o.a.toFixed(2)}deg)`);
  });
  const aim = (e) => { const r = root.current.getBoundingClientRect(); return (-Math.atan2(e.clientX - r.left - r.width / 2, Math.max(120, e.clientY - r.top)) * 180) / Math.PI; };
  return (
    <div ref={root} className="sb-pass-at">
      <div ref={el} className="sb-pass-swing"
        onPointerDown={(e) => { if (e.pointerType === "mouse") { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); s.current.hold = aim(e); } }}
        onPointerMove={(e) => { if (s.current.hold != null) s.current.hold = aim(e); }}
        onPointerUp={() => { s.current.hold = null; }} onPointerCancel={() => { s.current.hold = null; }}>
        <span className="sb-lanyard" aria-hidden="true"><i /><i /></span>
        <div className="sb-pass">
          <header aria-hidden="true"><Mark /><u /></header>
          {profile.photo && <img src={profile.photo} alt={tx(profile.name, lang)} loading="lazy" decoding="async" draggable={false} />}
          <div>
            <b>{tx(profile.name, lang)}</b>
            <p>{roles[0] && tx(roles[0].label, lang)}</p>
            <p>{tx(profile.location, lang)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function About() {
  const { lang } = useSettings();
  const { roles, features, t } = useData();
  const copy = useCopy();
  const L = (en, hi) => (lang === "hi" ? hi : en);
  const tr = (k, d) => { const v = t(k); return !v || v === k ? d : v; };
  const tools = [
    features.kingGames !== false && [Gamepad2, L("Games", "गेम"), "open-king-games"],
    [Bot, L("Ask the assistant", "असिस्टेंट से पूछें"), "open-bot"],
    [Phone, tr("book_call", "Book a call"), null],
    [CreditCard, tr("utility_card", "My card"), "open-king-card"],
    [Share2, tr("share_site", "Share this site"), "open-share"],
  ].filter(Boolean);
  return (
    <section id="about" data-scroll-offset="0" className="sb-about">
      <Pass />
      <div className="sb-about-say">
        <h2 className="sb-h2">{copy.about}</h2>
        <ul className="sb-roles">{roles.map((r) => <li key={r.id}><b>{tx(r.label, lang)}</b>{tx(r.tagline, lang) && <span>{tx(r.tagline, lang)}</span>}</li>)}</ul>
        <div className="sb-tickets">
          {tools.map(([Icon, label, event]) => (
            <button key={label} type="button" data-book-call={event ? undefined : ""} onClick={event ? (e) => { const r = e.currentTarget.getBoundingClientRect(); fire(event, { x: r.left + r.width / 2, y: r.top })(); } : undefined}>
              <Icon size={26} strokeWidth={1.8} /><span>{label}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
