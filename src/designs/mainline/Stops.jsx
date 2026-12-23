import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { useReveal } from "../afterhours/hooks";
import { useCopy } from "./copy";
import { Screen, Words } from "./parts";
import { PAINTS } from "./worlds";

/** A name on split flaps. Hindi letters join up, so Hindi names turn over as one flap per word. */
const Flaps = ({ text, row }) => (
  <span className="ml-flaps" aria-hidden="true">
    {(/[ऀ-ॿ]/.test(text) ? text.split(/(?= )/) : [...text]).map((c, i) => <i key={i} style={{ "--d": `${row * 45 + i * 22}ms` }}>{c}</i>)}
  </span>
);

/** The departures board: everything on the line, by category. */
export default function Stops({ all, lines, onOpen }) {
  const { lang } = useSettings();
  const { t } = useData();
  const copy = useCopy();
  const root = useReveal(0.1);
  const [line, setLine] = useState(null);
  const [near, setNear] = useState(null);
  const L = (en, hi) => (lang === "hi" ? hi : en);
  const rows = line ? lines.find((c) => c.id === line).works : all;
  const shown = rows.find((p) => p.id === near) || rows.find((p) => p.image) || rows[0];
  return (
    <section ref={root} id="projects" data-scroll-offset="90" className="ml-stops">
      <div className="ml-stops-head">
        <h2 className="ml-h2"><Words>{copy.board}</Words></h2>
        <div className="ml-lines" role="group" aria-label={t("projects")}>
          <button type="button" aria-pressed={!line} onClick={() => setLine(null)}>{L("All lines", "सभी लाइनें")}</button>
          {lines.map((c) => <button key={c.id} type="button" aria-pressed={line === c.id} onClick={() => setLine(c.id)}><i style={{ background: PAINTS[c.no % 6].bg }} />{tx(c.name, lang)}</button>)}
        </div>
      </div>
      <div className="ml-stops-body">
        <ol key={`${line}${lang}`} className="ml-rows">
          {rows.map((p, r) => {
            const made = p.platforms.length ? p.platforms.join(", ") : p.tags.slice(0, 2).join(", ");
            return (
              <li key={p.id}>
                <button type="button" onClick={() => onOpen(p, line)} onPointerEnter={() => setNear(p.id)} onFocus={() => setNear(p.id)} aria-label={`${tx(p.title, lang)}${p.status === "live" ? `, ${L("live", "लाइव")}` : ""}`} aria-current={shown === p || undefined}>
                  <span className="ml-row-lines">{lines.filter((c) => p.categories.includes(c.id)).map((c) => <i key={c.id} style={{ background: PAINTS[c.no % 6].bg }} />)}</span>
                  <Flaps text={tx(p.title, lang)} row={r} />
                  <span className="ml-row-made">{made}</span>
                  <span className={`ml-row-state is-${p.status}`}>{p.status === "live" ? L("Live", "लाइव") : p.status === "info" ? L("Off duty", "फ़ुर्सत में") : L("Built", "तैयार")}</span>
                  <ArrowRight size={20} />
                </button>
              </li>
            );
          })}
        </ol>
        {shown && <button type="button" key={shown.id} tabIndex={-1} aria-hidden="true" className={`ml-peek ${shown.device === "phone" ? "is-tall" : ""}`} onClick={() => onOpen(shown, line)}><Screen p={shown} i={all.indexOf(shown)} /></button>}
      </div>
    </section>
  );
}
