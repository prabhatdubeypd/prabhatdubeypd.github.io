import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { useReducedMotion } from "../motion";
import { useCopy } from "./copy";
import Cover from "./covers";
import { runDeck } from "./deck";
import { COUNT, measure } from "./geometry";
import { delay } from "./hooks";
import { Lines, Tag } from "./parts";
import { fire } from "./works";

const ready = (src) => { const i = new Image(); i.src = src; return i.decode().catch(() => {}); };

/** The opening: a hand of cards fans out, folds as you scroll, then runs down the page as a carousel. */
export default function Stage({ fan, cascade, tools, onOpen }) {
  const { lang } = useSettings();
  const { profile, roles, features, t } = useData();
  const copy = useCopy();
  const still = useReducedMotion();
  const els = useRef({ cards: [], sheens: [], captions: [] });
  const hold = (name, i) => (el) => { if (i == null) els.current[name] = el; else els.current[name][i] = el; };
  const spacer = useRef(null);
  const geo = useRef(null);
  const start = useRef(null);
  const shift = useRef(0);
  const pick = useRef(null);
  const [g, setG] = useState(null);
  const [said, setSaid] = useState(false); // the words do not wait for the photos
  const [role, setRole] = useState(0);
  useEffect(() => { pick.current = (i, set) => onOpen((set ? cascade : fan)[i]); });

  // card size comes from the screen; the fan's middle comes from the gap the words leave for it
  const layout = useCallback(() => {
    const { stage, hero } = els.current;
    if (!stage || !spacer.current) return;
    const [W, H] = [stage.clientWidth, stage.clientHeight];
    hero.style.setProperty("--card", `${measure(W, H, 0).card}px`);
    geo.current = measure(W, H, spacer.current.offsetTop + spacer.current.offsetHeight / 2);
    setG(geo.current);
  }, []);
  useLayoutEffect(() => {
    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(els.current.stage);
    document.fonts?.ready.then(layout);
    return () => ro.disconnect();
  }, [layout, lang]);

  // the entrance waits for the photos on the cards, but never long
  const photos = fan.map((p) => p.image).filter(Boolean).join("\n");
  useEffect(() => {
    let off = false;
    const all = Promise.all([...photos.split("\n").filter(Boolean).map(ready), document.fonts?.ready]);
    Promise.race([all, new Promise((r) => setTimeout(r, 900))]).then(() => {
      if (off) return;
      start.current ??= performance.now();
    });
    return () => { off = true; };
  }, [photos]);

  useEffect(() => { const id = requestAnimationFrame(() => setSaid(true)); return () => cancelAnimationFrame(id); }, []);

  const any = fan.length > 0;
  useEffect(() => (any ? runDeck(els.current, { geo, start, shift, still, onPick: (i, set) => pick.current(i, set) }) : undefined), [any, still]);

  useEffect(() => {
    if (features.notebookCycle === false || roles.length < 2) return undefined;
    const id = setInterval(() => setRole((r) => r + 1), 3200);
    return () => clearInterval(id);
  }, [features.notebookCycle, roles.length]);

  const now = roles.length ? roles[role % roles.length] : null;
  const B = g?.base ?? 300;
  const L = (en, hi) => (lang === "hi" ? hi : en);

  return (
    <section ref={hold("track")} id="home" data-scroll-offset="0" className="ah-opening">
      <div ref={hold("stage")} className="ah-stage">
        <div ref={hold("desk")} data-on="0" className="ah-desk">
          <h2 className="ah-h1"><Lines lines={[copy.desk_1, copy.desk_2, copy.desk_3]} tint={1} step={0.07} /></h2>
          <p className="ah-rv ah-lede" style={delay(0.4)}>{copy.desk_text}</p>
          <div className="ah-row ah-rv" style={delay(0.55)}>
            <button type="button" className="ah-pill ah-when" onClick={fire("open-hire")}>{t("hire")}</button>
            <a className="ah-pill is-ghost ah-when" href="#projects">{t("see_work")}</a>
          </div>
        </div>

        {any && (
          <div ref={hold("deck")} data-set="1" className="ah-deck" aria-hidden="true">
            {Array.from({ length: COUNT }, (_, i) => (
              <div key={i} ref={hold("cards", i)} className="ah-card" style={{ width: B, height: B, opacity: 0 }}>
                <div className="ah-card-shadow" />
                <div className="ah-face">
                  <div data-of="1"><Cover p={fan[i]} eager /></div>
                  <div data-of="2"><Cover p={cascade[i]} eager /></div>
                  <div ref={hold("sheens", i)} className="ah-sheen" />
                  <div ref={hold("captions", i)} className="ah-caption" style={{ fontSize: Math.round(B * 0.054) }}>
                    {[fan[i], cascade[i]].map((p, k) => (
                      <div key={k} data-of={k + 1}><b>{tx(p.title, lang)}</b><span>{p.tags.slice(0, 2).join(", ") || p.platforms[0]}</span></div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div ref={hold("extras")} data-on="0" className="ah-extras">
          {g && any && (
            <>
              {tools[2] && <Tag tone="fire" r={-3} tail="72%" style={{ left: g.x0 + g.card2 * 0.36, top: g.y0 - g.card2 / 2 - 8, translate: "-100% -100%" }}>{tools[2].name}</Tag>}
              {tools[3] && <Tag tone="bone" d={0.12} r={4} tail="28%" style={{ left: g.x0 + 2 * g.dx + g.card2 * 0.42, top: g.y0 + 2 * g.dy - g.card2 / 2 - 6, translate: "-100% -100%" }}>{tools[3].name}</Tag>}
              <div className="ah-updown" style={{ top: g.mobile ? g.y0 - g.card2 / 2 - 60 : g.y0 - g.card2 * 0.34 }}>
                <button type="button" className="ah-round ah-rv ah-when" style={delay(0.15)} onClick={() => { shift.current -= 1; }} aria-label={L("Previous project", "पिछला प्रोजेक्ट")}><ChevronUp size={17} /></button>
                <button type="button" className="ah-round ah-rv ah-when" style={delay(0.23)} onClick={() => { shift.current += 1; }} aria-label={L("Next project", "अगला प्रोजेक्ट")}><ChevronDown size={17} /></button>
              </div>
            </>
          )}
        </div>

        {/* the words ride the page while the cards stay */}
        <div ref={hold("hero")} data-on={said ? "1" : "0"} className="ah-hero">
          <h1 className="ah-h1"><Lines lines={[copy.hero_1, copy.hero_2]} d0={0} step={0.08} /></h1>
          <div ref={spacer} className="ah-gap" />
          <p className="ah-rv ah-hello" style={delay(0.35)}>
            {t("hello")} {tx(profile.name, lang)}{now && <>, <span key={now.id} className="ah-role">{tx(now.label, lang)}</span></>}
          </p>
          <p className="ah-rv ah-lede" style={delay(0.4)}>{copy.lede}</p>
          <div className="ah-row ah-rv" style={delay(0.55)}>
            <a className="ah-pill ah-when" href="#projects">{t("see_work")}</a>
            <button type="button" className="ah-pill is-ghost ah-when" onClick={fire("open-hire")}>{t("hire")}</button>
          </div>
          {g && any && (
            <>
              {tools[0] && <Tag tone="fire" d={2.3} r={-4} tail="64%" style={{ left: g.fanCx - 2 * g.step - g.card * 0.42, top: g.fanCy - g.card * 0.556, translate: "0 -100%" }}>{tools[0].name}</Tag>}
              {tools[1] && <Tag tone="lilac" d={2.45} r={6} tail="22%" style={{ left: g.fanCx + 3 * g.step + g.card * 0.5, top: g.fanCy - g.card * 0.35, translate: "-100% -100%" }}>{tools[1].name}</Tag>}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
