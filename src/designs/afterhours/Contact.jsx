import { ArrowUp, ArrowUpRight, Mail, MessageCircle, Phone } from "lucide-react";
import InstallApp from "../../components/InstallApp";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import useSocials from "../../lib/useSocials";
import useWhatsApp from "../../lib/useWhatsApp";
import { delay, useReveal } from "./hooks";
import { Lines, Mark } from "./parts";
import { fire } from "./works";

/** A desk by the window: moon, lamp, laptop. The lamp comes on when the card is reached. */
const Desk = () => (
  <svg className="ah-desk-art" viewBox="0 0 600 345" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <rect x="70" y="40" width="250" height="250" rx="16" fill="#14110e" /><circle cx="250" cy="110" r="34" fill="#f1ebe1" /><circle cx="236" cy="102" r="30" fill="#14110e" />
    {[[110, 90], [150, 150], [200, 80], [120, 190], [280, 190]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3" fill="#f1ebe1" />)}
    <path d="M70 290v-52h34v-30h40v52h30v-70h46v44h36v-26h40v82z" fill="#3a2f28" /><path d="M195 40v250M70 165h250" stroke="#ff6a3d" strokeWidth="9" />
    <path className="ah-lamp" d="M470 152l86 178H346z" fill="#f1ebe1" /><path d="M520 330V120l-62 26" fill="none" stroke="#14110e" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" /><path d="M430 168l24-52 44 20-24 52z" fill="#14110e" />
    <path d="M356 330l-18-92h122l18 92z" fill="#bba9ff" /><path d="M380 264h44M384 282h62M388 300h30" stroke="#14110e" strokeWidth="7" strokeLinecap="round" />
    <path d="M0 330h600v130H0z" fill="#14110e" /><path d="M250 330v-32h44v32zM294 304c20-2 20 20 0 18" fill="#f1ebe1" stroke="#f1ebe1" strokeWidth="5" />
  </svg>
);

export default function Contact() {
  const root = useReveal(0.15);
  const { lang } = useSettings();
  const { profile, t } = useData();
  const { links, resume } = useSocials();
  const wa = useWhatsApp();
  const tr = (k, d) => { const v = t(k); return !v || v === k ? d : v; };
  const social = [...links];
  for (const [key, label] of [["github", "GitHub"], ["linkedin", "LinkedIn"]])
    if (!social.some((l) => l.key === key) && profile[key]) social.push({ key, label: { en: label }, url: profile[key] });
  const who = tx(profile.name, lang);

  return (
    <footer ref={root} id="contact" data-scroll-offset="40" className="ah-contact">
      <div className="ah-meet">
        <article className="ah-pop ah-meet-hire">
          <Desk />
          <div>
            <p className="ah-status">{t("available")}</p>
            <h2 className="ah-h2"><Lines lines={[t("cta_title")]} step={0.05} /></h2>
            <button type="button" className="ah-pill" onClick={fire("open-hire")}>{t("hire")}</button>
          </div>
        </article>
        <article className="ah-panel ah-pop ah-meet-talk" style={delay(0.12)}>
          <button type="button" data-book-call><Phone size={20} />{tr("book_call", "Book a call")}<ArrowUpRight size={20} /></button>
          {wa.number && <button type="button" onClick={fire("open-whatsapp")}><MessageCircle size={20} />{tr("wa_label", "WhatsApp")}<ArrowUpRight size={20} /></button>}
          <a href={`mailto:${profile.email}`}><Mail size={20} />{profile.email}<ArrowUpRight size={20} /></a>
          <div className="ah-social">
            {social.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer">{tx(l.label, lang)}</a>)}
            {resume && <a data-track="resume_download" href={resume} target="_blank" rel="noreferrer">{tr("resume", "Download résumé")}</a>}
          </div>
        </article>
      </div>
      <div className="ah-panel ah-foot">
        <span className="ah-foot-name" aria-hidden="true">{who.split(" ")[0]}</span>
        <div>
          <span className="ah-logo">{who}<Mark /></span>
          <a href="#home" className="ah-round" aria-label={tr("back_top", "Back to top")}><ArrowUp size={17} /></a>
          <InstallApp />
        </div>
        <div>
          <span>© {new Date().getFullYear()} {tx(profile.location, lang)}</span>
          <button type="button" onClick={fire("open-privacy")}>{tr("privacy", "Privacy Policy")}</button>
          <button type="button" onClick={fire("open-consent")}>{tr("cookie_settings", "Cookie settings")}</button>
          <button type="button" onClick={fire("open-share")}>{tr("share_site", "Share this site")}</button>
        </div>
      </div>
    </footer>
  );
}
