import { useEffect, useRef, useState } from "react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { boxOf, useReducedMotion } from "../motion";
import { delay, put, useReveal, useTick } from "./hooks";
import { Lines } from "./parts";

const TONES = [["#ff6a3d", "#14110e", "#f1ebe1"], ["#bba9ff", "#14110e", "#f1ebe1"], ["#1f5b4a", "#f1ebe1", "#e9b44c"], ["#e9b44c", "#14110e", "#f1ebe1"]];

/** A building at night. The further along the story, the more windows are lit. */
function Building({ i, of, year }) {
  const [bg, dark, lit] = TONES[i % TONES.length];
  const share = 0.2 + (0.65 * (i + 1)) / of;
  return (
    <div className="ah-building" style={{ background: bg, color: dark }}>
      <svg viewBox="0 0 320 180" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
        <path d="M150 28h122v152H150zM96 74h54v106H96zM272 96h60v84h-60z" fill={dark} />
        {Array.from({ length: 48 }, (_, k) => {
          const [x, y] = [160 + (k % 6) * 18, 40 + ((k / 6) | 0) * 17];
          return <rect key={k} className="ah-window" x={x} y={y} width="11" height="10" rx="1.5" fill={lit} opacity={((k * 7919 + i * 31) % 97) / 97 < share ? 1 : 0.14} style={{ "--w": `${(k * 53) % 600}ms` }} />;
        })}
        {[0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x={106 + (k % 2) * 20} y={88 + ((k / 2) | 0) * 24} width="12" height="12" rx="1.5" fill={lit} opacity={k % 3 === i % 3 ? 1 : 0.14} />)}
      </svg>
      <strong>{year}</strong>
    </div>
  );
}

/** What I am, rolling past on a phone. */
function Phone({ words, title }) {
  const [i, setI] = useState(0);
  const still = useReducedMotion();
  useEffect(() => {
    if (still || words.length < 2) return undefined;
    const id = setInterval(() => setI((v) => v + 1), 1900);
    return () => clearInterval(id);
  }, [still, words.length]);
  return (
    <div className="ah-phone">
      <i /><small>{title}</small>
      <div className="ah-roll" role="presentation">
        {[-2, -1, 0, 1, 2].map((d) => {
          const n = i + d;
          return <p key={n} data-at={d}>{words[((n % words.length) + words.length) % words.length]}</p>;
        })}
      </div>
    </div>
  );
}

export default function Story({ facts }) {
  const { lang } = useSettings();
  const { timeline, t } = useData();
  const head = useReveal(0.4);
  const grid = useReveal(0.12);
  const box = useRef(null);
  const cols = useRef([]);
  useTick(({ y, vh }) => {
    const b = boxOf(box.current);
    const p = (y + vh - b.top) / (vh + b.height);
    if (p < -0.1 || p > 1.1) return;
    const d = window.innerWidth < 768 ? 0 : (p - 0.5) * vh * 0.12; // the columns drift apart
    put(cols.current[0], "transform", `translate3d(0,${(-d * 0.5).toFixed(1)}px,0)`);
    put(cols.current[1], "transform", `translate3d(0,${d.toFixed(1)}px,0)`);
  });
  if (!timeline.length) return null;

  const cards = timeline.map((it, i) => (
    <article key={it.id} className="ah-panel ah-pop ah-year" style={delay(i * 0.08)}>
      <Building i={i} of={timeline.length} year={it.year} />
      <div>
        <h3 className="ah-h3">{tx(it.title, lang)}</h3>
        <p className="ah-made">{it.org}, {it.range}</p>
        {tx(it.desc, lang).split(/\n+/).map((l) => l.replace(/^\s*[-–•]\s*/, "").trim()).filter(Boolean).map((l) => <p key={l}>{l}</p>)}
      </div>
    </article>
  ));
  const phone = facts.length > 0 && <article key="phone" className="ah-panel ah-pop ah-phone-at" style={delay(0.24)} aria-hidden="true"><Phone words={facts} title={t("iam")} /></article>;
  const sides = [cards.filter((_, i) => i % 2 === 0), cards.filter((_, i) => i % 2)];
  if (phone) sides[sides[1].length < sides[0].length ? 1 : 0].push(phone);
  return (
    <section id="story" data-scroll-offset="0" className="ah-sec ah-story">
      <div ref={head}><h2 className="ah-h2"><Lines lines={[t("story_title")]} /></h2></div>
      <div ref={box}><div ref={grid} className="ah-bento">
        {sides.map((side, k) => <div key={k} ref={(el) => { cols.current[k] = el; }}>{side}</div>)}
      </div></div>
    </section>
  );
}
