import { useCallback, useEffect, useRef } from "react";
import { ArrowRight, ArrowUp, FileText, Mail, MessageCircle, Phone } from "lucide-react";
import InstallApp from "../../components/InstallApp";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import useSocials from "../../lib/useSocials";
import useWhatsApp from "../../lib/useWhatsApp";
import { fire } from "../afterhours/works";
import { useReducedMotion } from "../motion";
import { useCopy } from "./copy";
import { finaleScene } from "./gl/finale";
import useStage from "./useStage";

const plain = (s) => s.toUpperCase().replace(/[^A-Z0-9 ]/g, "").trim().split(" ")[0].slice(0, 10) || "HELLO";

export default function Terminus() {
  const { lang, theme } = useSettings();
  const { profile, t } = useData();
  const { links, resume } = useSocials();
  const wa = useWhatsApp();
  const copy = useCopy();
  const still = useReducedMotion();
  const night = theme === "dark";
  const word = plain(profile.name.en);
  const ctl = useRef({ night, still });
  useEffect(() => { Object.assign(ctl.current, { night, still }); }, [night, still]);
  const make = useCallback((stage) => finaleScene(stage, { word, ctl: ctl.current }), [word]);
  const { track, stage, off } = useStage(make);
  const tr = (k, d) => { const v = t(k); return !v || v === k ? d : v; };
  const social = [...links];
  for (const [key, label] of [["github", "GitHub"], ["linkedin", "LinkedIn"]])
    if (!social.some((l) => l.key === key) && profile[key]) social.push({ key, label: { en: label }, url: profile[key] });
  return (
    <footer id="contact" data-scroll-offset="0" className="ml-end">
      <div ref={track}><div ref={stage} className="ml-end-stage">{off && <b>{word}</b>}</div></div>
      <div className="ml-end-deck">
        <div className="ml-end-ask">
          <h2 className="ml-h2">{copy.last}</h2>
          <p>{t("cta_body")}</p>
          <button type="button" className="ml-btn is-loud" onClick={fire("open-hire")}>{t("hire")}<ArrowRight size={20} /></button>
        </div>
        <div className="ml-ways">
          <a href={`mailto:${profile.email}`}><Mail size={22} /><span>{profile.email}</span><ArrowRight size={20} /></a>
          {wa.number && <button type="button" onClick={fire("open-whatsapp")}><MessageCircle size={22} /><span>{tr("wa_label", "WhatsApp")}</span><ArrowRight size={20} /></button>}
          <button type="button" data-book-call><Phone size={22} /><span>{tr("book_call", "Book a call")}</span><ArrowRight size={20} /></button>
          {resume && <a data-track="resume_download" href={resume} target="_blank" rel="noreferrer"><FileText size={22} /><span>{tr("resume", "Download résumé")}</span><ArrowRight size={20} /></a>}
          <div className="ml-social">{social.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer">{tx(l.label, lang)}</a>)}</div>
        </div>
        <div className="ml-small">
          <span>© {new Date().getFullYear()} {tx(profile.name, lang)}, {tx(profile.location, lang)}</span>
          <button type="button" onClick={fire("open-privacy")}>{tr("privacy", "Privacy Policy")}</button>
          <button type="button" onClick={fire("open-consent")}>{tr("cookie_settings", "Cookie settings")}</button>
          <button type="button" onClick={fire("open-share")}>{tr("share_site", "Share this site")}</button>
          <InstallApp />
          <a href="#home" className="ml-round" aria-label={tr("back_top", "Back to top")}><ArrowUp size={18} /></a>
        </div>
      </div>
    </footer>
  );
}
