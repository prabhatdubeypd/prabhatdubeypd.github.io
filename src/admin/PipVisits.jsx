import { useCallback, useEffect, useMemo, useState } from "react";
import { Download } from "lucide-react";
import { PIP, db, download, readAll, toCsv } from "./api";
import { Bars, DeviceSplit, HourGrid, Trend } from "./charts";
import { DAY, ago, count, country, num, pct, sourceOf, summary, time, timeline } from "./stats";
import { Empty, Panel, Seg } from "./ui";

const RANGES = [["1", "24 hours"], ["7", "7 days"], ["30", "30 days"], ["90", "90 days"]];
const PAGES = { "/": "Home", "/tools": "All tools", "/saved": "Saved", "/me": "Me", "/how": "Guides", "/new": "What’s new", "/build": "Website editor", "/edit": "Editing a project", "/view": "Shared project", "/gh": "GitHub project", "/open": "Open a file", "/privacy": "Your data", "/other": "Other" };

function Tally({ name, value, was, now }) {
  const up = was ? Math.round(((now - was) / was) * 100) : null;
  return <Panel><div className="nc-label">{name}</div><div className="mt-1 text-[26px] font-semibold tracking-tight">{value}</div><div style={{ color: "var(--soft)" }}>{up == null ? "Nothing before to compare" : up === 0 ? "Same as before" : `${Math.abs(up)}% ${up > 0 ? "more" : "less"} than before`}</div></Panel>;
}

/** “Was this useful?” under every tool: only counts, nothing about who answered. The tools with the most “no” come first. */
function Useful({ days, name }) {
  const [rows, setRows] = useState(null), [error, setError] = useState("");
  useEffect(() => { let on = true; const from = new Date(Date.now() - Number(days) * DAY).toISOString().slice(0, 10); readAll(() => db.from("tool_answers").select("day,tool,yes,no").gte("day", from).order("day").order("tool")).then((r) => { if (on) { setRows(r); setError(""); } }, (e) => on && setError(e.message)); return () => { on = false; }; }, [days]);
  const sums = {}; for (const r of rows || []) { const s = (sums[r.tool] ||= { yes: 0, no: 0 }); s.yes += r.yes; s.no += r.no; }
  const list = Object.entries(sums).sort((a, b) => b[1].no - a[1].no || b[1].yes - a[1].yes);
  return <Panel title="Was this useful?">
    {error ? <p role="alert" style={{ color: "var(--amber)" }}>Could not read the answers: {error}</p> : !rows ? <p className="nc-label">Reading answers…</p> : !list.length ? <Empty>No answers in this period.</Empty> : list.map(([id, s]) => <div key={id} className="flex flex-wrap items-baseline gap-x-3 border-b px-2 py-2.5" style={{ borderColor: "var(--line)" }}><b>{name(`/t/${id}`)}</b><span className="ml-auto">{num(s.yes)} yes, {num(s.no)} no</span><span style={{ color: "var(--soft)" }}>{pct(s.yes, s.yes + s.no)} liked it</span></div>)}
  </Panel>;
}

/** Visits to Pip Lab, from people who said yes to being counted. */
export default function PipVisits({ tools }) {
  const [days, setDays] = useState("7"), [rows, setRows] = useState(null), [events, setEvents] = useState([]), [error, setError] = useState(""), [at, setAt] = useState(0), [all, setAll] = useState(false);
  const load = useCallback(async () => {
    const n = Number(days), from = (d) => new Date(Date.now() - d * DAY).toISOString();
    try {
      const [v, e] = await Promise.all([
        readAll(() => db.from("site_visits").select("*").eq("design", PIP).gte("started_at", from(n * 2)).order("started_at", { ascending: false })),
        readAll(() => db.from("visit_events").select("visit_id,name,at").eq("design", PIP).eq("kind", "event").gte("at", from(n)).order("at").order("id")),
      ]);
      setRows(v); setEvents(e); setError(""); setAt(Date.now());
    } catch (e) { setError(e.message); }
  }, [days]);
  useEffect(() => { const first = setTimeout(load), id = setInterval(load, 60e3); return () => { clearTimeout(first); clearInterval(id); }; }, [load]);

  const names = useMemo(() => ({ ...PAGES, ...Object.fromEntries((tools || []).map((t) => [`/t/${t.id}`, t.name])) }), [tools]);
  const { list, before, live, opened, spent, trail } = useMemo(() => {
    const cut = at - Number(days) * DAY, now = (rows || []).filter((v) => new Date(v.started_at) >= cut), ids = new Set(now.map((v) => v.id)), mine = events.filter((e) => ids.has(e.visit_id)), secs = {}, path = {};
    for (const v of now) for (const [k, s] of Object.entries(v.sections || {})) if (k.startsWith("/t/")) secs[k] = (secs[k] || 0) + Number(s);
    for (const e of mine) (path[e.visit_id] ||= []).push(e.name);
    return { list: now, before: (rows || []).filter((v) => new Date(v.started_at) < cut), live: now.filter((v) => at - new Date(v.last_at) < 120e3).length, opened: mine.filter((e) => e.name?.startsWith("/t/")), spent: Object.entries(secs).sort((a, b) => b[1] - a[1]).slice(0, 10), trail: path };
  }, [rows, events, days, at]);
  const a = summary(list), b = summary(before), back = list.filter((v) => v.is_return).length, name = (k) => names[k] || k.replace(/^\/t\//, "");

  return (
    <section className="grid gap-4" aria-label="Visitors">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-[18px] font-semibold">Visitors</h2>
        {rows && <span className="nc-chip" role="status">{live} here now</span>}
        <Seg name="Period" value={days} set={setDays} options={RANGES} />
        <button type="button" className="nc-btn ml-auto" disabled={!list.length} onClick={() => download("pip-visits.csv", toCsv(list))}><Download size={15} />Export</button>
      </div>
      {error && <p role="alert" style={{ color: "var(--amber)" }}>Could not read the visits: {error}</p>}
      {!rows && !error && <p className="nc-label">Reading visits…</p>}
      {rows && !rows.length && <Panel><p><b>No visits yet.</b> Counting starts with this version of Pip Lab, and only for people who say yes. Earlier visits are in Google Analytics.</p></Panel>}
      {rows?.length > 0 && (
        <>
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <Tally name="Visitors" value={num(a.people)} now={a.people} was={b.people} />
            <Tally name="Visits" value={num(a.visits)} now={a.visits} was={b.visits} />
            <Tally name="Average time" value={time(a.active)} now={a.active} was={b.active} />
            <Panel><div className="nc-label">Tools opened</div><div className="mt-1 text-[26px] font-semibold tracking-tight">{num(opened.length)}</div><div style={{ color: "var(--soft)" }}>{list.length ? `${(opened.length / list.length).toFixed(1)} in each visit` : ""}</div></Panel>
          </div>
          <Panel title="Visits"><Trend data={timeline(list, Number(days))} /></Panel>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <Panel title="Most opened tools"><Bars data={count(opened, (e) => name(e.name), 10)} /></Panel>
            <Panel title="Most time spent in"><Bars data={spent.map(([k, s]) => [name(k), s])} format={time} /></Panel>
          </div>
          <div className="grid items-start gap-4 lg:grid-cols-3">
            <Panel title="Devices"><DeviceSplit visits={list} /></Panel>
            <Panel title="Where they came from"><Bars data={count(list, sourceOf)} /></Panel>
            <Panel title="Countries"><Bars data={count(list, (v) => country(v.country))} /></Panel>
            <Panel title="Browsers"><Bars data={count(list, (v) => v.browser)} /></Panel>
            <Panel title="Systems"><Bars data={count(list, (v) => v.os)} /></Panel>
            <Panel title="New and returning"><Bars data={[["First visit", list.length - back], ["Came back", back]]} /></Panel>
            <Panel title="Languages"><Bars data={count(list, (v) => v.lang)} /></Panel>
            <Panel title="Campaigns"><Bars data={count(list.filter((v) => v.utm_campaign), (v) => v.utm_campaign)} /></Panel>
            <Panel title="First page they saw"><Bars data={count(list, (v) => name(v.landing || "/other"))} /></Panel>
          </div>
          <Panel title="When they visit, your time"><HourGrid visits={list} /></Panel>
          <Panel title="Latest visits">
            {!list.length && <Empty>Nobody in this period.</Empty>}
            {list.slice(0, all ? 100 : 8).map((v) => (
              <div key={v.id} className="flex flex-wrap items-baseline gap-x-3 border-b px-2 py-2.5" style={{ borderColor: "var(--line)" }}>
                <b>{country(v.country)}</b><span style={{ color: "var(--soft)" }}>{[v.device && v.device[0].toUpperCase() + v.device.slice(1), v.os, v.browser].filter(Boolean).join(", ")}. From {sourceOf(v)}{v.is_return && ". Came back"}</span>
                <span className="mono ml-auto text-[12.5px]" style={{ color: "var(--faint)" }}>{ago(v.started_at)}, {time(v.active_secs)}</span>
                <span className="w-full break-words">{(trail[v.id] || []).map(name).join(" → ") || "–"}</span>
              </div>
            ))}
            {list.length > 8 && <button type="button" className="nc-btn mt-3" onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show ${Math.min(100, list.length)}`}</button>}
          </Panel>
        </>
      )}
      <Useful days={days} name={name} />
      <p style={{ color: "var(--faint)" }}>Only people who said yes are counted, so the real number is higher. {rows?.length > 0 && list.length > 0 && `${pct(list.filter((v) => v.device === "phone").length, list.length)} of these visits are on phones. `}These visits are not mixed into your portfolio's Analytics. “Count visits” in Settings turns both on or off.</p>
    </section>
  );
}
