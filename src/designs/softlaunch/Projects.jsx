import { productsFirst } from "../../lib/order";
import { useMemo, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { useReveals } from "../motion";
import { useCopy } from "./copy";
import Screen, { Letter } from "./Media";

const TONES = ["#f1a7b9", "#f2c230", "#9fd8c3", "#8fb8e8"];
const hasMedia = (p) => !!(p.video || p.image);

/** Pairs a tall phone with a wide window on every row, swapping sides, so the rows always close flush. */
function arrange(list) {
  const phones = list.filter((p) => p.device === "phone");
  const wides = list.filter((p) => p.device !== "phone");
  const out = [];
  for (let flip = false; phones.length || wides.length; flip = !flip) {
    if (phones.length && wides.length) {
      const pair = [[phones.shift(), "s"], [wides.shift(), "l"]];
      out.push(...(flip ? pair.reverse() : pair));
    } else if (wides.length) out.push(...(wides.length > 1 ? wides.splice(0, 2).map((p) => [p, "m"]) : [[wides.shift(), "xl"]]));
    else { const n = phones.length >= 3 ? 3 : phones.length; out.push(...phones.splice(0, n).map((p) => [p, ["xl", "m", "s"][n - 1]])); }
  }
  return out;
}

export default function Projects({ onOpen }) {
  const ref = useReveals();
  const { lang } = useSettings();
  const { categories, projects, t } = useData();
  const copy = useCopy();
  const [filter, setFilter] = useState("all");
  const current = categories.find((c) => c.id === filter);
  const list = useMemo(() => (filter === "all" ? productsFirst(projects) : projects)
    .filter((p) => filter === "all" || p.categories.includes(filter))
    .sort((a, b) => (a.status === "info") - (b.status === "info")), [projects, filter]); // work first, hobbies after
  const shown = useMemo(() => arrange(list.filter(hasMedia)), [list]);
  const doors = list.filter((p) => !hasMedia(p));
  // a project opened from "all" opens inside its own most specific category
  const open = (p) => onOpen(current?.id ?? p.categories.at(-1), p.id);
  const all = lang === "hi" ? "सभी" : "All";

  return (
    <section ref={ref} id="projects" data-scroll-offset="0" className="sl-work">
      <header className="sl-work-head">
        <h2 data-ink className="sl-big">{copy.work_title}</h2>
        <div className="sl-chips" role="group" aria-label={t("projects")}>
          {[{ id: "all" }, ...categories].map((c, i) => (
            <button key={c.id} type="button" aria-pressed={filter === c.id} onClick={() => setFilter(c.id)}>
              {i > 0 && <i style={{ background: TONES[(i - 1) % TONES.length] }} />}
              {i ? tx(c.name, lang) : all}
              <span>{i ? projects.filter((p) => p.categories.includes(c.id)).length : projects.length}</span>
            </button>
          ))}
        </div>
        {current && <p className="sl-lead">{tx(current.desc, lang)}</p>}
      </header>

      <div className="sl-grid">
        {shown.map(([p, size], i) => {
          const title = tx(p.title, lang);
          return (
            <article key={p.id} data-ink className={`sl-card is-${size}`}>
              <button type="button" className="sl-tile" style={{ "--tone": TONES[i % TONES.length] }} onClick={() => open(p)} aria-label={`${t("projects")}: ${title}`}>
                <Screen p={p} title={title} tone={TONES[(i + 1) % TONES.length]} />
              </button>
              <div className="sl-cap">
                <div>
                  <h3>{title}</h3>
                  <p>{tx(p.desc, lang)}</p>
                </div>
                <p className="sl-mono">{[p.status === "live" && t("live"), ...p.platforms, ...p.tags].filter(Boolean).slice(0, 4).join(" / ")}</p>
                {p.url && <a className="sl-link" href={p.url} target="_blank" rel="noreferrer">{t("visit")}<ArrowUpRight size={15} /></a>}
              </div>
            </article>
          );
        })}
      </div>

      {doors.length > 0 && (
        <div className="sl-doors">
          {shown.length > 0 && <h3 data-ink className="sl-title">{copy.doors_title}</h3>}
          <div className="sl-doors-row">
            {doors.map((p, i) => {
              const title = tx(p.title, lang);
              return (
                <button key={p.id} data-ink type="button" className="sl-machine" onClick={() => open(p)} style={{ "--d": `${(i % 5) * 70}ms` }}>
                  <span className="sl-machine-front" aria-hidden="true">
                    <span className="sl-panel"><i /><i /><i /><b /></span>
                    <Letter tone={TONES[i % TONES.length]} title={title} />
                  </span>
                  <strong>{title}</strong>
                  <span>{tx(p.desc, lang)}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
