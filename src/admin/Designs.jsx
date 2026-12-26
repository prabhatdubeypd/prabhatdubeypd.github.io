import { useState } from "react";
import { Check } from "lucide-react";
import { DESIGNS, designById } from "../designs/registry";
import { FIELDS as murasaki } from "../designs/murasaki/copy";
import { FIELDS as softlaunch } from "../designs/softlaunch/copy";
import { FIELDS as afterhours } from "../designs/afterhours/copy";
import { FIELDS as mainline } from "../designs/mainline/copy";
import { FIELDS as standby } from "../designs/standby/copy";
import { FIELDS as halide } from "../designs/halide/copy";
import { FIELDS as crew } from "../designs/crew/copy";
import { DAYS, designNow } from "../lib/week";
import { useContent } from "./content";
import Preview from "./Preview";
import { Panel, Seg, Switch } from "./ui";
import Week from "./Week";

const OPTIONS = { murasaki, softlaunch, afterhours, mainline, standby, halide, crew }; // designs with wording or switches of their own

export default function Designs() {
  const { draft, saved, set, tables } = useContent();
  const row = draft.site_settings[0];
  const ready = "design" in row;
  const live = designById(designNow(saved.site_settings[0])).id;
  const always = saved.site_settings[0].design || "classic";
  const week = row.design_options?.week || {};
  const chosen = row.design || "classic";
  const [look, setLook] = useState(live);
  const [side, setSide] = useState("form");
  const [atDoor, setAtDoor] = useState(false); // the preview shows the front door
  const see = (id) => { setLook(id); setAtDoor(false); };
  const door = row.design_options?.door?.on !== false;
  const today = designById(designNow(row)).id; // as it will be once saved
  const hide = row.design_options?.door?.hide || [];
  const setDoor = (v) => { set("site_settings", row.id, { design_options: { ...row.design_options, door: { ...row.design_options?.door, ...v } } }); setAtDoor(v.on !== false); };
  const fields = OPTIONS[look] || [];
  const own = row.design_options?.[look] || {};
  const put = (k, v) => set("site_settings", row.id, { design_options: { ...row.design_options, [look]: { ...own, [k]: v } } });
  return (
    <div className="nc-editor" data-side={side} style={{ gridTemplateColumns: window.innerWidth >= 900 ? "minmax(320px, 1fr) minmax(0, 1.6fr)" : undefined, gridTemplateRows: "minmax(0, 1fr)" }}>
      <div className="nc-side-form nc-scroll grid content-start gap-4">
        <div className="flex items-center gap-3"><h1>Designs</h1><div className="nc-sides ml-auto"><Seg name="View" value={side} set={setSide} options={[["form", "Edit"], ["preview", "Preview"]]} /></div></div>
        <p style={{ color: "var(--soft)" }}>Every design shows the same content and features. Pick one to look at it, then make it live, or give each day of the week its own.</p>
        {!ready && <p role="alert" style={{ color: "var(--amber)" }}>Run supabase/admin-setup.sql first: the design setting is not in the database yet.</p>}
        {ready && <Week row={row} saved={saved.site_settings[0]} set={set} onLook={see} />}
        {ready && (
          <div className="nc-panel" style={atDoor ? { outline: "1.5px solid rgba(255,90,70,.6)" } : undefined}>
            <div className="flex items-center justify-between gap-4"><b className="text-[16px]">Front door</b><Switch on={door} set={(on) => setDoor({ on })} name="Front door" /></div>
            <p className="mt-2" style={{ color: "var(--soft)" }}>{door ? "Visitors first see your designs hanging on a rope and pick one, or a random one. Switch off the ones you do not want there. The live design of the day always shows, and hangs first." : "Off: visitors go straight into the live design."}</p>
            {door && (
              <ul className="mt-4 grid gap-1" aria-label="Designs on the front door">
                {DESIGNS.map((d) => (
                  <li key={d.id} className="flex min-h-[44px] items-center gap-3">
                    <span className="flex h-7 w-9 flex-none overflow-hidden rounded-md" aria-hidden="true">{d.swatch.map((c) => <i key={c} className="flex-1" style={{ background: c }} />)}</span>
                    <span className="mr-auto">{d.name}</span>
                    {d.id === today
                      ? <span className="nc-chip" style={{ color: "var(--good)" }}><Check size={14} />Live today</span>
                      : <Switch on={!hide.includes(d.id)} set={(on) => setDoor({ hide: on ? hide.filter((x) => x !== d.id) : [...hide, d.id] })} name={`${d.name} on the front door`} />}
                  </li>
                ))}
              </ul>
            )}
            {door && <button type="button" className="nc-btn mt-4 w-full" onClick={() => { setAtDoor(true); setSide("preview"); }}>Preview the front door</button>}
          </div>
        )}
        {DESIGNS.map((d) => (
          <div key={d.id} className="nc-panel" style={look === d.id && !atDoor ? { outline: "1.5px solid rgba(255,90,70,.6)" } : undefined}>
            <button type="button" className="flex w-full items-center gap-4 text-left" onClick={() => see(d.id)}>
              <span className="flex h-12 w-16 flex-none overflow-hidden rounded-lg" aria-hidden="true">{d.swatch.map((c) => <i key={c} className="flex-1" style={{ background: c }} />)}</span>
              <span className="min-w-0"><b className="block text-[16px]">{d.name}</b><span style={{ color: "var(--soft)" }}>{d.note}</span></span>
              {live === d.id && <span className="nc-chip ml-auto" style={{ color: "var(--good)" }}><Check size={14} />Live</span>}
            </button>
            {week.on && <p className="mt-3" style={{ color: "var(--soft)" }}>{DAYS.filter(([k]) => (week.days?.[k] || chosen) === d.id).map(([, name]) => name).join(", ") || "Not used this week"}</p>}
            {!week.on && look === d.id && chosen !== d.id && <button type="button" className="nc-btn mt-4 w-full" disabled={!ready} onClick={() => set("site_settings", row.id, { design: d.id })}>Use {d.name} for the site</button>}
            {!week.on && chosen === d.id && always !== d.id && <p className="mt-3" style={{ color: "var(--amber)" }}>Save to make this design live.</p>}
          </div>
        ))}
        {ready && fields.length > 0 && (
          <Panel title={`Only in ${DESIGNS.find((d) => d.id === look).name}`}>
            <div className="grid gap-4">
              {fields.map((f) => f.bi ? (
                <label key={f.key} className="block"><span className="mb-1.5 block" style={{ color: "var(--soft)" }}>{f.label}</span>
                  <input className="nc-input" value={own[`${f.key}_en`] ?? f.value[0]} onChange={(e) => put(`${f.key}_en`, e.target.value)} />
                  <input className="nc-input mt-1.5" aria-label={`${f.label} (Hindi)`} value={own[`${f.key}_hi`] ?? f.value[1]} onChange={(e) => put(`${f.key}_hi`, e.target.value)} /></label>
              ) : <div key={f.key} className="flex items-center justify-between"><span>{f.label}</span><Switch on={own[f.key] ?? f.value} set={(v) => put(f.key, v)} name={f.label} /></div>)}
            </div>
          </Panel>
        )}
      </div>
      <div className="nc-side-preview">
        <div className="nc-sides mb-2"><Seg name="View" value={side} set={setSide} options={[["form", "Edit"], ["preview", "Preview"]]} /></div>
        <Preview key={atDoor ? "door" : "design"} path={atDoor ? "/?preview=1&door=1" : `/?preview=1&design=${look}`} tables={tables} theme={atDoor ? undefined : designById(look).theme} />
      </div>
    </div>
  );
}
