import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Play, Power, ScrollText, Square } from "lucide-react";
import { useSettings } from "../../context/SettingsContext";
import { CREW } from "./crew";

/** The bar at the bottom: how many cursors are at work, what they did, and the switches that stop them. */
export default function Bar({ desk, act }) {
  const { lang } = useSettings();
  const s = useSyncExternalStore(desk.listen, desk.get);
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const L = (en, hi) => (lang === "hi" ? hi : en);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (e.key === "Escape" || (e.type === "pointerdown" && !box.current.contains(e.target))) setOpen(false); };
    window.addEventListener("keydown", away);
    window.addEventListener("pointerdown", away);
    return () => { window.removeEventListener("keydown", away); window.removeEventListener("pointerdown", away); };
  }, [open]);
  const busy = s.on && s.going;
  return (
    <div ref={box} className="cw-bar" data-busy={busy || undefined}>
      {open && (
        <div className="cw-log" role="region" aria-label={L("What the agents did", "एजेंट ने क्या किया")} data-lenis-prevent>
          <b>{L("What they just did", "अभी क्या किया")}</b>
          <ul>{[...s.log].reverse().slice(0, 9).map((l) => <li key={l.id + l.what}><i style={{ background: CREW[l.who][1] }} /><span style={{ color: CREW[l.who][1] }}>{CREW[l.who][0]}</span>{L("placed the", "ने रखा:")} {l.what}</li>)}
            {!s.log.length && <li>{L("Nothing yet. Scroll a little.", "अभी कुछ नहीं। थोड़ा स्क्रॉल करें।")}</li>}</ul>
        </div>
      )}
      <p className="cw-live"><i />{busy ? s.size : 0} <span>{L("agents", "एजेंट")} </span>{L("live", "लाइव")}</p>
      <button type="button" className="cw-bar-log" aria-expanded={open} onClick={() => setOpen(!open)} aria-label={L("What the agents did", "एजेंट ने क्या किया")}><ScrollText size={14} /></button>
      <button type="button" aria-pressed={s.on} onClick={act.toggle} aria-label={s.on ? L("Turn agents off", "एजेंट बंद करें") : L("Turn agents on", "एजेंट चालू करें")}><Power size={14} /><span>{s.on ? L("Agents on", "एजेंट चालू") : L("Agents off", "एजेंट बंद")}</span></button>
      <button type="button" className="cw-stop" onClick={act.pause}>{busy ? <Square size={11} fill="currentColor" /> : <Play size={12} fill="currentColor" />}{busy ? L("Stop", "रोकें") : L("Build", "बनाएँ")}</button>
    </div>
  );
}
