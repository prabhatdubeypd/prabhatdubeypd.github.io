import { ArrowUp, ArrowUpRight, FileText, Link2, Mail, MessageCircle, Phone } from "lucide-react";
import InstallApp from "../../components/InstallApp";
import PipMark from "../../components/PipMark";
import DhruvMark from "../../components/DhruvMark";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import useSocials from "../../lib/useSocials";
import useWhatsApp from "../../lib/useWhatsApp";
import { fire } from "../afterhours/works";
import { useCopy } from "./copy";
import { Head, Typed } from "./parts";

export default function Contact() {
  const { lang } = useSettings();
  const { profile, t } = useData();
  const { links, resume } = useSocials();
  const wa = useWhatsApp();
  const copy = useCopy();
  const L = (en, hi) => (lang === "hi" ? hi : en);
  const tr = (k, d) => { const v = t(k); return !v || v === k ? d : v; };
  const social = [...links];
  for (const [key, label] of [["github", "GitHub"], ["linkedin", "LinkedIn"]])
    if (!social.some((l) => l.key === key) && profile[key]) social.push({ key, label: { en: label }, url: profile[key] });
  const short = (u) => u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "").replace(/\?.*$/, "");
  const ways = [
    [Mail, L("Email", "ईमेल"), profile.email, { href: `mailto:${profile.email}` }],
    wa.number && [MessageCircle, tr("wa_label", "WhatsApp"), L("Send a message", "मैसेज भेजें"), { onClick: fire("open-whatsapp") }],
    [Phone, L("Call", "कॉल"), tr("book_call", "Book a call"), { "data-book-call": "" }],
    ...social.slice(0, 3).map((l) => [Link2, tx(l.label, lang), short(l.url), { href: l.url, target: "_blank", rel: "noreferrer" }]),
    resume && [FileText, tr("resume", "Résumé"), L("Open the file", "फ़ाइल खोलें"), { href: resume, target: "_blank", rel: "noreferrer", "data-track": "resume_download" }],
  ].filter(Boolean);
  return (
    <footer id="contact" className="cw-part cw-end">
      <div className="cw-end-main">
        <Head label={t("contact")} a={copy.last} b={copy.last_2}>
          <p className="cw-text" data-b="Copy" data-say="typing" data-name="text"><Typed>{t("cta_body")}</Typed></p>
          <button type="button" className="cw-btn is-big" data-b="Ship" data-name="button" onClick={fire("open-hire")}>{t("hire")}<ArrowUpRight size={17} /></button>
        </Head>
        <ul className="cw-ways">
          {ways.map(([Icon, label, value, go], i) => {
            const Tag = go.href ? "a" : "button";
            return <li key={label + value} data-b={["Pixel", "Mobile", "Review", "QA"][i % 4]} data-name={label}><Tag type={go.href ? undefined : "button"} {...go}><Icon size={17} /><span><small>{label}</small>{value}</span></Tag></li>;
          })}
        </ul>
        <div className="cw-corner">
          <p><span data-b="Grid" data-say="typing" data-name="last words"><Typed>{copy.meet}</Typed></span><em data-b="Color" data-say="typing" data-name="last words"><Typed>{copy.meet_2}</Typed></em></p>
          <div className="cw-meet" data-meet><button type="button" onClick={fire("open-hire")} aria-label={t("hire")}><ArrowUpRight size={20} /></button></div>
        </div>
      </div>
      <div className="cw-foot">
        <span>© {new Date().getFullYear()} {tx(profile.name, lang)}</span>
        <a href="https://lab.prabhatdubey.com"><PipMark /></a>
        <a href="https://dhruv.prabhatdubey.com"><DhruvMark /></a>
        <button type="button" onClick={fire("open-privacy")}>{tr("privacy", "Privacy Policy")}</button>
        <button type="button" onClick={fire("open-consent")}>{tr("cookie_settings", "Cookie settings")}</button>
        <InstallApp />
        <a href="#home" className="cw-up" aria-label={tr("back_top", "Back to top")}><ArrowUp size={17} /></a>
      </div>
    </footer>
  );
}
