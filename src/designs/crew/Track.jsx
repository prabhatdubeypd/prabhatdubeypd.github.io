import { ArrowUpRight } from "lucide-react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { useCopy } from "./copy";
import { Head, Typed } from "./parts";

export default function Track({ works, live, onOpen }) {
  const { lang } = useSettings();
  const { timeline, categories, t } = useData();
  const copy = useCopy();
  const L = (en, hi) => (lang === "hi" ? hi : en);
  const rows = [
    ...[...timeline].sort((a, b) => (parseInt(b.year) || 0) - (parseInt(a.year) || 0)).map((x) => ({ id: x.id, title: tx(x.title, lang), sub: `${x.org} · ${x.range}`, more: tx(x.desc, lang), end: x.year })),
    ...live.slice(0, 3).map((p) => ({ id: p.id, p, title: tx(p.title, lang), sub: tx(categories.find((c) => c.id === p.categories.at(-1))?.name, lang), end: L("Live", "लाइव") })),
  ];
  return (
    <section id="story" data-at="about" className="cw-part cw-track">
      <div className="cw-track-left">
        <Head label={t("story_title")} a={copy.track} b={copy.track_2} />
        <p className="cw-huge" data-b="Speed" data-name="big number" aria-hidden="true">{works.length}<i /></p>
        <p className="cw-small" data-b="Lint" data-say="typing" data-name="caption"><Typed>{L("projects designed and built so far", "प्रोजेक्ट अब तक डिज़ाइन किए और बनाए")}</Typed></p>
      </div>
      <ol className="cw-rows">
        {rows.map((r, i) => (
          <li key={r.id} data-b={["Grid", "Copy", "Review", "QA"][i % 4]} data-say="typing" data-name="row">
            <div><h3><Typed>{r.title}</Typed></h3><p className="cw-small">{r.sub}</p>{r.more && <p className="cw-row-more"><Typed>{r.more}</Typed></p>}</div>
            {r.p ? <a href={r.p.url} target="_blank" rel="noreferrer" onClick={(e) => { if (!r.p.url) { e.preventDefault(); onOpen(r.p); } }}>{r.end}<ArrowUpRight size={18} /></a> : <b>{r.end}</b>}
          </li>
        ))}
      </ol>
    </section>
  );
}
