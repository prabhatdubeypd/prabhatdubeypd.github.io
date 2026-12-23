import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Aperture, ArrowRight } from "lucide-react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { put, useTick } from "../afterhours/hooks";
import { fire } from "../afterhours/works";
import { boxOf, useReducedMotion } from "../motion";
import { useCopy } from "./copy";
import { mountStage } from "./gl/stage";
import { clamp, createView, damp, ease, irisOf, scrollTo, wordsAt } from "./gl/view";
import { Count, Screen, Words } from "./parts";

const N = 5, HOLD_SHOT = 3.4;

/** Five subjects made of the same grains of light. The canvas stays put; the page scrolls its words over it. */
export default function Stage({ works, kinds, onOpen }) {
  const { lang } = useSettings();
  const { profile, roles, t } = useData();
  const copy = useCopy();
  const still = useReducedMotion();
  const eye = useRef(null); // what the canvas is told, see gl/view.js
  const [at, setAt] = useState(-1); // the section whose words are in focus; -1 while the page is still covered
  const [grains, setGrains] = useState(0);
  const [off, setOff] = useState(false);
  const [life, setLife] = useState(0); // a graphics card that dropped the picture gets two more chances
  const [shot, setShot] = useState(0);
  const root = useRef(null), host = useRef(null), gl = useRef(null), lens = useRef(null), rail = useRef(null), sky = useRef(null);
  const shutter = useRef({ t: 0, phase: "open", since: 0 });
  const L = (en, hi) => (lang === "hi" ? hi : en);

  // photos first: the camera looks at real screens for as long as there are any
  const shots = useMemo(() => { const photos = works.filter((p) => p.image); return photos.length > 2 ? photos : works; }, [works]);
  const p = shots[shot % Math.max(1, shots.length)];

  useEffect(() => {
    let again = 0;
    eye.current ||= createView(still);
    const s = mountStage(host.current, eye.current, { ready: setGrains, lost: () => { again = setTimeout(() => (life < 2 ? setLife(life + 1) : setOff(true)), 700); } });
    gl.current = s;
    const id = s ? 0 : setTimeout(() => setOff(true));
    return () => { clearTimeout(id); clearTimeout(again); gl.current = null; s?.stop(); };
  }, [life, still]);
  useEffect(() => {
    const move = (e) => { const v = eye.current; v.px = (e.clientX / window.innerWidth) * 2 - 1; v.py = 1 - (e.clientY / window.innerHeight) * 2; };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  const press = useCallback(() => {
    const s = shutter.current;
    if (still) { setShot((n) => n + 1); return; }
    if (s.phase === "open") { s.phase = "closing"; s.since = 0; }
  }, [still]);

  useTick(({ now, dt, y, vh, speed }) => {
    const v = eye.current, b = boxOf(root.current), one = b.height / N;
    scrollTo(v, (y - b.top) / one);
    v.speed = Math.max(damp(v.speed, 0, 3.5, dt), clamp(Math.abs(speed) / 60));
    const free = at >= 0 || !document.querySelector('[data-hl-loader="on"]');
    if (free) v.go = true;
    if (free && at !== v.at) setAt(v.at);

    // words leave with the scroll
    root.current.querySelectorAll("[data-panel]").forEach((el, i) => {
      const k = v.raw >= i - 0.001 && v.raw < i + 1 ? wordsAt(clamp(v.raw - i)) : i === 0 && v.raw < 0 ? 1 : 0;
      put(el, "opacity", k.toFixed(3));
      put(el, "transform", `translate3d(0,${((1 - k) * 24).toFixed(1)}px,0)`);
      put(el, "visibility", k < 0.004 ? "hidden" : "visible");
    });
    put(rail.current, "transform", `scaleY(${clamp(v.raw / N).toFixed(4)})`);

    // the iris: closes, changes what it is looking at, opens again
    const show = clamp((v.raw - 3.86) / 0.12) * (1 - clamp((v.raw - 4.52) / 0.2)), s = shutter.current;
    if (show > 0.02 && !still) {
      s.since += dt;
      if (s.phase === "open" && s.since > HOLD_SHOT && shots.length > 1) press();
      if (s.phase === "closing") { v.shut = ease(clamp(s.since / 0.26)); if (s.since > 0.3) { s.phase = "opening"; s.since = 0; setShot((n) => n + 1); } }
      if (s.phase === "opening") { v.shut = 1 - ease(clamp((s.since - 0.06) / 0.6)); if (s.since > 0.7) { s.phase = "open"; s.since = 0; v.shut = 0; } }
    }
    const el = lens.current;
    if (el) {
      put(el, "visibility", show > 0.02 ? "visible" : "hidden");
      if (show > 0.02) {
        // the whole photo stands in front of the opening, in its own shape; only the closing blades cover it
        const o = irisOf(v), m = el.firstElementChild, shape = (m?.naturalWidth || m?.width || 1.6) / (m?.naturalHeight || m?.height || 1) || 1.6;
        const w = Math.min(o.r * 2.04 * shape, window.innerWidth * 0.86, o.r * 4.4), h = w / shape;
        const r = Math.hypot(w, h) * 0.52 * (1 - 0.96 * v.shut) * (0.6 + 0.4 * show);
        put(el, "width", `${w.toFixed(1)}px`); put(el, "height", `${h.toFixed(1)}px`);
        put(el, "transform", `translate3d(${(o.x - w / 2).toFixed(1)}px,${(o.y - h / 2).toFixed(1)}px,0)`);
        put(el, "clipPath", `circle(${r.toFixed(1)}px)`); put(el, "opacity", show.toFixed(3));
      }
    }
    // the paper covers everything further down: nothing to draw there
    const seen = y < b.top + b.height + vh * 0.2;
    put(sky.current, "visibility", seen ? "visible" : "hidden");
    if (seen) gl.current?.draw(dt, now / 1000);
  });

  const live = (i) => ({ "data-panel": "", "data-live": at === i || undefined });
  const online = works.filter((x) => x.status === "live").length;
  const stats = [[works.length, L("projects built", "प्रोजेक्ट बनाए")], [online, L("live right now", "अभी लाइव")], [kinds.length, L("kinds of work", "तरह के काम")], [grains, L("grains of light on your screen", "रोशनी के कण आपकी स्क्रीन पर")]].filter(([n]) => n > 0);
  return (
    <>
      <div ref={sky} className="hl-sky">
        <div ref={host} className="hl-canvas" aria-hidden="true">{off && <img src="/door/halide-still.webp" alt="" />}</div>
        <div className="hl-wash" aria-hidden="true" />
        {p && <button ref={lens} type="button" className="hl-lens" onClick={() => onOpen(p)} aria-label={`${L("Open", "खोलें")} ${tx(p.title, lang)}`}><Screen key={p.id} p={p} i={shot} /></button>}
      </div>
      <div className="hl-rail" aria-hidden="true"><i ref={rail} /></div>
      <div ref={root} className="hl-stage">
        <section id="home" data-scroll-offset="0" aria-label={tx(profile.name, lang)}>
          <div className="hl-pin"><div {...live(0)}>
            <div>
              <p className="hl-hello" data-fade>{t("hello")} {tx(profile.name, lang)}</p>
              <Words as="h1" lines={[copy.hero, copy.hero_2]} />
            </div>
            <div className="hl-foot">
              <p className="hl-lede" data-fade>{copy.hero_text}</p>
              <ul className="hl-tags" data-fade>{roles.map((r) => <li key={r.id}>{tx(r.label, lang)}</li>)}</ul>
              <div className="hl-row" data-fade>
                <button type="button" className="hl-btn is-solid" onClick={fire("open-hire")}>{t("hire")}<i /></button>
                <a className="hl-btn" href="#projects">{t("see_work")}<i /></a>
              </div>
            </div>
          </div></div>
        </section>
        <section aria-label={copy.braid}>
          <div className="hl-pin"><div {...live(1)}>
            <Words lines={[copy.braid, copy.braid_2]} />
            <div className="hl-foot is-two"><p className="hl-lede" data-fade>{copy.braid_text}</p><p className="hl-lede" data-fade>{copy.braid_note}</p></div>
          </div></div>
        </section>
        <section aria-label={copy.disc}>
          <div className="hl-pin"><div {...live(2)} className="is-mid">
            <Words lines={[copy.disc, copy.disc_2]} />
            <dl className="hl-stats" data-fade>{stats.map(([n, label]) => <div key={label}><dd><Count to={n} live={at === 2} /></dd><dt>{label}</dt></div>)}</dl>
          </div></div>
        </section>
        <section aria-label={copy.globe}>
          <div className="hl-pin"><div {...live(3)} className="is-mid">
            <Words lines={[copy.globe, copy.globe_2]} />
            <div className="hl-foot is-mid"><p className="hl-lede" data-fade>{copy.globe_text}</p><p className="hl-where" data-fade>{tx(profile.location, lang)}</p></div>
          </div></div>
        </section>
        <section aria-label={copy.iris}>
          <div className="hl-pin"><div {...live(4)} className="is-mid">
            <Words lines={[copy.iris, copy.iris_2]} />
            {p && (
              <div className="hl-foot is-mid" data-fade>
                <p className="hl-shot">{tx(p.title, lang)}</p>
                <div className="hl-row">
                  <button type="button" className="hl-btn is-solid" onClick={() => onOpen(p)}>{L("Open this project", "यह प्रोजेक्ट खोलें")}<ArrowRight size={17} /></button>
                  {shots.length > 1 && <button type="button" className="hl-btn" onClick={press}><Aperture size={17} />{L("Next photo", "अगली फ़ोटो")}</button>}
                </div>
              </div>
            )}
          </div></div>
        </section>
      </div>
    </>
  );
}
