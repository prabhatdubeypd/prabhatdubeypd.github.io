import { useState } from "react";
import { Empty, useSize } from "./ui";
import { DEVICES, num, pct } from "./stats";

/** Visits over time: one line, crosshair and tooltip, and the same numbers as a table. */
export function Trend({ data }) {
  const [ref, { w }] = useSize();
  const [at, setAt] = useState(null);
  const [table, setTable] = useState(false);
  const H = 190;
  const base = H - 24;
  const max = Math.max(4, ...data.map((d) => d.visits));
  const step = Math.ceil(max / 4);
  const top = step * 4;
  const x = (i) => 30 + (i / Math.max(1, data.length - 1)) * Math.max(0, w - 42);
  const y = (v) => base - (v / top) * (base - 10);
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d.visits).toFixed(1)}`).join("");
  const every = Math.ceil(data.length / Math.max(2, Math.floor(w / 90)));
  const hover = at == null ? null : data[at];
  const pick = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setAt(Math.max(0, Math.min(data.length - 1, Math.round(((e.clientX - r.left - 30) / Math.max(1, w - 42)) * (data.length - 1)))));
  };
  return (
    <div>
      <div ref={ref} className="relative" style={{ height: H }}>
        {w > 0 && (
          <svg width={w} height={H} role="img" aria-label="Visits over time" onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setAt(null)} style={{ touchAction: "pan-y" }}>
            <defs><linearGradient id="nc-area" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ff3b30" stopOpacity=".26" /><stop offset="1" stopColor="#ff3b30" stopOpacity="0" /></linearGradient></defs>
            {[0, 1, 2, 3, 4].map((k) => (
              <g key={k}><line x1="30" x2={w - 12} y1={y(k * step)} y2={y(k * step)} stroke="var(--line)" /><text x="22" y={y(k * step) + 4} textAnchor="end" fontSize="11" fill="var(--faint)">{k * step}</text></g>
            ))}
            {data.map((d, i) => i % every === 0 && <text key={i} x={x(i)} y={H - 5} textAnchor={i ? "middle" : "start"} fontSize="11" fill="var(--faint)">{d.label}</text>)}
            <path d={`${line}L${x(data.length - 1)},${base}L${x(0)},${base}Z`} fill="url(#nc-area)" />
            <path d={line} fill="none" stroke="#ff3b30" strokeWidth="2" strokeLinejoin="round" />
            {hover && <><line x1={x(at)} x2={x(at)} y1="8" y2={base} stroke="var(--ink)" strokeOpacity=".4" /><circle cx={x(at)} cy={y(hover.visits)} r="5" fill="#ff3b30" stroke="#141011" strokeWidth="2" /></>}
          </svg>
        )}
        {hover && (
          <div className="nc-tip" style={{ top: 6, ...(x(at) > w / 2 ? { right: w - x(at) + 12 } : { left: x(at) + 12 }) }}>
            <div style={{ color: "var(--faint)" }}>{hover.label}</div>
            <b>{num(hover.visits)}</b> visits · <b>{num(hover.people)}</b> visitors
          </div>
        )}
      </div>
      <button type="button" className="mt-1 text-[12px] underline underline-offset-4" style={{ color: "var(--faint)" }} onClick={() => setTable((t) => !t)} aria-expanded={table}>{table ? "Hide table" : "Show as table"}</button>
      {table && (
        <div className="mt-2 max-h-56 overflow-y-auto">
          <table className="nc-table"><thead><tr><th>When</th><th>Visits</th><th>Visitors</th></tr></thead>
            <tbody>{data.map((d, i) => <tr key={i}><td>{d.label}</td><td className="mono">{d.visits}</td><td className="mono">{d.people}</td></tr>)}</tbody></table>
        </div>
      )}
    </div>
  );
}

/** Ranked bars in one colour. `onPick` makes each row a filter. */
export function Bars({ data, total, onPick, format = num }) {
  if (!data.length) return <Empty>Nothing recorded in this period yet.</Empty>;
  const max = Math.max(...data.map(([, n]) => n), 1);
  const sum = total ?? data.reduce((s, [, n]) => s + n, 0);
  const Row = onPick ? "button" : "div";
  return (
    <div>
      {data.map(([k, n]) => (
        <Row key={k} {...(onPick ? { type: "button", onClick: () => onPick(k) } : {})} className={`nc-bar ${onPick ? "nc-row" : ""}`} title={`${k}: ${format(n)}`}>
          <span className="truncate">{k}</span>
          <span className="mono">{format(n)}{format === num && <span className="ml-2 inline-block w-9 text-right" style={{ color: "var(--faint)" }}>{pct(n, sum)}</span>}</span>
          <i style={{ width: `calc((100% - 16px) * ${n / max})` }} />
        </Row>
      ))}
    </div>
  );
}

/** Phone, tablet and desktop share. The colours belong to the device and never change. */
export function DeviceSplit({ visits, onPick }) {
  const parts = DEVICES.map(([id, name]) => [id, name, visits.filter((v) => v.device === id).length]);
  if (!visits.length) return <Empty>No visits in this period yet.</Empty>;
  return (
    <div>
      <div className="flex h-3 gap-[2px] overflow-hidden rounded-[4px]" aria-hidden="true">
        {parts.map(([id, name, n]) => n > 0 && <span key={id} title={`${name}: ${n}`} style={{ flex: n, background: `var(--${id})` }} />)}
      </div>
      <div className="mt-3 grid gap-1">
        {parts.map(([id, name, n]) => (
          <button key={id} type="button" className="nc-row flex items-center gap-2.5 px-2 py-1.5" onClick={() => onPick?.(id)} disabled={!onPick}>
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: `var(--${id})` }} />{name}
            <span className="mono ml-auto">{num(n)}</span><span className="mono w-10 text-right" style={{ color: "var(--faint)" }}>{pct(n, visits.length)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
/** When people visit, in your own time zone. */
export function HourGrid({ visits }) {
  const [tip, setTip] = useState(null);
  const grid = DAYS.map(() => Array(24).fill(0));
  for (const v of visits) { const d = new Date(v.started_at); grid[(d.getDay() + 6) % 7][d.getHours()]++; }
  const max = Math.max(1, ...grid.flat());
  return (
    <div onPointerLeave={() => setTip(null)}>
      <div className="grid gap-[2px]" style={{ gridTemplateColumns: "34px repeat(24, minmax(0, 1fr))" }}>
        {grid.map((row, d) => [
          <span key={d} className="text-[11px]" style={{ color: "var(--faint)" }}>{DAYS[d]}</span>,
          ...row.map((n, h) => (
            <span key={`${d}-${h}`} className="h-5 rounded-[3px]" onPointerEnter={() => setTip(`${DAYS[d]} ${String(h).padStart(2, "0")}:00: ${n} visits`)}
              style={{ background: n ? `color-mix(in oklab, #ff5a4d ${Math.round(22 + (n / max) * 78)}%, #1b1415)` : "rgba(255,255,255,.035)" }} />
          )),
        ])}
        <span />{Array.from({ length: 24 }, (_, h) => <span key={h} className="text-[10.5px]" style={{ color: "var(--faint)" }}>{h % 6 === 0 ? h : ""}</span>)}
      </div>
      <p className="mt-2 text-[12px]" style={{ color: "var(--soft)" }}>{tip || `Darkest is none, brightest is ${max} ${max === 1 ? "visit" : "visits"} in an hour.`}</p>
    </div>
  );
}
