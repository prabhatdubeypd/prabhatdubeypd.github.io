import { useEffect, useRef } from "react";
import { Bot, Code2, Gamepad2, LayoutGrid, Mail, Phone, Share2 } from "lucide-react";
import { useData } from "../../context/DataContext";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { boxOf } from "../motion";
import { useCopy } from "./copy";
import Cover from "./covers";
import { mix, remap, smooth } from "./geometry";
import { delay, put, useBox, useTick } from "./hooks";
import { Lines } from "./parts";
import { fire } from "./works";

const B = { outFrom: -0.2, outTo: 0.15, riseFrom: -0.5, riseTo: 0.08, settleTo: 0.42, tilesOn: 0.02, overOn: 0.34 }; // screen heights

/** Tile places: middle x, middle y, width, as parts of the stage. Inner columns sit higher. */
function slots(W, H) {
  const list = W < 768
    ? [[0.17, 0.2, 0.28], [0.17, 0.46, 0.28], [0.17, 0.72, 0.28], [0.5, 0.13, 0.28], [0.5, 0.89, 0.28], [0.83, 0.2, 0.28], [0.83, 0.46, 0.28], [0.83, 0.72, 0.28]]
    : [[0.161, 0.21, 0.113], [0.161, 0.54, 0.113], [0.161, 0.875, 0.113], [0.313, 0.17, 0.13], [0.313, 0.54, 0.13], [0.313, 0.9, 0.13], [0.499, 0.12, 0.13], [0.499, 0.93, 0.13],
      [0.685, 0.17, 0.13], [0.685, 0.54, 0.13], [0.685, 0.9, 0.13], [0.838, 0.21, 0.113], [0.838, 0.54, 0.113], [0.838, 0.875, 0.113]];
  return list.map(([x, y, w]) => ({ x: x * W, y: y * H, w: Math.min(w * W, H * (W < 768 ? 0.17 : 0.22)) }));
}

/** A dock of shortcuts, a wide portrait that rises and narrows, and a wall of everything made or loved around it. */
export default function About({ all, onOpen }) {
  const { lang } = useSettings();
  const { profile, roles, features, t } = useData();
  const copy = useCopy();
  const track = useRef(null);
  const [stage, size] = useBox();
  const dock = useRef(null);
  const icons = useRef([]);
  const feature = useRef(null);
  const name = useRef(null);
  const tiles = useRef([]);
  const wall = useRef(null);
  const pointer = useRef([-1e4, -1e4]);
  const mem = useRef({});
  useEffect(() => {
    const move = (e) => { pointer.current = e.pointerType === "touch" ? [-1e4, -1e4] : [e.clientX, e.clientY]; };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);

  const places = slots(size.W, size.H);
  const flag = (el, key, on) => { if (el && mem.current[key] !== on) { mem.current[key] = on; el.dataset.on = on ? "1" : "0"; } };

  useTick(({ y }) => {
    const { W, H } = size;
    const v = (y - boxOf(track.current).top) / H;
    if (v < -1.4 || v > 2.4) return;
    const small = W < 768;
    const out = smooth(remap(v, B.outFrom, B.outTo));
    put(dock.current, "transform", `translate3d(0,${(-out * H * 0.3).toFixed(1)}px,0)`);
    put(dock.current, "opacity", (1 - out).toFixed(3));
    put(dock.current, "visibility", out > 0.98 ? "hidden" : "visible");
    flag(dock.current, "dock", v > -0.75);
    // icons grow around the cursor
    const near = out < 0.5 && v > -0.6;
    icons.current.forEach((el) => {
      if (!el) return;
      let s = 1;
      if (near && pointer.current[1] > 0) {
        const cx = el.offsetLeft + el.offsetWidth / 2 + el.offsetParent.offsetLeft;
        const cy = el.offsetParent.offsetTop + 30 - out * H * 0.3 - Math.min(0, v) * H;
        if (Math.abs(pointer.current[1] - cy) < 80) s = 1 + 0.45 * Math.exp(-(((pointer.current[0] - cx) / 70) ** 2));
      }
      put(el, "transform", `translate3d(0,${(-(s - 1) * 14).toFixed(1)}px,0) scale(${s.toFixed(3)})`);
    });

    const banner = { x: W / 2, y: H * 1.14, w: W * 0.94, h: H * 0.8, r: 28 };
    const tall = { x: W / 2, y: H * 0.55, w: W * (small ? 0.62 : 0.32), h: H * 0.74, r: 26 };
    const fw = small ? W * 0.5 : Math.min(W * 0.255, H * 0.46);
    const end = { x: W / 2, y: small ? H * 0.5 : H * 0.52, w: fw, h: Math.min(H * 0.53, fw * 1.25), r: 22 };
    const rise = smooth(remap(v, B.riseFrom, B.riseTo));
    const r = mix(mix(banner, tall, rise), end, smooth(remap(v, B.riseTo, B.settleTo)));
    const f = feature.current;
    put(f, "width", `${r.w.toFixed(0)}px`);
    put(f, "height", `${r.h.toFixed(0)}px`);
    put(f, "borderRadius", `${r.r.toFixed(0)}px`);
    put(f, "transform", `translate3d(${(r.x - r.w / 2).toFixed(1)}px,${(r.y - r.h / 2).toFixed(1)}px,0)`);
    put(name.current, "opacity", (1 - remap(rise, 0.55, 0.95)).toFixed(2));
    flag(f, "over", v > B.overOn);

    const drift = (v - 0.6) * H * 0.06;
    tiles.current.forEach((el, k) => {
      const s = places[k];
      if (!el || !s) return;
      const col = Math.round((s.x / W) * 10);
      put(el, "transform", `translate3d(${(s.x - s.w / 2).toFixed(1)}px,${(s.y - s.w * 0.61 + (col === 5 ? 0 : col === 3 || col === 7 ? -drift : drift)).toFixed(1)}px,0)`);
    });
    flag(wall.current, "wall", v > B.tilesOn);
  });

  const who = tx(profile.name, lang);
  const L = (en, hi) => (lang === "hi" ? hi : en);
  const shortcuts = [
    [LayoutGrid, t("projects"), fire("kg-scroll", "projects"), "coal"],
    [Code2, "Snippets", fire("kg-scroll", "snippets"), "bone"],
    features.kingGames !== false && [Gamepad2, L("Games", "गेम"), fire("open-king-games", { x: size.W / 2, y: size.H / 3 }), "lilac"],
    [Mail, t("hire"), fire("open-hire"), "fire", true],
    [Bot, L("Ask the assistant", "असिस्टेंट से पूछें"), fire("open-bot"), "sun"],
    [Phone, t("book_call"), null, "pine"],
    [Share2, t("share_site") === "share_site" ? L("Share this site", "साइट शेयर करें") : t("share_site"), fire("open-share"), "bone"],
  ].filter(Boolean);

  return (
    <section ref={track} id="about" data-scroll-offset="0" className="ah-about">
      <div ref={stage} className="ah-about-stage">
        <div ref={wall} data-on="0" className="ah-wall">
          {places.map((s, k) => {
            const p = all[k % all.length];
            return p && (
              <div key={k} ref={(el) => { tiles.current[k] = el; }} className="ah-tile-at">
                <div className="ah-pop" style={delay(Math.hypot(s.x / size.W - 0.5, s.y / size.H - 0.52) * 0.9)}>
                  <button type="button" className="ah-tile" style={{ width: s.w, height: s.w * 1.22 }} onClick={() => onOpen(p)} aria-label={tx(p.title, lang)}><Cover p={p} /><span>{tx(p.title, lang)}</span></button>
                </div>
              </div>
            );
          })}
        </div>

        <div ref={feature} data-on="0" className="ah-feature">
          <span ref={name} className="ah-feature-name" aria-hidden="true">{who.split(" ")[0]}</span>
          {profile.photo && <img src={profile.photo} alt={who} loading="lazy" decoding="async" />}
          <div className="ah-feature-by">
            <b>{who}</b>
            {roles.map((r) => <span key={r.id}>{tx(r.label, lang)}</span>)}
          </div>
        </div>

        <div ref={dock} data-on="0" className="ah-dock-at">
          <h2 className="ah-h2"><Lines lines={[copy.about_title]} /></h2>
          <div className="ah-dock">
            {shortcuts.map(([Icon, label, go, tone, big], k) => (
              <div key={k} ref={(el) => { icons.current[k] = el; }} className="ah-dock-one">
                <button type="button" className={`ah-rv is-${tone} ${big ? "is-big" : ""}`} style={delay(Math.abs(k - 3) * 0.07)} onClick={go || undefined} data-book-call={go ? undefined : ""} aria-label={label}><Icon size={big ? 24 : 18} /></button>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
