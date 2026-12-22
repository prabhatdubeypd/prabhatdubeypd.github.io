import { useState } from "react";
import InstallApp from "../../components/InstallApp";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import useSocials from "../../lib/useSocials";
import useWhatsApp from "../../lib/useWhatsApp";
import { useReveals } from "../motion";
import { useCopy } from "./copy";
import Door from "./Door";
import Scene from "./Scenes";

const TONES = ["#f1a7b9", "#f6f2ea", "#9fd8c3", "#8fb8e8", "#e0513f"];
const fire = (name, detail) => () => window.dispatchEvent(new CustomEvent(name, { detail }));

/** The yellow sheet. Picking a kind of work changes what plays behind the door, and what the button starts. */
export default function Closing() {
  const ref = useReveals();
  const { lang } = useSettings();
  const { profile, categories, projects, t } = useData();
  const copy = useCopy();
  const { links, resume } = useSocials();
  const wa = useWhatsApp();
  const tr = (k, d) => { const v = t(k); return !v || v === k ? d : v; };

  // only work people can order: a category of hobbies has nothing but "info" entries
  const kinds = categories.filter((c) => projects.some((p) => p.categories.includes(c.id) && p.status !== "info"));
  const [picked, setPicked] = useState(0);
  const at = Math.min(picked, Math.max(0, kinds.length - 1));
  const kind = kinds[at];

  const social = [...links];
  for (const [key, label] of [["github", "GitHub"], ["linkedin", "LinkedIn"]])
    if (!social.some((l) => l.key === key) && profile[key]) social.push({ key, label: { en: label }, url: profile[key] });

  return (
    <footer ref={ref} id="contact" data-scroll-offset="0" className="sl-closing">
      <div className="sl-closing-main">
        <div>
          <h2 data-ink className="sl-big">{copy.close_title}</h2>
          <p data-ink className="sl-lead">{t("cta_title")} {t("cta_body")}</p>
          <div data-ink className="sl-swatches" role="group" aria-label={tr("hire_topic", "What do you need?")}>
            {kinds.map((c, i) => (
              <button key={c.id} type="button" aria-pressed={i === at} onClick={() => setPicked(i)}><i style={{ background: TONES[i % TONES.length] }} />{tx(c.name, lang)}</button>
            ))}
          </div>
          <div data-ink className="sl-closing-go">
            <button type="button" className="sl-btn is-ink" onClick={fire("open-hire", { topic: kind?.name.en })}>{kind ? `${copy.start} ${tx(kind.name, lang)}` : t("hire")}</button>
            <button type="button" className="sl-btn" data-book-call>{tr("book_call", "Book a call")}</button>
            {wa.number && <button type="button" className="sl-btn" onClick={fire("open-whatsapp")}>{tr("wa_label", "WhatsApp")}</button>}
          </div>
        </div>
        <Door tone={TONES[at % TONES.length]} className="sl-closing-door">
          <Scene kind={kind?.id} />
        </Door>
      </div>
      <div className="sl-closing-links">
        <a href={`mailto:${profile.email}`}>{profile.email}</a>
        {social.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer">{tx(l.label, lang)}</a>)}
        {resume && <a data-track="resume_download" href={resume} target="_blank" rel="noreferrer">{tr("resume", "Download résumé")}</a>}
        <InstallApp />
      </div>
      <div className="sl-closing-foot">
        <span>© {new Date().getFullYear()} {tx(profile.name, lang)}, {tx(profile.location, lang)}</span>
        <span>
          <button type="button" onClick={fire("open-privacy")}>{tr("privacy", "Privacy Policy")}</button>
          <button type="button" onClick={fire("open-consent")}>{tr("cookie_settings", "Cookie settings")}</button>
          <button type="button" onClick={fire("open-share")}>{tr("share_site", "Share this site")}</button>
        </span>
      </div>
    </footer>
  );
}
