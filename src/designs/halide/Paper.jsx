import { useMemo, useState } from "react";
import { Bot, CreditCard, Gamepad2, Phone, Share2 } from "lucide-react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { useReveal } from "../afterhours/hooks";
import { fire } from "../afterhours/works";
import { useCopy } from "./copy";

export function About() {
  const { lang } = useSettings();
  const { profile, roles, features, t } = useData();
  const copy = useCopy();
  const ref = useReveal(0.15);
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
    <section id="about" data-scroll-offset="80" className="hl-about" ref={ref} data-rise>
      <div>
        <h2 className="hl-display">{copy.about}</h2>
        <ul className="hl-notes">{roles.map((r) => <li key={r.id}><b>{tx(r.label, lang)}</b><span>{tx(r.tagline, lang)}</span></li>)}</ul>
        <div className="hl-row">
          {tools.map(([Icon, label, event]) => (
            <button key={label} type="button" className="hl-btn is-dark" data-book-call={event ? undefined : ""} onClick={event ? (e) => { const r = e.currentTarget.getBoundingClientRect(); fire(event, { x: r.left + r.width / 2, y: r.top })(); } : undefined}><Icon size={17} />{label}</button>
          ))}
        </div>
      </div>
      <figure className="hl-plate">
        {profile.photo && <img src={profile.photo} alt={tx(profile.name, lang)} loading="lazy" decoding="async" draggable={false} />}
        <figcaption><b>{tx(profile.name, lang)}</b><span>{tx(profile.location, lang)}</span></figcaption>
      </figure>
    </section>
  );
}

/** The story as rows that open one at a time, newest first. */
export function Story() {
  const { lang } = useSettings();
  const { timeline, t } = useData();
  const years = useMemo(() => [...timeline].sort((a, b) => (parseInt(b.year) || 0) - (parseInt(a.year) || 0)), [timeline]);
  const [open, setOpen] = useState(0);
  const ref = useReveal(0.15);
  return (
    <section id="story" data-scroll-offset="80" className="hl-story" ref={ref} data-rise>
      <h2 className="hl-display">{t("story_title")}</h2>
      <div>
        {years.map((it, i) => (
          <div key={it.id} className="hl-year" data-open={i === open || undefined}>
            <h3><button type="button" aria-expanded={i === open} aria-controls={`hl-year-${it.id}`} onClick={() => setOpen(i === open ? -1 : i)}><b>{it.year}</b><span>{tx(it.title, lang)}</span><i aria-hidden="true" /></button></h3>
            <div id={`hl-year-${it.id}`} className="hl-fold" inert={i !== open}>
              <div><p className="hl-org">{it.org}, {it.range}</p>{tx(it.desc, lang).split(/\n+/).map((l) => l.replace(/^\s*[-–•]\s*/, "").trim()).filter(Boolean).map((l) => <p key={l}>{l}</p>)}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
