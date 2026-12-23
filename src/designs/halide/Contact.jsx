import { useState } from "react";
import { ArrowUp, FileText, Mail, MessageCircle, Phone } from "lucide-react";
import InstallApp from "../../components/InstallApp";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import useSocials from "../../lib/useSocials";
import useWhatsApp from "../../lib/useWhatsApp";
import { fire } from "../afterhours/works";
import { useCopy } from "./copy";
import { Mark } from "./parts";

export default function Contact() {
  const { lang } = useSettings();
  const { profile, t } = useData();
  const { links, resume } = useSocials();
  const wa = useWhatsApp();
  const copy = useCopy();
  const [who, setWho] = useState({ name: "", email: "" });
  const tr = (k, d) => { const v = t(k); return !v || v === k ? d : v; };
  const L = (en, hi) => (lang === "hi" ? hi : en);
  const social = [...links];
  for (const [key, label] of [["github", "GitHub"], ["linkedin", "LinkedIn"]])
    if (!social.some((l) => l.key === key) && profile[key]) social.push({ key, label: { en: label }, url: profile[key] });
  return (
    <footer id="contact" data-scroll-offset="0" className="hl-end">
      <div className="hl-talk">
        <h2 className="hl-display">{copy.last}</h2>
        <p className="hl-lede">{t("cta_body")}</p>
        <form onSubmit={(e) => { e.preventDefault(); fire("open-hire", who)(); }}>
          <label><span>{tr("hire_name", "Your name")}</span><input autoComplete="name" maxLength={80} value={who.name} onChange={(e) => setWho({ ...who, name: e.target.value })} /></label>
          <label><span>{tr("hire_email", "Your email")}</span><input type="email" autoComplete="email" maxLength={120} value={who.email} onChange={(e) => setWho({ ...who, email: e.target.value })} /></label>
          <button type="submit" className="hl-btn is-solid">{L("Write the message", "मैसेज लिखें")}<i /></button>
        </form>
        <div className="hl-ways">
          <a href={`mailto:${profile.email}`}><Mail size={18} />{profile.email}</a>
          {wa.number && <button type="button" onClick={fire("open-whatsapp")}><MessageCircle size={18} />{tr("wa_label", "WhatsApp")}</button>}
          <button type="button" data-book-call><Phone size={18} />{tr("book_call", "Book a call")}</button>
          {resume && <a data-track="resume_download" href={resume} target="_blank" rel="noreferrer"><FileText size={18} />{tr("resume", "Download résumé")}</a>}
        </div>
      </div>
      <div className="hl-small">
        <span className="hl-logo"><Mark />© {new Date().getFullYear()} {tx(profile.name, lang)}, {tx(profile.location, lang)}</span>
        {social.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer">{tx(l.label, lang)}</a>)}
        <button type="button" onClick={fire("open-privacy")}>{tr("privacy", "Privacy Policy")}</button>
        <button type="button" onClick={fire("open-consent")}>{tr("cookie_settings", "Cookie settings")}</button>
        <button type="button" onClick={fire("open-share")}>{tr("share_site", "Share this site")}</button>
        <InstallApp />
        <a href="#home" className="hl-round" aria-label={tr("back_top", "Back to top")}><ArrowUp size={18} /></a>
      </div>
    </footer>
  );
}
