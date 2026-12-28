import pip from "../../assets/pip.svg";
import dhruv from "../../assets/dhruv.svg";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowRight, Pause, Play, Shuffle } from "lucide-react";
import HireModal from "../../components/HireModal";
import MetaSync from "../../components/MetaSync";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { isPreview } from "../../lib/preview";
import { DESIGNS, designById } from "../registry";
import Swing, { Rise } from "../swing/Swing";
import { DOOR_FONTS, WORDS, doorOf } from "./doors";
import "./door.css";

const still = window.matchMedia("(prefers-reduced-motion: reduce)");
const other = (id, from) => { const list = from.filter((x) => x.id !== id); return list[Math.floor(Math.random() * list.length)].id; };
/** Fetches the big picture of a design, so it is there when the rope shows it. The cards have small ones of their own. */
const big = (id) => { new Image().src = `/door/${id}-${window.matchMedia("(max-aspect-ratio: 4/5)").matches ? "m" : "d"}.webp`; };
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

/** The front door: every design hangs on a rope that wipes between its name and its picture.
    `today` is the design planned for today and always hangs here, `hide` lists the others that do not, `onLook` tells which one is up, `onOpen` lets the visitor in.
    `leaving` is true once the chosen design stands ready behind it. */
export default function Door({ today, hide = [], onLook, onOpen, leaving }) {
  const { lang, setLang } = useSettings();
  const { loading, error, profile } = useData();
  const w = WORDS[lang] || WORDS.en;
  const [up, setUp] = useState(today); // on the rope now
  const [next, setNext] = useState(today); // just picked
  const [rest, setRest] = useState(still.matches);
  const [going, setGoing] = useState(false);
  const swing = useRef(null), row = useRef(null), busy = useRef(false);
  const list = DESIGNS.filter((x) => x.id === today || !hide.includes(x.id));
  const d = designById(up), look = doorOf(up);
  const name = profile?.name?.[lang] || profile?.name?.en || "Prabhat Dubey";

  useEffect(() => {
    if (!document.querySelector(`link[href="${DOOR_FONTS}"]`)) document.head.appendChild(Object.assign(document.createElement("link"), { rel: "stylesheet", href: DOOR_FONTS }));
    window.scrollTo(0, 0);
  }, []);
  useEffect(() => { onLook(up); }, [up, onLook]);
  useLayoutEffect(() => { swing.current?.sync(); }, [up, lang]);
  // fetched early, so the design is ready by the time the visitor walks in
  useEffect(() => {
    const id = setTimeout(() => designById(next).load?.().catch(() => {}), 1500);
    return () => clearTimeout(id);
  }, [next]);
  // the picked card is always in view in the row
  useEffect(() => {
    const r = row.current, c = r?.querySelector('[aria-pressed="true"]');
    if (c) r.scrollTo({ left: c.offsetLeft - (r.clientWidth - c.offsetWidth) / 2, behavior: "smooth" });
  }, [next]);

  const pick = (id) => new Promise((ok) => {
    if (id === next) { ok(); return; }
    setNext(id);
    big(id);
    swing.current.show(doorOf(id).hangs, null, () => { setUp(id); ok(); });
  });
  // the plan changed (admin preview, or a new day since the last visit) before anybody picked, or the one
  // hanging here was taken off the door: hang the right one
  const seen = useRef(today);
  useEffect(() => {
    const was = seen.current;
    seen.current = today;
    const gone = !list.some((x) => x.id === next);
    if (((was !== today && next === was) || gone) && !busy.current) pick(today);
  }, [today, hide]); // eslint-disable-line react-hooks/exhaustive-deps
  const enter = (id) => {
    setGoing(true);
    const go = () => onOpen(id);
    if (rest) go(); else swing.current.sweep(go);
  };
  const open = () => { if (!busy.current) { busy.current = true; enter(next); } };
  const surprise = async () => {
    if (busy.current) return;
    busy.current = true;
    const id = other(next, list);
    await pick(id);
    await wait(rest ? 500 : 1900); // long enough to see what it is
    enter(id);
  };

  const shot = (x) => (
    <picture key={x.id}>
      <source media="(max-aspect-ratio: 4/5)" srcSet={`/door/${x.id}-m.webp`} />
      <img src={`/door/${x.id}-d.webp`} alt="" draggable="false" fetchPriority="high" />
    </picture>
  );
  return (
    <main className="dr" data-leaving-door={leaving || undefined} data-going={going || undefined}>
      <h1 className="sr-only">{name}. {w.pick}</h1>
      <Swing
        ref={swing} first={look.hangs} rest={rest} others={list.map((x) => doorOf(x.id).hangs)}
        style={{ "--bg": look.bg, "--ink": look.ink }}
        right={(
          <div className="dr-name" data-leaving={next !== up || undefined}>
            <div data-words key={up}>
              <p className="dr-big" style={{ ...look.type, "--size": look.size }}><Rise text={d.name} /></p>
              <p className="dr-note">{lang === "hi" ? look.hi : d.note}</p>
            </div>
          </div>
        )}
        left={<div className="dr-shot">{shot(d)}</div>}
      >
        <header className="dr-top" data-ui data-gone={going || undefined}>
          <b className="dr-me"><i aria-hidden="true">P</i>{name}</b>
          <a className="dr-round dr-pip" href="https://lab.prabhatdubey.com" title="Pip Lab"><img src={pip} alt="Pip Lab" /></a>
          <a className="dr-round dr-pip is-dhruv" href="https://dhruv.prabhatdubey.com" title="Dhruv"><img src={dhruv} alt="Dhruv" /></a>
          <button type="button" className="dr-round" onClick={() => setRest(!rest)} aria-label={rest ? w.go : w.stop} title={rest ? w.go : w.stop}>{rest ? <Play size={17} /> : <Pause size={17} />}</button>
          <button type="button" className="dr-round" onClick={() => setLang(lang === "en" ? "hi" : "en")} aria-label={w.language} title={w.language}>{lang === "en" ? "हिं" : "EN"}</button>
          <button type="button" className="dr-hire" onClick={() => window.dispatchEvent(new CustomEvent("open-hire"))}>{w.hire}</button>
        </header>
        <div className="dr-dock" data-ui data-gone={going || undefined}>
          <ul className="dr-row" ref={row} aria-label={w.pick}>
            {list.map((x) => (
              <li key={x.id}>
                <button type="button" aria-pressed={x.id === next} disabled={going} onClick={() => { if (!busy.current) pick(x.id); }}>
                  <img src={`/door/${x.id}-s.webp`} alt={`${w.preview} ${x.name}`} draggable="false" decoding="async" onPointerEnter={() => big(x.id)} />
                  <span>{x.name}{x.id === today && <small>{w.today}</small>}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="dr-acts">
            {list.length > 1 && <button type="button" className="dr-any" onClick={surprise}><Shuffle size={18} aria-hidden="true" />{w.any}</button>}
            <button type="button" className="dr-open" onClick={open}><span>{lang === "hi" ? `${designById(next).name} ${w.open}` : `${w.open} ${designById(next).name}`}</span><ArrowRight size={19} aria-hidden="true" /></button>
          </div>
        </div>
      </Swing>
      {!isPreview && <MetaSync />}
      {!loading && !error && !going && <HireModal />}
    </main>
  );
}
