import { useEffect, useState } from "react";
import { soonNow } from "../lib/backSoon";
import { WORDS } from "../designs/soon/copy";
import { useContent } from "./content";
import Preview from "./Preview";
import { Panel, Seg, Switch } from "./ui";

// a date field works in this computer's own time; the database keeps one exact moment for everybody
const toField = (iso) => { if (!iso) return ""; const d = new Date(iso); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };
const toIso = (v) => (v ? new Date(v).toISOString() : null);
const QUICK = [[30, "30 min"], [60, "1 hour"], [180, "3 hours"], [1440, "1 day"]];

export default function Soon() {
  const { draft, saved, set, tables } = useContent();
  const row = draft.site_settings[0];
  const m = row.design_options?.maintenance || {};
  const [now, setNow] = useState(() => Date.now());
  const [side, setSide] = useState("form");
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 5000); return () => clearInterval(id); }, []);
  const put = (patch) => set("site_settings", row.id, { design_options: { ...row.design_options, maintenance: { ...m, ...patch } } });
  const live = soonNow(saved.site_settings[0].design_options?.maintenance || {}, now);
  const start = m.from && Date.parse(m.from) > now ? Date.parse(m.from) : now;
  const problem = m.on && m.until && Date.parse(m.until) <= start && "The end is already over or before the start. Pick a later time.";
  const text = (key, name, long) => {
    const Tag = long ? "textarea" : "input";
    return (
      <label className="block"><span className="mb-1.5 block" style={{ color: "var(--soft)" }}>{name}</span>
        <Tag className="nc-input" placeholder={WORDS.en[key]} value={m[`${key}_en`] || ""} onChange={(e) => put({ [`${key}_en`]: e.target.value })} />
        <Tag className="nc-input mt-1.5" aria-label={`${name} (Hindi)`} placeholder={WORDS.hi[key]} value={m[`${key}_hi`] || ""} onChange={(e) => put({ [`${key}_hi`]: e.target.value })} /></label>
    );
  };
  const flip = (key, name) => <div className="flex items-center justify-between gap-4"><span>{name}</span><Switch on={m[key] !== false} set={(v) => put({ [key]: v })} name={name} /></div>;
  const views = <Seg name="View" value={side} set={setSide} options={[["form", "Edit"], ["preview", "Preview"]]} />;
  return (
    <div className="nc-editor" data-side={side} style={{ gridTemplateColumns: window.innerWidth >= 900 ? "minmax(320px, 1fr) minmax(0, 1.6fr)" : undefined, gridTemplateRows: "minmax(0, 1fr)" }}>
      <div className="nc-side-form nc-scroll grid content-start gap-4">
        <div className="flex items-center gap-3"><h1>Back soon</h1><div className="nc-sides ml-auto">{views}</div></div>
        <p role="status" style={{ color: live.s === "soon" ? "var(--amber)" : "var(--soft)" }}>{live.text}</p>
        <Panel>
          <div className="flex items-center justify-between gap-4"><b className="text-[16px]">Show the Back soon page</b><Switch on={m.on} set={(v) => put({ on: v })} name="Show the Back soon page" /></div>
          <p className="mt-2" style={{ color: "var(--soft)" }}>It replaces the site for visitors. This admin and your /links page stay open. You still see the normal site in browsers where you signed in here.</p>
        </Panel>
        <Panel title="Schedule">
          <div className="grid gap-4">
            <label className="block"><span className="mb-1.5 block" style={{ color: "var(--soft)" }}>Starts (empty means right away)</span><input className="nc-input" style={{ colorScheme: "dark" }} type="datetime-local" value={toField(m.from)} onChange={(e) => put({ from: toIso(e.target.value) })} /></label>
            <label className="block"><span className="mb-1.5 block" style={{ color: "var(--soft)" }}>Countdown ends (empty means no countdown)</span><input className="nc-input" style={{ colorScheme: "dark" }} type="datetime-local" value={toField(m.until)} onChange={(e) => put({ until: toIso(e.target.value) })} /></label>
            <div className="flex flex-wrap gap-2">{QUICK.map(([min, name]) => <button key={min} type="button" className="nc-btn" onClick={() => put({ from: m.from && Date.parse(m.from) > Date.now() ? m.from : new Date().toISOString(), until: new Date(Math.max(Date.now(), Date.parse(m.from) || 0) + min * 6e4).toISOString() })}>{name}</button>)}</div>
            {problem && <p role="alert" style={{ color: "var(--amber)" }}>{problem}</p>}
            {flip("reopen", "Open the site by itself when the countdown ends")}
          </div>
        </Panel>
        <Panel title="On the page">
          <div className="grid gap-4">{flip("games", "Visitors can play the games")}{flip("contact", "Visitors can send you a message")}{text("title", "Headline")}{text("text", "Text", true)}</div>
        </Panel>
      </div>
      <div className="nc-side-preview"><div className="nc-sides mb-2">{views}</div><Preview path="/?preview=1&soon=1" tables={tables} /></div>
    </div>
  );
}
