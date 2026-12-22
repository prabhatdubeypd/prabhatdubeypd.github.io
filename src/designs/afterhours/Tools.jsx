import { useRef } from "react";
import { useSettings } from "../../context/SettingsContext";
import { boxOf, useReducedMotion } from "../motion";
import { useCopy } from "./copy";
import { delay, put, useReveal, useTick } from "./hooks";
import { Lines } from "./parts";

const JITTER = [0, 0.5, -0.3, 0.8, -0.6, 0.2, 0.9, -0.2, 0.4, -0.8, 0.6, -0.4, 0.1, 0.7, -0.5, 0.3];
const PER_ROW = 16;
const TONES = ["fire", "bone", "lilac", "coal", "sun", "pine"];
const short = (name) => (/^[A-Z]{2,4}$/.test(name) ? name : name.replace(/[^A-Za-z ]/g, "").split(" ").map((w, i, a) => (a.length > 1 ? w[0] : w.slice(0, 2))).join("").slice(0, 2));

/** Two rows of tool tiles riding a wave in opposite directions, faster while the page scrolls. */
export default function Tools({ tools }) {
  const { lang } = useSettings();
  const copy = useCopy();
  const box = useRef(null);
  const reveal = useReveal(0.2);
  const rows = useRef([[], []]);
  const off = useRef([0, 0]);
  const still = useReducedMotion();
  const half = Math.ceil(tools.length / 2);

  useTick(({ dt, y, vh, speed }) => {
    const b = boxOf(box.current);
    if (y + vh < b.top - 100 || y > b.top + b.height + 100) return;
    const W = window.innerWidth;
    const tile = Math.max(68, Math.min(W * 0.075, 118));
    if (box.current.dataset.tile !== String(tile)) { box.current.dataset.tile = tile; box.current.style.setProperty("--tile", `${tile}px`); }
    const span = Math.max(tile * 1.42, (W + tile * 1.5) / PER_ROW);
    const total = PER_ROW * span;
    const amp = Math.min(vh * 0.045, tile * 0.45);
    rows.current.forEach((els, r) => {
      if (!still) off.current[r] += (30 + Math.min(360, Math.abs(speed) * 3)) * (r ? 0.8 : 1) * dt;
      els.forEach((el, i) => {
        const x = ((((i * span + (r ? 1 : -1) * off.current[r]) % total) + total) % total) - span;
        put(el, "transform", `translate3d(${x.toFixed(1)}px,${(Math.sin((x / W) * Math.PI * 1.6 + (r ? 2.2 : 0.4)) * amp + JITTER[i] * tile * 0.28).toFixed(1)}px,0)`);
      });
    });
  });

  if (!tools.length) return null;
  return (
    <section ref={box} className="ah-tools">
      <div ref={reveal} className="ah-tools-in">
        {[0, 1].map((r) => {
          const mine = r ? tools.slice(half) : tools.slice(0, half);
          const set = mine.length ? mine : tools;
          return (
            <div key={r} className="ah-tools-row" aria-hidden="true">
              {Array.from({ length: PER_ROW }, (_, i) => {
                const tool = set[i % set.length];
                return (
                  <div key={i} ref={(el) => { if (el) rows.current[r][i] = el; }} className="ah-tool-at">
                    <div className="ah-pop" style={delay(0.02 * ((i * 7) % PER_ROW))}>
                      <div className={`ah-tool is-${TONES[(i + r * 2) % TONES.length]}`}><b>{short(tool.name)}</b><span>{tool.name}</span></div>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
        <div className="ah-tools-say">
          <h2 className="ah-h2"><Lines lines={[copy.tools_title]} d0={0.2} /></h2>
          <p className="ah-lede ah-rv" style={delay(0.6)}>{tools.map((x) => x.name).slice(0, 9).join(lang === "hi" ? " · " : ", ")}</p>
        </div>
      </div>
    </section>
  );
}
