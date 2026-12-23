import { useEffect, useImperativeHandle, useLayoutEffect, useRef } from "react";
import "./swing.css";

/** The part of the page to the left of the rope, as a clip-path. */
function leftOf(P, th, W, H) {
  const at = ([x, y]) => (x - P.x) * Math.cos(th) - (y - P.y) * Math.sin(th);
  const corners = [[-4, -4], [W + 4, -4], [W + 4, H + 4], [-4, H + 4]], out = [];
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % 4], [fa, fb] = [at(a), at(b)];
    if (fa <= 0) out.push(a);
    if (fa <= 0 !== fb <= 0) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  });
  return out.length < 3 ? "polygon(0 0, 0 0, 0 0)" : `polygon(${out.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(", ")})`;
}

/** Two pages on top of each other, with something real hanging on a rope between them: `right` shows to
    the right of the rope, `left` to its left. Grab it, throw it, or let it swing.
    ref: show(kind, info, swap), tell(info), sweep(done), prepare(kinds), sync(). `words` finds the text the rope has to pass. */
export default function Swing({ ref, left, right, first, info, rest, words = "[data-words]", others, children, className = "", style }) {
  const root = useRef(null), host = useRef(null), side = useRef(null), stage = useRef(null), line = useRef(null);
  const start = useRef({ first, info, others });
  const queue = useRef([]);
  const run = (fn) => (stage.current ? fn(stage.current) : queue.current.push(fn));

  const measure = () => {
    const box = root.current?.getBoundingClientRect();
    if (!box) return;
    const all = [...root.current.querySelectorAll(words)].map((e) => e.getBoundingClientRect()).filter((r) => r.width);
    if (all.length) stage.current?.setBoxes({ left: Math.min(...all.map((r) => r.left)) - box.left, right: Math.max(...all.map((r) => r.right)) - box.left, top: Math.min(...all.map((r) => r.top)) - box.top });
  };
  useImperativeHandle(ref, () => ({
    show: (kind, more, swap) => run((s) => s.show(kind, more, swap)),
    tell: (more) => run((s) => s.tell(more)),
    sweep: (done) => (stage.current ? stage.current.sweep(done) : done()),
    sync: measure,
  }));

  useEffect(() => {
    let off = false, own = null;
    import("./stage").then(({ default: Stage }) => {
      if (off) return;
      own = new Stage(host.current, (sim, W, H) => {
        if (side.current) side.current.style.clipPath = leftOf(sim.P, sim.theta, W, H);
        if ((!own?.gl || !line.current?.hidden) && line.current) line.current.style.transform = `translate(${sim.P.x}px, ${sim.P.y}px) rotate(${-sim.theta}rad)`;
      });
      if (!own.gl) line.current.hidden = false;
      // the graphics card can drop out for a moment: a plain line holds the place until three.js has it back
      const lost = (on) => () => { if (line.current && own.gl) line.current.hidden = !on; };
      own.canvas.addEventListener("webglcontextlost", lost(true));
      own.canvas.addEventListener("webglcontextrestored", lost(false));
      stage.current = own;
      own.setRest(!!root.current.dataset.rest);
      measure();
      const { first: kind, info: more, others: list } = start.current;
      own.show(kind, more);
      queue.current.splice(0).forEach((fn) => fn(own));
      setTimeout(() => !off && list && own.prepare(list), 1800);
    });
    const el = root.current;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    // a finger on the object holds it; anywhere else it scrolls the page as usual
    const touch = (e) => {
      const r = el.getBoundingClientRect(), f = e.touches[0];
      if (!e.target.closest("[data-ui]") && own?.hit(f.clientX - r.left, f.clientY - r.top)) e.preventDefault();
    };
    el.addEventListener("touchstart", touch, { passive: false });
    document.fonts?.ready.then(() => !off && measure());
    return () => { off = true; ro.disconnect(); el.removeEventListener("touchstart", touch); own?.dispose(); stage.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { stage.current?.setRest(rest); measure(); }, [rest]); // eslint-disable-line react-hooks/exhaustive-deps

  /* grab, throw, knock */
  const hand = useRef({ id: null, x: 0, y: 0, t: 0 });
  const at = (e) => { const r = root.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const busy = (e) => e.target.closest("[data-ui]");
  const down = (e) => {
    if (busy(e) || !stage.current?.grab(...at(e))) return;
    hand.current.id = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    root.current.dataset.hand = "closed";
    e.preventDefault();
  };
  const move = (e) => {
    const s = stage.current, h = hand.current, [x, y] = at(e);
    if (!s) return;
    if (h.id === e.pointerId) { s.move(x, y); return; }
    if (h.id !== null || busy(e)) return;
    const dt = Math.max(1, e.timeStamp - h.t) / 1000;
    if (e.pointerType === "mouse" && dt < 0.1) s.brush(x, y, (x - h.x) / dt, (y - h.y) / dt);
    root.current.dataset.hand = s.hit(x, y) ? "open" : "";
    Object.assign(h, { x, y, t: e.timeStamp });
  };
  const up = (e) => { if (hand.current.id === e.pointerId) { stage.current?.drop(); hand.current.id = null; root.current.dataset.hand = ""; } };

  return (
    <div ref={root} className={`sw ${className}`} style={style} data-rest={rest || undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div className="sw-side">{right}</div>
      <div className="sw-side" ref={side} style={{ clipPath: "polygon(0 0, 0 0, 0 0)" }}>{left}</div>
      <div className="sw-stage" ref={host} aria-hidden="true"><i className="sw-line" ref={line} hidden /></div>
      {children}
    </div>
  );
}

/** Words whose letters rise one after another. Hindi moves word by word: its letters join up and cannot be split. */
export function Rise({ text, whole }) {
  let n = 0;
  return text.split(/\s+/).filter(Boolean).map((w, i) => (
    <span key={`${i}${w}`}>{i > 0 && " "}<span className="sw-w">{(whole ? [w] : [...w]).map((c, j) => <span key={j} className="sw-c" style={{ "--i": n++ }}>{c}</span>)}</span></span>
  ));
}
