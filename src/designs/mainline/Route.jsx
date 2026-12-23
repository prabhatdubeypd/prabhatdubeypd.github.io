import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { useReducedMotion } from "../motion";
import { routeScene } from "./gl/route";
import useStage from "./useStage";

/** The story, oldest year first, told from the train. */
export default function Route() {
  const { lang, theme } = useSettings();
  const { timeline, t } = useData();
  const still = useReducedMotion();
  const night = theme === "dark";
  const [at, setAt] = useState(0);
  const years = useMemo(() => [...timeline].sort((a, b) => (parseInt(a.year) || 0) - (parseInt(b.year) || 0)), [timeline]);
  const ctl = useRef({ night, still });
  useEffect(() => { Object.assign(ctl.current, { night, still }); }, [night, still]);
  const make = useCallback((stage) => routeScene(stage, { years: years.map((y) => y.year), ctl: ctl.current, onStop: setAt }), [years]);
  const { track, stage, off } = useStage(make);
  return (
    <section ref={track} id="story" data-scroll-offset="0" className={`ml-route ${off ? "is-off" : ""}`} style={{ "--n": years.length + 1 }}>
      <div ref={stage} className="ml-stage">
        <div className="ml-route-text">
          <h2 className="ml-h2">{t("story_title")}</h2>
          <ol>
            {years.map((it, i) => (
              <li key={it.id} data-state={off || i === at ? "now" : i < at ? "past" : "next"}>
                <b>{it.year}</b>
                <div>
                  <h3>{tx(it.title, lang)}</h3>
                  <p className="ml-where">{it.org}, {it.range}</p>
                  {tx(it.desc, lang).split(/\n+/).map((l) => l.replace(/^\s*[-–•]\s*/, "").trim()).filter(Boolean).map((l) => <p key={l}>{l}</p>)}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
