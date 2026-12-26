import { useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { put, useTick } from "../afterhours/hooks";
import { useReducedMotion } from "../motion";
import { useCopy } from "./copy";
import { Typed } from "./parts";

export default function Hero({ works, live }) {
  const { lang } = useSettings();
  const { profile, roles } = useData();
  const copy = useCopy();
  const still = useReducedMotion();
  const word = useRef(null), me = useRef(null);
  const [src, setSrc] = useState("/crew/portrait.webp");
  const L = (en, hi) => (lang === "hi" ? hi : en);
  const [first, ...more] = tx(profile.name, lang).trim().split(/\s+/);
  // the word and the person part ways a little as you leave
  useTick(({ y, vh }) => {
    if (still || y > vh * 1.2) return;
    put(word.current, "transform", `translate3d(0,${(y * 0.22).toFixed(1)}px,0)`);
    put(me.current, "transform", `translate3d(0,${(y * 0.1).toFixed(1)}px,0)`);
  });
  const stats = [[String(works.length), L("projects built", "प्रोजेक्ट बने")], [String(live.length).padStart(2, "0"), L("open to try now", "अभी आज़माएँ")], [`'${String(new Date().getFullYear()).slice(2)}`, L("taking new work", "नया काम जारी")]];
  return (
    <section id="home" data-scroll-offset="0" className="cw-hero" data-first>
      <div ref={word} className="cw-word-at"><p className="cw-word" data-b="Color" data-name="giant word" aria-hidden="true">{copy.word}</p></div>
      <div className="cw-glow" aria-hidden="true" />
      <div ref={me} className="cw-me"><img data-b="Pixel" data-name="portrait" src={src} onError={() => profile.photo && setSrc(profile.photo)} alt={tx(profile.name, lang)} width="1135" height="1085" fetchPriority="high" draggable={false} /></div>
      <div className="cw-intro">
        <p className="cw-hello" data-b="Type" data-say="writing" data-name="hello"><Typed>{copy.hello}</Typed></p>
        <h1 className="cw-name"><span data-b="Grid" data-say="typing" data-name="name"><Typed>{first}</Typed></span>{more.length > 0 && <span data-b="Type" data-say="typing" data-name="name"><Typed>{more.join(" ")}</Typed><i>.</i></span>}</h1>
        <p className="cw-role" data-b="Motion" data-say="typing" data-name="role"><Typed>{roles.map((r) => tx(r.label, lang)).join(" · ")}</Typed></p>
        <p className="cw-text" data-b="Copy" data-say="typing" data-name="intro"><Typed>{copy.text}</Typed></p>
        <a href="#projects" className="cw-btn" data-b="Ship" data-name="button">{L("View work", "काम देखें")}<ArrowUpRight size={15} /></a>
        <p className="cw-small" data-b="Lint" data-say="typing" data-name="small print"><Typed>{`${tx(profile.location, lang)} · ${copy.open}`}</Typed></p>
      </div>
      <dl className="cw-stats">{stats.map(([n, l], i) => <div key={i} data-b={["Speed", "QA", "Review"][i]} data-name="number"><dt>{l}</dt><dd>{n}</dd></div>)}</dl>
    </section>
  );
}
