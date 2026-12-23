import { useRef } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { put, useTick } from "../afterhours/hooks";
import { fire } from "../afterhours/works";
import Clip from "../Clip";
import Fit from "../Fit";
import { boxOf, clamp, useReducedMotion } from "../motion";
import { Board, Screen } from "./parts";
import { paintOf } from "./worlds";

/** What is seen through a carriage window: the project running, its photo, or its drawing. */
function View({ p, i }) {
  const { lang } = useSettings();
  return <Fit className={`ml-pane ${p.device === "phone" ? "is-tall" : ""}`}><Screen p={p} i={i} />{p.video && <Clip src={p.video} label={tx(p.title, lang)} />}</Fit>;
}

/** One category fills the screen: its station board, what it covers, and a train with a carriage for each project. */
function Line({ c, prev, next, onOpen }) {
  const { lang, theme } = useSettings();
  const { t } = useData();
  const track = useRef(null);
  const card = useRef(null);
  const train = useRef(null);
  const still = useReducedMotion();
  const L = (en, hi) => (lang === "hi" ? hi : en);
  useTick(({ y, vh }) => {
    const b = boxOf(track.current);
    const come = (b.top - y) / vh; // 1 = just below the screen, 0 = in place, negative = the next one is covering it
    if (come > 1.1 || come < -1.6) return;
    const under = still ? 0 : clamp(-come - 0.1);
    put(card.current, "transform", under > 0.001 ? `scale(${(1 - under * 0.07).toFixed(4)})` : "none");
    put(train.current, "transform", still ? "none" : `translate3d(${(clamp(come, 0, 1) * 70).toFixed(2)}vw,0,0)`);
  });
  const paint = paintOf(c.no, theme === "dark");
  const hobby = c.works.every((p) => p.status === "info");
  return (
    <div ref={track} className="ml-line-track">
      <article ref={card} className="ml-line" style={{ "--bg": paint.bg, "--edge": paint.edge, "--ink": paint.ink, "--loco": c.no % 6 === 1 ? "#d8321c" : "#ffc917", "--loco-ink": c.no % 6 === 1 ? "#fff" : "#0d1b26" }}>
        <div className="ml-line-top">
          <div>
            <Board name={c.name} className="is-big" />
            <div className="ml-between">
              <span>{prev && <><ArrowLeft size={18} />{tx(prev.name, lang)}</>}</span>
              <span>{next && <>{tx(next.name, lang)}<ArrowRight size={18} /></>}</span>
            </div>
          </div>
          <div className="ml-line-say">
            <p>{tx(c.answer, lang) || tx(c.desc, lang)}</p>
            <ul>{(tx(c.facts, lang) || []).slice(0, 4).map((f) => <li key={f}>{f}</li>)}</ul>
            {!hobby && <button type="button" className="ml-btn" onClick={fire("open-hire", { topic: c.name.en })}>{t("hire")}<ArrowRight size={18} /></button>}
          </div>
        </div>
        <div className="ml-train-at" tabIndex={-1}>
          <div ref={train} className="ml-train">
            <span className="ml-engine" aria-hidden="true"><b>{String(c.works.length)}</b><small>{L(c.works.length === 1 ? "carriage" : "carriages", "डिब्बे")}</small></span>
            {c.works.map((p, i) => (
              <button key={p.id} type="button" className="ml-car" onClick={() => onOpen(p, c.id)}>
                <View p={p} i={i + c.no} />
                <b>{tx(p.title, lang)}</b>
              </button>
            ))}
          </div>
        </div>
      </article>
    </div>
  );
}

export default function Trains({ lines, onOpen }) {
  return <section className="ml-trains">{lines.map((c, i) => <Line key={c.id} c={c} prev={lines[i - 1]} next={lines[i + 1]} onOpen={onOpen} />)}</section>;
}
