import { useEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { useTick } from "../afterhours/hooks";
import { fire } from "../afterhours/works";
import Clip from "../Clip";
import Fit from "../Fit";
import { boxOf, useReducedMotion } from "../motion";
import { useCopy } from "./copy";
import { Screen } from "./parts";

const PAPER = ["paper", "kraft", "ice", "tang", "cobalt"];

/** One kind of work: what it covers, and a rail with a hang-tag for every project. Push the rail and the tags swing. */
function Rail({ c, no, onOpen }) {
  const { lang } = useSettings();
  const { t } = useData();
  const still = useReducedMotion();
  const root = useRef(null), rail = useRef(null), inner = useRef(null);
  const s = useRef({ turn: 0, speed: 0, x: 0, push: 0, moved: false });
  const L = (en, hi) => (lang === "hi" ? hi : en);
  useEffect(() => {
    const el = rail.current, o = s.current;
    let from = null;
    const scroll = () => { o.push += el.scrollLeft - o.x; o.x = el.scrollLeft; };
    // a mouse can drag the rail; fingers and trackpads scroll it anyway
    const down = (e) => { o.moved = false; if (e.pointerType === "mouse" && !e.button) from = { x: e.clientX, left: el.scrollLeft }; };
    const move = (e) => { if (!from) return; const d = e.clientX - from.x; if (Math.abs(d) > 5) { o.moved = true; el.dataset.held = ""; } if (o.moved) el.scrollLeft = from.left - d; };
    const up = () => { from = null; delete el.dataset.held; };
    const drop = (e) => { if (o.moved) { e.preventDefault(); e.stopPropagation(); o.moved = false; } };
    el.addEventListener("scroll", scroll, { passive: true });
    el.addEventListener("pointerdown", down);
    el.addEventListener("click", drop, true);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => { el.removeEventListener("scroll", scroll); el.removeEventListener("pointerdown", down); el.removeEventListener("click", drop, true); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); };
  }, []);
  useTick(({ dt, y, vh, speed }) => {
    const b = boxOf(root.current), o = s.current;
    if (still || b.top > y + vh + 100 || b.top + b.height < y - 100) return;
    o.speed += (-o.turn * 46 - o.speed * 2.6) * dt + o.push * 0.36 + Math.max(-40, Math.min(40, speed)) * 0.035 * (no % 2 ? 1 : -1);
    o.push = 0;
    o.turn = Math.max(-16, Math.min(16, o.turn + o.speed * dt));
    if (Math.abs(o.turn) < 0.01 && Math.abs(o.speed) < 0.01) o.turn = o.speed = 0;
    inner.current.style.setProperty("--sw", `${o.turn.toFixed(2)}deg`);
  });
  const hobby = c.works.every((p) => p.status === "info");
  return (
    <article ref={root} className="sb-kind">
      <div className="sb-kind-say">
        <h3>{tx(c.name, lang)}</h3>
        <p>{tx(c.answer, lang) || tx(c.desc, lang)}</p>
        <ul>{(tx(c.facts, lang) || []).slice(0, 4).map((f) => <li key={f}>{f}</li>)}</ul>
        {!hobby && <button type="button" className="sb-btn is-plain" onClick={fire("open-hire", { topic: c.name.en })}>{t("hire")}<ArrowRight size={18} /></button>}
      </div>
      <div ref={rail} className="sb-rail" data-lenis-prevent-touch>
        <ul ref={inner}>
          {c.works.map((p, i) => (
            <li key={p.id} style={{ "--k": 0.75 + ((i * 7) % 5) * 0.12, "--tilt": `${[-1.4, 0.9, -0.5, 1.6][i % 4]}deg` }}>
              <button type="button" className={`sb-hang is-${PAPER[(i + no * 2) % PAPER.length]} ${p.device === "phone" ? "is-tall" : ""}`} onClick={() => onOpen(p, c.id)}>
                <Fit className="sb-shot"><Screen p={p} i={i + no} />{p.video && <Clip src={p.video} label={tx(p.title, lang)} />}</Fit>
                <b>{tx(p.title, lang)}</b>
                <small>{[p.status === "live" && L("Live", "लाइव"), ...p.tags.slice(0, 3)].filter(Boolean).join(", ") || tx(p.desc, lang)}</small>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

export default function Rails({ kinds, onOpen }) {
  const copy = useCopy();
  return (
    <section id="projects" data-scroll-offset="0" className="sb-rails">
      <h2 className="sb-h2">{copy.rails}</h2>
      {kinds.map((c, i) => <Rail key={c.id} c={c} no={i} onOpen={onOpen} />)}
    </section>
  );
}
