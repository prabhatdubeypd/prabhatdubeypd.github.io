import { useCallback, useEffect, useRef, useState } from "react";
import { useSettings } from "../../context/SettingsContext";
import { useReducedMotion } from "../motion";
import { useCopy } from "./copy";
import { buildScene } from "./gl/build";
import { Screen } from "./parts";
import useStage from "./useStage";
import { PAINTS } from "./worlds";

export default function Build({ project }) {
  const { theme } = useSettings();
  const copy = useCopy();
  const still = useReducedMotion();
  const night = theme === "dark";
  const [step, setStep] = useState(0);
  const ctl = useRef({ night, still });
  useEffect(() => { Object.assign(ctl.current, { night, still }); }, [night, still]);
  const make = useCallback((stage) => buildScene(stage, { project, paint: PAINTS[1], ctl: ctl.current, onStep: setStep }), [project]);
  const { track, stage, off } = useStage(make);
  const at = off ? 5 : step;
  const steps = [1, 2, 3, 4, 5, 6].map((i) => { const [name, ...rest] = copy[`step_${i}`].split("|"); return [name.trim(), rest.join("|").trim()]; });
  return (
    <section ref={track} id="build" data-scroll-offset="0" className={`ml-build ${off ? "is-off" : ""}`}>
      <div ref={stage} className="ml-stage">
        {off && <div className="ml-flat"><Screen p={project} i={1} /></div>}
        <div className="ml-build-text">
          <h2 className="ml-h2">{copy.build}</h2>
          <ol style={{ "--at": at }}>
            {steps.map(([name, text], i) => (
              <li key={i} data-state={i < at ? "past" : i === at ? "now" : "next"}>
                <i aria-hidden="true" /><h3>{name}</h3><div><p>{text}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
