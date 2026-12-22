import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { ArrowUpRight, Volume2, VolumeX, X } from "lucide-react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import Screen from "./Media";

const TONES = ["#f1a7b9", "#f2c230", "#9fd8c3", "#8fb8e8"];

function Item({ p, tone, muted, setMuted, category }) {
  const { lang } = useSettings();
  const { t } = useData();
  const [show, setShow] = useState("video");
  const title = tx(p.title, lang);
  const both = p.video && p.image;
  const L = (en, hi) => (lang === "hi" ? hi : en);
  return (
    <article id={`show-${p.id}`} className="sl-item">
      <div className={`sl-tile ${p.device === "phone" ? "is-tall" : ""}`} style={{ "--tone": tone }}>
        <Screen p={p} title={title} tone={tone} show={show} muted={muted} />
        {(both || p.video) && (
          <div className="sl-tile-tools">
            {both && [["video", L("Video", "वीडियो")], ["photo", L("Photo", "फ़ोटो")]].map(([id, label]) => (
              <button key={id} type="button" aria-pressed={show === id} onClick={() => setShow(id)}>{label}</button>
            ))}
            {p.video && show === "video" && (
              <button type="button" onClick={() => setMuted((m) => !m)} aria-label={muted ? L("Turn sound on", "आवाज़ चालू करें") : L("Turn sound off", "आवाज़ बंद करें")}>{muted ? <VolumeX size={16} /> : <Volume2 size={16} />}</button>
            )}
          </div>
        )}
      </div>
      <div className="sl-item-text">
        <h3 className="sl-title">{title}</h3>
        <p>{tx(p.desc, lang)}</p>
        {(p.platforms.length > 0 || p.tags.length > 0) && <ul className="sl-mono">{[...p.platforms, ...p.tags].map((x) => <li key={x}>{x}</li>)}</ul>}
        {p.status !== "info" && (
          <div className="sl-item-go">
            {p.url && <a className="sl-btn is-sunny" href={p.url} target="_blank" rel="noreferrer">{t("visit")}<ArrowUpRight size={16} /></a>}
            <button type="button" className="sl-btn" onClick={() => window.dispatchEvent(new CustomEvent("open-hire", { detail: { topic: category.name.en } }))}>{t("hire")}</button>
          </div>
        )}
      </div>
    </article>
  );
}

/** Everything in one category, full screen: each project's video and photo at a size where you can really see it. */
export default function Showcase({ id, start, onPick, onClose }) {
  const { lang } = useSettings();
  const { categories, projects, t } = useData();
  const scroller = useRef(null);
  const closer = useRef(null);
  const [muted, setMuted] = useState(true);
  const c = categories.find((x) => x.id === id);
  const list = projects.filter((p) => p.categories.includes(id));

  useEffect(() => {
    const before = document.activeElement;
    closer.current.focus({ preventScroll: true });
    return () => before?.focus?.({ preventScroll: true });
  }, []);
  useEffect(() => {
    const key = (e) => {
      if (document.querySelector('[aria-modal="true"]:not(.sl-show), [data-hire-modal]')) return; // the hire form is open on top
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab") return;
      const all = scroller.current.parentElement.querySelectorAll("a[href], button");
      const [first, last] = [all[0], all[all.length - 1]];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);
  useEffect(() => {
    const el = start && document.getElementById(`show-${start}`);
    scroller.current.scrollTop = el ? el.offsetTop - 84 : 0;
  }, [id, start]);

  return createPortal(
    <motion.div className="sl sl-show" role="dialog" aria-modal="true" aria-label={tx(c.name, lang)}
      initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ duration: 0.55, ease: [0.2, 0.8, 0.2, 1] }}>
      <header className="sl-show-bar">
        <div className="sl-chips">
          {categories.map((x, i) => (
            <button key={x.id} type="button" aria-pressed={x.id === id} onClick={() => onPick(x.id)}><i style={{ background: TONES[i % TONES.length] }} />{tx(x.name, lang)}</button>
          ))}
        </div>
        <button ref={closer} type="button" className="sl-close-btn" onClick={onClose} aria-label={t("close")}><X size={20} /></button>
      </header>
      <div ref={scroller} className="sl-show-body" data-lenis-prevent>
        <div className="sl-show-head">
          <h2 className="sl-big">{tx(c.name, lang)}</h2>
          <div>
            <p className="sl-lead">{tx(c.desc, lang)}</p>
            <ul>{(tx(c.facts, lang) || []).map((f) => <li key={f}>{f}</li>)}</ul>
          </div>
        </div>
        {list.map((p, i) => <Item key={p.id} p={p} tone={TONES[i % TONES.length]} muted={muted} setMuted={setMuted} category={c} />)}
      </div>
    </motion.div>,
    document.body
  );
}
