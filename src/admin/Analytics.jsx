import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, X } from "lucide-react";
import { DESIGNS } from "../designs/registry";
import { db, download, notPip, readAll, toCsv } from "./api";
import { Bars, DeviceSplit, HourGrid, Trend } from "./charts";
import Preview from "./Preview";
import Sessions from "./Sessions";
import { DAY, DEVICES, count, country, num, p75, pct, sourceOf, summary, time, timeline } from "./stats";
import { Empty, Panel, Seg } from "./ui";

const RANGES = [["1", "24 hours"], ["7", "7 days"], ["30", "30 days"], ["90", "90 days"]];
const TABS = [["overview", "Overview"], ["audience", "Audience"], ["behaviour", "Behaviour"], ["heat", "Heatmaps"], ["sessions", "Sessions"]];
const KEYS = { device: (v) => v.device, source: sourceOf, country: (v) => country(v.country), browser: (v) => v.browser, os: (v) => v.os, design: (v) => v.design };
const SECTIONS = { home: "Home", about: "About", projects: "Projects", story: "My story", snippets: "Snippets", heron: "Heron", contact: "Contact" };
const EVENTS = {
  hire_open: "Opened the hire form", hire_submit: "Sent an enquiry", hire_error: "Enquiry failed", share_open: "Opened share", resume_download: "Downloaded résumé",
  click_email: "Clicked email", click_outbound: "Left through a link", wa_open: "Opened WhatsApp",
};
const nice = (n) => EVENTS[n] || String(n).replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

function Kpi({ name, value, now, before }) {
  const d = before ? Math.round(((now - before) / before) * 100) : null;
  return (
    <div className="nc-panel">
      <div style={{ color: "var(--soft)" }}>{name}</div>
      <div className="mt-1 text-[26px] font-semibold leading-none tracking-tight">{value}</div>
      <div className="mt-2 text-[12px]" style={{ color: d == null ? "var(--faint)" : d >= 0 ? "var(--good)" : "var(--amber)" }}>{d == null ? "No earlier data" : `${d >= 0 ? "▲" : "▼"} ${Math.abs(d)}% vs before`}</div>
    </div>
  );
}

function Behaviour({ visits, events }) {
  const n = visits.length;
  const reached = Object.entries(SECTIONS).map(([id, name]) => {
    const secs = visits.map((v) => Number(v.sections?.[id])).filter(Boolean);
    return { id, name, n: secs.length, avg: secs.reduce((s, x) => s + x, 0) / (secs.length || 1) };
  }).filter((s) => s.n);
  const of = (kind) => events.filter((e) => e.kind === kind);
  const did = (name) => new Set(events.filter((e) => e.kind === "event" && e.name === name).map((e) => e.visit_id)).size;
  const saw = (id) => visits.filter((v) => v.sections?.[id]).length;
  const funnel = [["Visited", n], ["Saw the projects", saw("projects")], ["Reached contact", saw("contact")], ["Opened the hire form", did("hire_open")], ["Sent an enquiry", did("hire_submit")]];
  const vital = (k) => p75(visits.map((v) => v.vitals?.[k]).filter((x) => x != null));
  const vitals = [["Main content shown", vital("lcp"), (v) => `${(v / 1000).toFixed(1)}s`, 2500, 4000], ["Reply to a tap", vital("inp"), (v) => `${v}ms`, 200, 500], ["Layout jumps", vital("cls"), (v) => v.toFixed(2), 0.1, 0.25]];
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Panel title="Sections read">
        {reached.length ? <table className="nc-table"><thead><tr><th>Section</th><th>Reached by</th><th>Average time</th></tr></thead>
          <tbody>{reached.map((s) => <tr key={s.id}><td>{s.name}</td><td className="mono">{pct(s.n, n)}</td><td className="mono">{time(s.avg)}</td></tr>)}</tbody></table> : <Empty>Nothing recorded in this period yet.</Empty>}
      </Panel>
      <Panel title="From visit to enquiry"><Bars data={funnel} total={n} /></Panel>
      <Panel title="Most clicked"><Bars data={count(of("click").filter((e) => e.name !== "page"), (e) => e.name, 10)} /></Panel>
      <Panel title="What people did"><Bars data={count(of("event"), (e) => nice(e.name), 10)} /></Panel>
      <Panel title="Signs of trouble">
        <div className="grid grid-cols-3 gap-2">
          {[["Rage clicks", of("rage").length, "the same spot hit again and again"], ["Dead clicks", of("dead").length, "clicked, but nothing happened"], ["Page errors", of("error").length, "something broke in the page"]].map(([k, v, d]) => (
            <div key={k} className="nc-well p-3"><div className="text-[22px] font-semibold" style={{ color: v ? "var(--amber)" : "var(--ink)" }}>{num(v)}</div><div>{k}</div><div className="mt-1 text-[12px]" style={{ color: "var(--faint)" }}>{d}</div></div>
          ))}
        </div>
        {["rage", "dead", "error"].some((k) => of(k).length) && <div className="mt-3"><Bars data={count(events.filter((e) => ["rage", "dead", "error"].includes(e.kind)), (e) => `${{ rage: "Rage", dead: "Dead", error: "Error" }[e.kind]}: ${e.name}${e.kind !== "error" && e.section ? ` in ${SECTIONS[e.section] || e.section}` : ""}`, 6)} /></div>}
      </Panel>
      <Panel title="Speed for most visitors">
        <table className="nc-table"><thead><tr><th>Measure</th><th>3 in 4 visits are under</th><th>Rating</th></tr></thead><tbody>
          {vitals.map(([name, v, f, good, poor]) => <tr key={name}><td>{name}</td><td className="mono">{v == null ? "–" : f(v)}</td><td style={{ color: v == null ? "var(--faint)" : v <= good ? "var(--good)" : "var(--amber)" }}>{v == null ? "–" : v <= good ? "✓ Good" : v <= poor ? "! Could be faster" : "!! Slow"}</td></tr>)}
        </tbody></table>
      </Panel>
    </div>
  );
}

function Heat({ events, current }) {
  const [device, setDevice] = useState("desktop");
  const [design, setDesign] = useState(current);
  const [kind, setKind] = useState("click");
  const points = useMemo(() => events.filter((e) => e.kind === kind && e.device === device && e.design === design && e.x != null).map((e) => ({ s: e.section, x: e.x, y: e.y })), [events, kind, device, design]);
  const none = useMemo(() => ({}), []);
  return (
    <div className="flex h-[max(620px,calc(100vh-250px))] flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Seg name="Clicks" value={kind} set={setKind} options={[["click", "All clicks"], ["rage", "Rage"], ["dead", "Dead"]]} />
        <Seg name="Device" value={device} set={setDevice} options={DEVICES} />
        <Seg name="Design" value={design} set={setDesign} options={DESIGNS.map((d) => [d.id, d.name])} />
        <span style={{ color: "var(--soft)" }}>{num(points.length)} on this view. Blue is a few, red is many. Scroll inside the page.</span>
      </div>
      <div className="min-h-0 flex-1"><Preview only={device} path={`/?preview=1&design=${design}`} tables={none} heat={points} /></div>
    </div>
  );
}

export default function Analytics({ current, open }) {
  const [days, setDays] = useState("30");
  const [tab, setTab] = useState(open ? "sessions" : "overview");
  const [filter, setFilter] = useState({});
  const [rows, setRows] = useState(null);
  const [events, setEvents] = useState([]);
  const [extra, setExtra] = useState({ links: [], games: [] });
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const from = (n) => new Date(Date.now() - n * DAY).toISOString();
      const n = Number(days);
      const [v, e, l, g] = await Promise.all([
        readAll(() => notPip(db.from("site_visits").select("*")).gte("started_at", from(n * 2)).order("started_at", { ascending: false })),
        readAll(() => notPip(db.from("visit_events").select("*")).neq("kind", "section").gte("at", from(n)).order("at", { ascending: false }).order("id")),
        db.from("link_clicks").select("*").limit(1000),
        db.from("game_scores").select("*").limit(1000),
      ]);
      setRows(v);
      setEvents(e);
      setExtra({ links: l.data || [], games: g.data || [] });
      setError("");
    } catch (e) { setError(e.message); }
  }, [days]);
  useEffect(() => { const first = setTimeout(load); const id = setInterval(load, 60e3); return () => { clearTimeout(first); clearInterval(id); }; }, [load]);

  const { list, before, hits } = useMemo(() => {
    const cut = Date.now() - Number(days) * DAY;
    const ok = (rows || []).filter((v) => Object.entries(filter).every(([k, x]) => (KEYS[k](v) || "Unknown") === x));
    const now = ok.filter((v) => new Date(v.started_at) >= cut);
    const ids = new Set(now.map((v) => v.id));
    return { list: now, before: ok.filter((v) => new Date(v.started_at) < cut), hits: events.filter((e) => ids.has(e.visit_id)) };
  }, [rows, events, filter, days]);

  const only = (k) => (v) => { if (v !== "Other") setFilter((f) => ({ ...f, [k]: v })); };
  const a = summary(list);
  const b = summary(before);
  const top = (k, limit) => count(list, KEYS[k], limit);
  const back = list.filter((v) => v.is_return).length;
  const known = list.filter((v) => v.visitor).length;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-2">Analytics</h1>
        <Seg name="Period" value={days} set={setDays} options={RANGES} />
        {Object.entries(filter).map(([k, v]) => <button key={k} type="button" className="nc-chip" onClick={() => setFilter(({ [k]: _, ...f }) => f)} aria-label={`Remove filter ${v}`}>{v}<X size={13} /></button>)}
        <button type="button" className="nc-btn ml-auto" onClick={() => download("visits.csv", toCsv(list))} disabled={!list.length}><Download size={15} />Export</button>
      </div>
      <div><Seg name="Report" value={tab} set={setTab} options={TABS} /></div>
      {error && <p role="alert" style={{ color: "var(--amber)" }}>Could not read the visits: {error}</p>}
      {!rows && !error && <p className="nc-label">Reading visits…</p>}
      {rows && tab === "overview" && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <Kpi name="Visitors" value={num(a.people)} now={a.people} before={b.people} />
            <Kpi name="Visits" value={num(a.visits)} now={a.visits} before={b.visits} />
            <Kpi name="Average time" value={time(a.active)} now={a.active} before={b.active} />
            <Kpi name="Average scroll" value={`${num(a.depth)}%`} now={a.depth} before={b.depth} />
            <Kpi name="Engaged visits" value={`${num(a.engaged)}%`} now={a.engaged} before={b.engaged} />
          </div>
          <Panel title="Visits"><Trend data={timeline(list, Number(days))} /></Panel>
          <div className="grid gap-4 lg:grid-cols-3">
            <Panel title="Devices"><DeviceSplit visits={list} onPick={only("device")} /></Panel>
            <Panel title="Where they came from"><Bars data={top("source")} onPick={only("source")} /></Panel>
            <Panel title="Countries"><Bars data={top("country")} onPick={only("country")} /></Panel>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Short link clicks, latest 1,000"><Bars data={count(extra.links, (l) => l.slug)} /></Panel>
            <Panel title="Games on the scoreboard"><Bars data={count(extra.games, (l) => l.game)} /></Panel>
          </div>
        </>
      )}
      {rows && tab === "audience" && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Panel title="Devices"><DeviceSplit visits={list} onPick={only("device")} /></Panel>
          <Panel title="Browsers"><Bars data={top("browser")} onPick={only("browser")} /></Panel>
          <Panel title="Systems"><Bars data={top("os")} onPick={only("os")} /></Panel>
          <Panel title="Screen sizes"><Bars data={count(list, (v) => v.screen)} /></Panel>
          <Panel title="Languages"><Bars data={count(list, (v) => v.lang)} /></Panel>
          <Panel title="Time zones"><Bars data={count(list, (v) => v.tz?.replace(/_/g, " "))} /></Panel>
          <Panel title="New and returning"><Bars data={[["First visit", known - back], ["Came back", back]]} /><p className="mt-2 text-[12px]" style={{ color: "var(--faint)" }}>Known for the {pct(known, list.length)} of visits where analytics was accepted.</p></Panel>
          <Panel title="Design seen"><Bars data={top("design")} onPick={only("design")} /></Panel>
          <Panel title="Campaigns"><Bars data={count(list.filter((v) => v.utm_campaign), (v) => v.utm_campaign)} /></Panel>
          <Panel title="When they visit, your time" className="lg:col-span-3"><HourGrid visits={list} /></Panel>
        </div>
      )}
      {rows && tab === "behaviour" && <Behaviour visits={list} events={hits} />}
      {rows && tab === "heat" && <Heat events={hits} current={current} />}
      {rows && tab === "sessions" && <Sessions visits={list} open={open} />}
    </div>
  );
}
