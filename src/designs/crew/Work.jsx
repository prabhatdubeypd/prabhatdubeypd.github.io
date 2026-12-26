import { useMemo, useState } from "react";
import { ArrowUpRight, Play, Plus } from "lucide-react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { two, useCopy } from "./copy";
import { Head, Screen, Typed } from "./parts";

const FIRST = 6;
/** The description, cut into its sentences: the first leads, the others become the list. */
const sentences = (s) => (s.match(/[^.!?।]+(?:[.!?।]+(?=\s|$)|$)|\S+/g) || [s]).map((x) => x.trim()).filter(Boolean);

function Card({ p, i, onOpen }) {
  const { lang } = useSettings();
  const { categories, t } = useData();
  const L = (en, hi) => (lang === "hi" ? hi : en);
  const [lead, ...rest] = sentences(tx(p.desc, lang));
  const kind = categories.find((c) => c.id === p.categories.at(-1));
  const concept = p.categories.length === 1 && p.categories[0] === "uiux";
  const state = p.status === "live" ? L("Live", "लाइव") : p.status === "info" ? L("Off duty", "फ़ुर्सत में") : concept ? L("Concept", "कॉन्सेप्ट") : L("Built", "तैयार");
  const title = tx(p.title, lang);
  return (
    <article className="cw-card" data-b={["Grid", "Pixel", "Mobile", "Speed", "QA", "Motion"][i % 6]} data-name={`${title} card`}>
      <header><span>{two(i)}</span><p>{kind && tx(kind.name, lang)}<b data-live={p.status === "live" || undefined}>{state}</b></p></header>
      <div className="cw-card-say">
        <h3><button type="button" onClick={() => onOpen(p)}><Typed>{title}</Typed></button></h3>
        <p className="cw-lead"><Typed>{lead}</Typed></p>
        {rest.length > 0 && <ul>{rest.slice(0, 3).map((x) => <li key={x}><Typed>{x}</Typed></li>)}</ul>}
      </div>
      <div className="cw-shot" data-tall={p.device === "phone" || undefined} aria-hidden="true"><Screen p={p} i={i} /></div>
      <footer>
        {p.tags.slice(0, 5).map((x) => <span key={x}>{x}</span>)}
        <i />
        <button type="button" onClick={() => onOpen(p)}>{p.video ? <Play size={11} fill="currentColor" /> : <Plus size={12} />}{L("Watch", "देखें")}</button>
        {p.url && <a href={p.url} target="_blank" rel="noreferrer" aria-label={`${t("visit")}: ${title}`}>{L("Live", "लाइव")}<ArrowUpRight size={12} /></a>}
      </footer>
    </article>
  );
}

export default function Work({ works, live, tools, onOpen }) {
  const { lang } = useSettings();
  const { categories } = useData();
  const copy = useCopy();
  const [kind, setKind] = useState(null);
  const [all, setAll] = useState(false);
  const L = (en, hi) => (lang === "hi" ? hi : en);
  const real = useMemo(() => works.filter((p) => p.status !== "info"), [works]);
  // things people can open come first, then everything else in its own order
  const list = useMemo(() => (kind ? works.filter((p) => p.categories.includes(kind)) : [...real].sort((a, b) => (b.status === "live") - (a.status === "live"))), [kind, works, real]);
  const shown = all ? list : list.slice(0, FIRST);
  const numbers = [[live.length, L("live links", "लाइव लिंक")], [real.length, L("projects", "प्रोजेक्ट")], [tools.length, L("tools used", "टूल")]];
  return (
    <section id="projects" className="cw-part">
      <div className="cw-lead-row">
        <Head label={L("Selected work", "चुना हुआ काम")} a={copy.work} b={copy.work_2} />
        <div className="cw-lead-side">
          <p className="cw-text" data-b="Copy" data-say="typing" data-name="text"><Typed>{copy.work_text}</Typed></p>
          <dl className="cw-count">{numbers.map(([n, l], i) => <div key={l} data-b={["QA", "Speed", "Lint"][i]} data-name="number"><dt>{l}</dt><dd>{String(n).padStart(2, "0")}<i>.</i></dd></div>)}</dl>
        </div>
      </div>
      <div className="cw-kinds" data-b="Mobile" data-name="filters">
        <button type="button" aria-pressed={!kind} onClick={() => { setKind(null); setAll(false); }}>{L("All", "सभी")}</button>
        {categories.filter((c) => works.some((p) => p.categories.includes(c.id))).map((c) => <button key={c.id} type="button" aria-pressed={kind === c.id} onClick={() => { setKind(c.id); setAll(false); }}>{tx(c.name, lang)}</button>)}
      </div>
      <div className="cw-cards" key={kind || "all"}>{shown.map((p, i) => <Card key={p.id} p={p} i={i} onOpen={(x) => onOpen(x, kind || undefined)} />)}</div>
      {list.length > shown.length && <button type="button" className="cw-btn is-line cw-more" onClick={() => setAll(true)}>{L(`Build the other ${list.length - shown.length}`, `बाकी ${list.length - shown.length} भी दिखाएँ`)}<Plus size={15} /></button>}
    </section>
  );
}
