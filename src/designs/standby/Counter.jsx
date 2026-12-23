import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUp, Check, FileText, Mail, MessageCircle, Phone, Plus } from "lucide-react";
import InstallApp from "../../components/InstallApp";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import useSocials from "../../lib/useSocials";
import useWhatsApp from "../../lib/useWhatsApp";
import { put, useTick } from "../afterhours/hooks";
import { fire } from "../afterhours/works";
import { boxOf, useReducedMotion } from "../motion";
import { useCopy } from "./copy";

/** The paper bag. It drops in when it is first seen, swings on its handles, and jumps when something lands in it. */
function Bag({ packed, name }) {
  const root = useRef(null), el = useRef(null);
  const still = useReducedMotion();
  const s = useRef({ since: -1, a: 0, v: 0 });
  const count = packed.length;
  useEffect(() => { s.current.v += count ? (count % 2 ? 62 : -62) : 0; }, [count]);
  useTick(({ now, dt, y, vh }) => {
    const b = boxOf(root.current), o = s.current;
    if (still || b.top > y + vh || b.top + b.height < y) return;
    if (o.since < 0) { if (b.top + b.height * 0.4 > y + vh) return; o.since = now; }
    const t = (now - o.since) / 1000;
    o.v += (-o.a * 60 - o.v * 3.4) * dt;
    o.a += o.v * dt;
    const drop = t < 0.5 ? -(1 - Math.pow(t / 0.5, 2)) * 120 : 0;
    const swing = t < 0.5 ? 0 : 7.5 * Math.exp(-2.6 * (t - 0.5)) * Math.cos(8.2 * (t - 0.5) - 0.4);
    put(el.current, "transform", `translate3d(0,${drop.toFixed(2)}%,0) rotate(${(swing + o.a).toFixed(2)}deg)`);
  });
  return (
    <div ref={root} className="sb-bag-at" aria-hidden="true">
      <div ref={el} className="sb-bag" style={still ? undefined : { transform: "translate3d(0,-120%,0)" }}>
        <svg viewBox="0 0 300 120" className="sb-rope"><path d="M88 120C84 30 112 14 150 14s66 16 62 106" /></svg>
        <div className="sb-out">{packed.map((x, i) => <i key={x.id} className={`is-${["ice", "tang", "cobalt", "paper"][i % 4]}`} style={{ "--x": `${8 + ((i * 29) % 62)}%`, "--a": `${[-7, 5, -3, 8][i % 4]}deg` }}><span>{x.label}</span></i>)}</div>
        <div className="sb-kraft"><b>{name}</b><span>{String(count).padStart(2, "0")}</span></div>
      </div>
    </div>
  );
}

export default function Counter({ kinds }) {
  const { lang } = useSettings();
  const { profile, t } = useData();
  const { links, resume } = useSocials();
  const wa = useWhatsApp();
  const copy = useCopy();
  const [packed, setPacked] = useState([]);
  const tr = (k, d) => { const v = t(k); return !v || v === k ? d : v; };
  const social = [...links];
  for (const [key, label] of [["github", "GitHub"], ["linkedin", "LinkedIn"]])
    if (!social.some((l) => l.key === key) && profile[key]) social.push({ key, label: { en: label }, url: profile[key] });
  const items = kinds.map((c) => ({ id: c.id, en: c.name.en, label: tx(c.name, lang) }));
  const inside = packed.map((id) => items.find((x) => x.id === id)).filter(Boolean);
  const topic = inside.map((x) => x.en).join(" + ");
  return (
    <footer id="contact" data-scroll-offset="0" className="sb-end">
      <Bag packed={inside} name={tx(profile.name, lang)} />
      <div className="sb-end-say">
        <h2 className="sb-h2">{copy.last}</h2>
        <p>{copy.bag}</p>
        <div className="sb-picks">
          {items.map((x) => { const on = packed.includes(x.id); return <button key={x.id} type="button" aria-pressed={on} onClick={() => setPacked((l) => (on ? l.filter((v) => v !== x.id) : [...l, x.id]))}>{on ? <Check size={18} /> : <Plus size={18} />}{x.label}</button>; })}
        </div>
        <button type="button" className="sb-btn is-big" onClick={fire("open-hire", topic ? { topic } : undefined)}>{t("hire")}<ArrowRight size={22} /></button>
        <p className="sb-soft">{t("cta_body")}</p>
        <div className="sb-ways">
          <a href={`mailto:${profile.email}`}><Mail size={20} /><span>{profile.email}</span></a>
          {wa.number && <button type="button" onClick={fire("open-whatsapp")}><MessageCircle size={20} /><span>{tr("wa_label", "WhatsApp")}</span></button>}
          <button type="button" data-book-call><Phone size={20} /><span>{tr("book_call", "Book a call")}</span></button>
          {resume && <a data-track="resume_download" href={resume} target="_blank" rel="noreferrer"><FileText size={20} /><span>{tr("resume", "Download résumé")}</span></a>}
        </div>
      </div>
      <div className="sb-small">
        <span>© {new Date().getFullYear()} {tx(profile.name, lang)}, {tx(profile.location, lang)}</span>
        {social.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer">{tx(l.label, lang)}</a>)}
        <button type="button" onClick={fire("open-privacy")}>{tr("privacy", "Privacy Policy")}</button>
        <button type="button" onClick={fire("open-consent")}>{tr("cookie_settings", "Cookie settings")}</button>
        <button type="button" onClick={fire("open-share")}>{tr("share_site", "Share this site")}</button>
        <InstallApp />
        <a href="#home" className="sb-round" aria-label={tr("back_top", "Back to top")}><ArrowUp size={19} /></a>
      </div>
    </footer>
  );
}
