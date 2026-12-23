import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight, Volume2, VolumeX, X } from "lucide-react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import Clip from "../Clip";
import { fire } from "../afterhours/works";
import { two } from "./looks";
import { Screen } from "./parts";

/** The work itself, whole and uncropped, in a frame that takes its own shape. */
function Picture({ p, i, show, muted, onLost }) {
  const { lang } = useSettings();
  const [ratio, setRatio] = useState(p.device === "phone" ? 0.48 : 1.6);
  const [broken, setBroken] = useState([]);
  const src = (show === "video" ? [p.video, p.image] : [p.image, p.video]).find((u) => u && !broken.includes(u));
  const title = tx(p.title, lang);
  if (!src) return <div className={`sb-shown is-drawn ${p.device === "phone" ? "is-tall" : ""}`}><Screen p={{ ...p, image: null }} i={i} /></div>;
  const fail = () => { setBroken((b) => [...b, src]); if (src === p.video) onLost(p.id); };
  return (
    <div className="sb-shown" style={{ "--r": ratio }}>
      {src === p.video && p.image && !broken.includes(p.image) && <img src={p.image} alt="" className="is-under" onError={() => setBroken((b) => [...b, p.image])} />}
      {src === p.video
        ? <Clip key={src} src={src} muted={muted} label={title} onRatio={setRatio} onFail={fail} />
        : <img key={src} src={src} alt={title} onLoad={(e) => { const i = e.currentTarget; if (i.naturalWidth) setRatio(i.naturalWidth / i.naturalHeight); }} onError={fail} />}
    </div>
  );
}

/** One project at a time, whole and uncropped, with the rest of its category on tags along the bottom. */
export default function Viewer({ id, start, onPick, onClose }) {
  const { lang } = useSettings();
  const { categories, projects, t } = useData();
  const root = useRef(null);
  const closer = useRef(null);
  const strip = useRef(null);
  const [muted, setMuted] = useState(true);
  const [show, setShow] = useState("video");
  const [lost, setLost] = useState(null); // a video whose file is missing gets no video buttons
  const c = categories.find((x) => x.id === id);
  const list = projects.filter((p) => p.categories.includes(id));
  const at = Math.max(0, list.findIndex((p) => p.id === start));
  const p = list[at];
  const L = (en, hi) => (lang === "hi" ? hi : en);
  const go = (d) => { setShow("video"); onPick(id, list[(at + d + list.length) % list.length].id); };

  useEffect(() => {
    const before = document.activeElement;
    closer.current.focus({ preventScroll: true });
    return () => before?.focus?.({ preventScroll: true });
  }, []);
  useEffect(() => {
    const key = (e) => {
      if (document.querySelector('[aria-modal="true"]:not(.sb-room), [data-hire-modal]')) return; // another window is on top
      if (e.key === "Escape") onClose();
      if (list.length > 1 && (e.key === "ArrowRight" || e.key === "ArrowLeft")) go(e.key === "ArrowRight" ? 1 : -1);
      if (e.key !== "Tab") return;
      const all = root.current.querySelectorAll("a[href], button");
      const [first, end] = [all[0], all[all.length - 1]];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); end.focus(); }
      else if (!e.shiftKey && document.activeElement === end) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  useEffect(() => {
    const el = strip.current?.children[at];
    if (el) strip.current.scrollTo({ left: el.offsetLeft - strip.current.clientWidth / 2 + el.offsetWidth / 2, behavior: "smooth" });
  }, [at, id]);

  const drawn = p && !p.image && (!p.video || lost === p.id);
  return createPortal(
    <motion.div ref={root} className="sb sb-room" role="dialog" aria-modal="true" aria-label={tx(c.name, lang)} data-lenis-prevent
      initial={{ y: "-100%" }} animate={{ y: 0 }} exit={{ y: "-100%" }} transition={{ duration: 0.55, ease: [0.2, 0.9, 0.2, 1] }}>
      <header className="sb-room-bar">
        <div className="sb-chips">
          {categories.map((x) => <button key={x.id} type="button" aria-pressed={x.id === id} onClick={() => onPick(x.id)}>{tx(x.name, lang)}</button>)}
        </div>
        <button ref={closer} type="button" className="sb-round is-solid" onClick={onClose} aria-label={t("close")}><X size={18} /></button>
      </header>
      {p && (
        <div className="sb-room-main" key={p.id}>
          <div className="sb-room-wall"><Picture p={p} i={at} show={show} muted={muted} onLost={setLost} /></div>
          <div className="sb-label">
            <p className="sb-no" aria-hidden="true">{two(at)}<small>/ {two(list.length - 1)}</small></p>
            <h2>{tx(p.title, lang)}</h2>
            <p className="sb-lede">{tx(p.desc, lang)}</p>
            {(p.platforms.length > 0 || p.tags.length > 0) && <p className="sb-made">{[p.status === "live" && L("Live", "लाइव"), ...p.platforms, ...p.tags].filter(Boolean).join(", ")}</p>}
            {drawn && p.status !== "info" && <p className="sb-made">{L("This picture is a drawing, not a screenshot.", "यह एक चित्र है, स्क्रीनशॉट नहीं।")}</p>}
            {p.video && lost !== p.id && (
              <div className="sb-row">
                {p.image && [["video", L("Video", "वीडियो")], ["photo", L("Photo", "फ़ोटो")]].map(([k, label]) => <button key={k} type="button" className="sb-btn is-plain" aria-pressed={show === k} onClick={() => setShow(k)}>{label}</button>)}
                {show === "video" && <button type="button" className="sb-round" onClick={() => setMuted((m) => !m)} aria-label={muted ? L("Turn sound on", "आवाज़ चालू करें") : L("Turn sound off", "आवाज़ बंद करें")}>{muted ? <VolumeX size={16} /> : <Volume2 size={16} />}</button>}
              </div>
            )}
            {p.status !== "info" && (
              <div className="sb-row">
                {p.url && <a className="sb-btn" href={p.url} target="_blank" rel="noreferrer">{t("visit")}<ArrowUpRight size={15} /></a>}
                <button type="button" className={`sb-btn ${p.url ? "is-plain" : ""}`} onClick={fire("open-hire", { topic: c.name.en })}>{t("hire")}</button>
              </div>
            )}
          </div>
        </div>
      )}
      {list.length > 1 && (
        <div className="sb-room-foot">
          <div ref={strip} className="sb-strip">
            {list.map((x, i) => <button key={x.id} type="button" aria-current={i === at} aria-label={tx(x.title, lang)} onClick={() => { setShow("video"); onPick(id, x.id); }}><Screen p={x} i={i} /></button>)}
          </div>
          <div className="sb-row"><button type="button" className="sb-round" onClick={() => go(-1)} aria-label={L("Previous project", "पिछला प्रोजेक्ट")}><ArrowLeft size={18} /></button><button type="button" className="sb-round" onClick={() => go(1)} aria-label={L("Next project", "अगला प्रोजेक्ट")}><ArrowRight size={18} /></button></div>
        </div>
      )}
    </motion.div>,
    document.body
  );
}
