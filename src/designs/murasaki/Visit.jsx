import InstallApp from "../../components/InstallApp";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import useSocials from "../../lib/useSocials";
import useWhatsApp from "../../lib/useWhatsApp";
import { useReveals } from "./motion";
import Seal from "./Seal";

const fire = (name) => () => window.dispatchEvent(new CustomEvent(name));

/** The dusk sheet that rises over the last painting: every way to get in touch. */
export default function Visit() {
  const ref = useReveals();
  const { lang } = useSettings();
  const { profile, t } = useData();
  const { links, resume } = useSocials();
  const wa = useWhatsApp();
  const tr = (k, d) => { const v = t(k); return !v || v === k ? d : v; };

  const social = [...links];
  for (const [key, label] of [["github", "GitHub"], ["linkedin", "LinkedIn"]])
    if (!social.some((l) => l.key === key) && profile[key]) social.push({ key, label: { en: label }, url: profile[key] });

  return (
    <footer ref={ref} id="contact" data-scroll-offset="0" className="mk-visit">
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-[16vh] text-center">
        <p data-ink className="mk-label">{t("available")}</p>
        <h2 data-ink className="mk-title mt-6 max-w-[22ch]" style={{ "--d": "150ms" }}>{t("cta_title")}</h2>
        <p data-ink className="mk-dim mt-6 max-w-xl text-lg italic" style={{ "--d": "300ms" }}>{t("cta_body")}</p>
        <div data-ink className="mt-10 flex flex-wrap justify-center gap-3" style={{ "--d": "450ms" }}>
          <button type="button" className="mk-pill is-ink" onClick={fire("open-hire")}>{t("hire")}</button>
          <button type="button" className="mk-pill" data-book-call>{tr("book_call", "Book a call")}</button>
          {wa.number && <button type="button" className="mk-pill" onClick={fire("open-whatsapp")}>{tr("wa_label", "WhatsApp")}</button>}
        </div>
        <div data-ink className="mk-visit-links mt-14" style={{ "--d": "560ms" }}>
          <a className="mk-link" href={`mailto:${profile.email}`}>{profile.email}</a>
          {social.map((l) => <a key={l.url} className="mk-link" href={l.url} target="_blank" rel="noreferrer">{tx(l.label, lang)}</a>)}
          {resume && <a className="mk-link" data-track="resume_download" href={resume} target="_blank" rel="noreferrer">{tr("resume", "Download résumé")}</a>}
        </div>
        <InstallApp className="mt-8" />
      </div>
      <div className="mk-visit-foot mk-dim">
        <span>© {new Date().getFullYear()} {tx(profile.name, lang)} · {tx(profile.location, lang)}</span>
        <Seal chars={["藤"]} size={22} />
        <span className="flex flex-wrap gap-x-5 gap-y-2">
          <button type="button" className="mk-link" onClick={fire("open-privacy")}>{tr("privacy", "Privacy Policy")}</button>
          <button type="button" className="mk-link" onClick={fire("open-consent")}>{tr("cookie_settings", "Cookie settings")}</button>
          <button type="button" className="mk-link" onClick={fire("open-share")}>{tr("share_site", "Share this site")}</button>
        </span>
      </div>
    </footer>
  );
}
