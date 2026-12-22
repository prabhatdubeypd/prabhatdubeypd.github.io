import { useEffect, useMemo, useRef, useState } from "react";
import { Eye, Plus } from "lucide-react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { boxOf } from "../motion";
import { useCopy } from "./copy";
import Cover from "./covers";
import { lerp, mix, remap, smooth } from "./geometry";
import { delay, put, useBox, useTick } from "./hooks";
import { fire } from "./works";

// scroll beats, in screen heights from the moment the stage pins
const B = { fillFrom: -0.5, fillStep: 0.022, fillLen: 0.3, riseFrom: -0.6, riseTo: 0.35, outFrom: 0.5, outTo: 0.78, cascFrom: 0.55, cascTo: 1, gridFrom: 1.2, gridTo: 1.62, panelOn: 1.32 };
const CELLS = [3, -1, 5, 4, 2, 1, 0]; // where each card of the deck lands; -1 is the card with words, which leaves
const N = CELLS.length;
const RATIO = 1.2;

function places(W, H) {
  const m = W < 768;
  const stackW = m ? W * 0.42 : Math.min(W * 0.19, (H * 0.4) / RATIO);
  const cascW = m ? W * 0.34 : Math.min(W * 0.155, H * 0.27);
  const gridW = m ? Math.min(W * 0.27, H * 0.15) : Math.min(W * 0.125, H * 0.215);
  const cols = m ? [0.2, 0.5, 0.8] : [0.565, 0.718, 0.871];
  const rows = m ? [0.62, 0.825] : [0.44, 0.725];
  return {
    base: Math.ceil(Math.max(stackW, gridW) * 1.04), gridW,
    from: { x: W * 0.5, y: H * 1.2, w: stackW * 0.45, rz: -24, o: 1 },
    stack: (k) => { const b = N - 1 - k; return { x: W * (m ? 0.5 : 0.52) - b * W * 0.012, y: H * (m ? 0.3 : 0.37) - b * H * 0.012, w: stackW, rz: 11 - b * 4, o: 1 }; },
    cascade: (k) => (m ? { x: W * 0.17 + k * W * 0.11, y: H * 0.22 + k * H * 0.085, w: cascW, rz: 0, o: 1 } : { x: W * 0.132 + k * W * 0.123, y: H * 0.276 + k * H * 0.088, w: cascW, rz: 0, o: 1 }),
    grid: (c) => (c < 0 ? { x: W * cols[0], y: H * rows[0], w: gridW * 0.6, rz: -6, o: 0 } : { x: W * cols[c % 3], y: H * rows[(c / 3) | 0], w: gridW, rz: 0, o: 1 }),
  };
}

/** "a *loud* word and # a picture" becomes pieces, each knowing what it is. */
const pieces = (text) => {
  let loud = false;
  return text.split(/(\*)/).flatMap((part) => {
    if (part === "*") { loud = !loud; return []; }
    return part.split(/\s+/).filter(Boolean).map((w) => ({ w, kind: w === "#" ? "pic" : loud ? "loud" : "" }));
  });
};

const Face = ({ p, next }) => (p ? <Cover p={p} /> : <span className="ah-empty"><Plus size={26} />{next}</span>);

/** A sentence fills in, a stack of cards rises over it, opens down the page, and hangs itself up in a folder with tabs. */
export default function Vision({ kinds, photos, onOpen, onCategory }) {
  const { lang } = useSettings();
  const { t } = useData();
  const copy = useCopy();
  const track = useRef(null);
  const [stage, size] = useBox();
  const text = useRef(null);
  const words = useRef([]);
  const cards = useRef([]);
  const [tab, setTab] = useState(0);
  const mem = useRef({ hov: new Float32Array(N), formed: false, panel: false, hit: -1 });
  const pointer = useRef([-1e4, -1e4]);

  // two tabs: the two most particular kinds of work (design is part of everything)
  const tabs = useMemo(() => [...kinds].sort((a, b) => a.works.length - b.works.length).slice(0, 2), [kinds]);
  const hung = useMemo(() => tabs.map((c) => [...c.works].sort((a, b) => !!b.image - !!a.image)), [tabs]);
  const cellOf = (which, c) => hung[which]?.[c] || null;
  const list = useMemo(() => pieces(copy.statement), [copy.statement]);
  const spots = useMemo(() => places(size.W, size.H), [size]);

  useEffect(() => {
    const move = (e) => { pointer.current = e.pointerType === "touch" ? [-1e4, -1e4] : [e.clientX, e.clientY]; };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);
  const hitAt = (x, y) => CELLS.findIndex((c) => { if (c < 0) return false; const p = spots.grid(c); return Math.abs(x - p.x) < p.w / 2 && Math.abs(y - p.y) < (p.w * RATIO) / 2; });
  const click = (e) => {
    if (!mem.current.formed || e.target.closest("button, a")) return;
    const k = hitAt(e.clientX, e.clientY);
    if (k < 0) return;
    const p = cellOf(tab, CELLS[k]);
    if (p) onOpen(p, tabs[tab].id); else fire("open-hire", { topic: tabs[tab]?.name.en })();
  };

  useTick(({ now, dt, y }) => {
    const { H } = size;
    const v = (y - boxOf(track.current).top) / H;
    if (v < -1.3 || v > 3.2) return;
    const M = mem.current;
    words.current.forEach((el, j) => {
      const from = B.fillFrom + j * B.fillStep;
      put(el, "opacity", (0.16 + 0.84 * (Math.round(remap(v, from, from + B.fillLen) * 50) / 50)).toFixed(2));
    });
    const out = smooth(remap(v, B.outFrom, B.outTo));
    put(text.current, "opacity", (1 - out).toFixed(3));
    put(text.current, "transform", `translate3d(0,${(-out * H * 0.06).toFixed(1)}px,0)`);

    M.formed = v > B.gridTo + 0.12 && v < 2.6;
    const hit = M.formed ? hitAt(...pointer.current) : -1;
    if (hit !== M.hit) { M.hit = hit; put(stage.current, "cursor", hit >= 0 ? "pointer" : ""); }
    const rise = smooth(remap(v, B.riseFrom, B.riseTo));
    for (let k = 0; k < N; k++) {
      const c = CELLS[k], late = Math.max(0, c) * 0.025;
      M.hov[k] += ((k === hit ? 1 : 0) - M.hov[k]) * (1 - Math.exp(-dt * 11));
      const casc = smooth(remap(v, B.cascFrom + k * 0.02, B.cascTo + k * 0.02));
      let p = mix(spots.from, spots.stack(k), rise);
      const idle = (1 - casc) * rise;
      p.rz += Math.sin(now * 0.0011 + k * 1.3) * 1.4 * idle;
      p.y += Math.sin(now * 0.0009 + k) * H * 0.006 * idle;
      p = mix(mix(p, spots.cascade(k), casc), spots.grid(c), smooth(remap(v, B.gridFrom + late, B.gridTo + late)));
      const h = M.hov[k], base = spots.base;
      put(cards.current[k], "transform", `translate3d(${(p.x - base / 2).toFixed(2)}px,${(p.y - h * p.w * 0.06 - (base * RATIO) / 2).toFixed(2)}px,0) rotate(${p.rz.toFixed(3)}deg) scale(${((p.w * lerp(1, 1.04, h)) / base).toFixed(4)})`);
      put(cards.current[k], "opacity", p.o.toFixed(3));
      put(cards.current[k], "zIndex", String(h > 0.3 ? 50 : 10 + k));
    }
    const on = v > B.panelOn - (M.panel ? 0.08 : 0);
    if (on !== M.panel) { M.panel = on; stage.current.setAttribute("data-on", on ? "1" : "0"); }
  });

  const kind = tabs[tab];
  return (
    <section ref={track} className="ah-vision">
      <div ref={stage} data-on="0" className="ah-vision-stage" onClick={click}>
        <div ref={text} className="ah-say">
          <p className="sr-only">{copy.statement.replace(/[*#]/g, "")}</p>
          <p aria-hidden="true">
            {list.map(({ w, kind: k }, j) => (
              <span key={j}>
                <span ref={(el) => { if (el) words.current[j] = el; }} className={k === "pic" ? "ah-chip-pic" : k && "is-loud"} style={{ opacity: 0.16 }}>
                  {k === "pic" ? photos.length > 0 && <Cover crop p={photos[list.slice(0, j).filter((x) => x.kind === "pic").length % photos.length]} /> : w}
                </span>{" "}
              </span>
            ))}
          </p>
        </div>

        {kind && (
          <div className="ah-folder-at">
            <div className="ah-folder-text">
              <h2 key={kind.id} className="ah-h2 ah-swap">{tx(kind.name, lang)}</h2>
              <p className="ah-rv" style={delay(0.2)}>{tx(kind.answer, lang) || tx(kind.desc, lang)}</p>
              <ul className="ah-rv" style={delay(0.3)}>{(tx(kind.facts, lang) || []).slice(0, 4).map((f) => <li key={f}>{f}</li>)}</ul>
              <div className="ah-row ah-rv" style={delay(0.4)}><button type="button" className="ah-pill is-ghost ah-when" onClick={() => onCategory(kind.id)}><Eye size={15} />{t("see_work")}</button></div>
            </div>
            <div className="ah-folder ah-pop">
              <div className="ah-tabs" role="group" aria-label={t("projects")}>
                {tabs.map((c, i) => <button key={c.id} type="button" className="ah-when" aria-pressed={tab === i} onClick={() => setTab(i)}>{tx(c.name, lang)}<small>{c.works.length}</small></button>)}
              </div>
            </div>
          </div>
        )}

        <div className="ah-deck" aria-hidden="true">
          {CELLS.map((c, k) => (
            <div key={k} ref={(el) => { cards.current[k] = el; }} className="ah-card" style={{ width: spots.base, height: spots.base * RATIO, opacity: 0 }}>
              <div className="ah-card-shadow" />
              {c < 0 ? (
                <div className="ah-face is-words" style={{ fontSize: spots.base * 0.082 }}><b>{copy.desk_1} {copy.desk_2} {copy.desk_3}</b><Eye size={spots.base * 0.13} /></div>
              ) : (
                <div className="ah-face">
                  {[0, 1].map((w) => (
                    <div key={w} className="ah-turn" style={{ opacity: tab === w ? 1 : 0, transitionDelay: `${c * 60}ms` }}>
                      <Face p={cellOf(w, c)} next={copy.next} />
                      {cellOf(w, c) && !cellOf(w, c).image && <span className="ah-plate" style={{ fontSize: spots.base * 0.062 }}>{tx(cellOf(w, c).title, lang)}</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
