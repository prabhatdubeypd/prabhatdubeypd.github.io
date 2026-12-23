import { useEffect, useRef } from "react";
import { useSettings } from "../../context/SettingsContext";
import { tx } from "../../lib/i18n";
import { put } from "../afterhours/hooks";
import { two } from "./looks";
import { slotOf } from "./gl/layout";

/** Everybody's tag on one cord. The cord runs with the queue and the tags swing with its speed. */
export default function Tags({ q, list, front }) {
  const { lang } = useSettings();
  const root = useRef(null);
  useEffect(() => {
    const items = [...root.current.children], n = items.length;
    let turn = 0, speed = 0;
    const draw = (dt) => {
      speed += ((-q.rvel * 9 - turn) * 70 - speed * 5) * dt;
      turn = Math.max(-34, Math.min(34, turn + speed * dt));
      items.forEach((el, i) => {
        const s = slotOf(i, q.rp, n), a = Math.min(1, Math.max(0, s + 1)) * Math.min(1, Math.max(0, n - 1.6 - s));
        put(el, "transform", `translate3d(${(s * 104).toFixed(1)}px,0,0) rotate(${(q.still ? 0 : turn * (0.8 + (i % 3) * 0.16) + (i % 2 ? 1.6 : -1.6)).toFixed(2)}deg)`);
        put(el, "opacity", a.toFixed(2));
        put(el, "visibility", a < 0.02 || s > 6 ? "hidden" : "visible");
      });
    };
    q.draws.add(draw);
    return () => { q.draws.delete(draw); };
  }, [q, list]);
  return (
    <div className="sb-tags" data-ui>
      <div ref={root}>
        {list.map((p, i) => (
          <button key={p.id} type="button" className="sb-tag" aria-current={i === front} aria-label={tx(p.title, lang)} onClick={() => { if (q.ui.mode === "detail") q.open(i); else if (q.ui.mode === "roll" || i === front) q.open(i); else q.call(i); }}>
            <b>{two(i)}</b><span>{tx(p.title, lang)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
