import { DESIGNS, designById } from "../designs/registry";
import { DAYS, HOME_TZ, dayKey } from "../lib/week";
import { Panel, Switch } from "./ui";

/** Which design plays on which day. The same one can be used on as many days as you like. */
export default function Week({ row, saved, set, onLook, disabled }) {
  const week = row.design_options?.week || {};
  const days = week.days || {};
  const today = dayKey(week.tz);
  const put = (patch) => set("site_settings", row.id, { design_options: { ...row.design_options, week: { ...week, ...patch } } });
  const flip = (on) => put(on
    ? { on, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || HOME_TZ, days: Object.fromEntries(DAYS.map(([k], i) => [k, days[k] || DESIGNS[i % DESIGNS.length].id])) } // starts with every design taking its turn
    : { on });
  const unsaved = JSON.stringify(week) !== JSON.stringify(saved.design_options?.week || {});
  return (
    <Panel>
      <div className="flex items-center justify-between gap-4"><b className="text-[16px]">A design for every day</b><Switch on={week.on} set={flip} name="A design for every day" /></div>
      <p className="mt-2" style={{ color: "var(--soft)" }}>{week.on ? `The site changes by itself at midnight (${week.tz || HOME_TZ}).` : "Off: visitors see the same design every day. Turn it on to plan the week."}</p>
      {week.on && (
        <div className="mt-4 grid gap-2">
          {DAYS.map(([k, name]) => {
            const d = designById(days[k] || row.design);
            return (
              <div key={k} className="nc-day" data-today={k === today || undefined}>
                <button type="button" onClick={() => onLook(d.id)} aria-label={`Preview ${d.name}`} title="Preview">{d.swatch.map((c) => <i key={c} style={{ background: c }} />)}</button>
                <label htmlFor={`day-${k}`}>{name}{k === today && <small>today</small>}</label>
                <select id={`day-${k}`} className="nc-input" disabled={disabled} value={d.id} onChange={(e) => { put({ days: { ...days, [k]: e.target.value } }); onLook(e.target.value); }}>
                  {DESIGNS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </select>
              </div>
            );
          })}
        </div>
      )}
      {unsaved && <p className="mt-3" style={{ color: "var(--amber)" }}>Save to use this on the site.</p>}
    </Panel>
  );
}
