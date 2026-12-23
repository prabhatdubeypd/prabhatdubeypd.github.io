import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { Check, Copy, Download, Globe as World, HeartPulse, Mail, Sparkles, Telescope, Trash2, Upload } from "lucide-react";
import { designById } from "../designs/registry";
import { designNow } from "../lib/week";
import { askAI } from "./ai";
import { CONTENT_TABLES, db, download, notPip, readAll, toCsv, upload } from "./api";
import { useContent } from "./content";
import { DAY, ago, country, sourceOf, time } from "./stats";
import { Empty, Panel, Seg, Switch } from "./ui";

const Sky = lazy(() => import("./Sky"));
const Globe = lazy(() => import("./Globe"));

export function Overview({ inbox, go, openVisit, health }) {
  const [map, setMap] = useState("globe");
  const openOne = useCallback((v) => openVisit(v.id), [openVisit]);
  const [visits, setVisits] = useState([]);
  const [failed, setFailed] = useState("");
  const load = useCallback(() => {
    readAll(() => notPip(db.from("site_visits").select("*")).gte("started_at", new Date(Date.now() - 14 * DAY).toISOString()).order("started_at", { ascending: false }), 5000)
      .then((v) => { setVisits(v); setFailed(""); }, (e) => setFailed(e.message));
  }, []);
  useEffect(() => { load(); const id = setInterval(load, 20e3); return () => clearInterval(id); }, [load]);
  const { draft } = useContent();
  const since = (t) => visits.filter((v) => new Date(v.started_at) >= t);
  const midnight = new Date();
  midnight.setHours(0, 0, 0, 0);
  const week = since(Date.now() - 7 * DAY);
  const live = visits.filter((v) => Date.now() - new Date(v.last_at) < 120e3);
  const fresh = inbox.filter((m) => !m.seen);
  const broken = health?.items.filter((i) => i.level === "bad").length || 0;
  const tiles = [["Here now", live.length, "analytics"], ["Visits today", since(midnight).length, "analytics"], ["Visits in 7 days", week.length, "analytics", `${visits.length - week.length} the week before`], ["New enquiries", fresh.length, "inbox"]];
  return (
    <div className="grid gap-4">
      <h1>Overview</h1>
      {failed && <p role="alert" style={{ color: "var(--amber)" }}>Could not read the visits: {failed}</p>}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(320px,1fr)]">
        <Panel className="h-[min(560px,64vh)]">
          <div className="absolute left-3 top-3 z-[1]"><Seg name="Picture of your visits" value={map} set={setMap} options={[["globe", "World", World], ["dome", "By hour", Telescope]]} /></div>
          <Suspense fallback={null}>{map === "globe" ? <Globe visits={visits.filter((v) => Date.now() - new Date(v.last_at) < DAY)} onOpen={openOne} /> : <Sky visits={week} onOpen={openOne} />}</Suspense>
        </Panel>
        <div className="grid content-start gap-4">
          <div className="grid grid-cols-2 gap-3">
            {tiles.map(([k, n, page, note]) => (
              <button key={k} type="button" className="nc-panel text-left" onClick={() => go(page)}>
                <span style={{ color: "var(--soft)" }}>{k}</span>
                <span className="mt-1 flex items-center gap-2 text-[30px] font-semibold leading-none">{n}{k === "Here now" && n > 0 && <i className="nc-live h-2.5 w-2.5 rounded-full" style={{ background: "var(--good)" }} />}</span>
                {note && <span className="mt-1 block text-[12px]" style={{ color: "var(--faint)" }}>{note}</span>}
              </button>
            ))}
          </div>
          {broken > 0 && <button type="button" className="nc-panel flex items-center gap-3 text-left" onClick={() => go("health")}><HeartPulse size={20} className="flex-none" style={{ color: "var(--red)" }} /><span><b className="block">{broken} {broken === 1 ? "thing" : "things"} on your site {broken === 1 ? "needs" : "need"} fixing</b><span style={{ color: "var(--soft)" }}>Open site health</span></span></button>}
          <Panel title="Live design" side={<button type="button" className="nc-btn" onClick={() => go("designs")}>Change</button>}><p className="text-[20px] font-semibold">{designById(designNow(draft.site_settings[0])).name}</p>{draft.site_settings[0].design_options?.week?.on && <p style={{ color: "var(--soft)" }}>Today's turn in your week</p>}</Panel>
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Latest visits">
          {visits.slice(0, 6).map((v) => (
            <button key={v.id} type="button" className="nc-row flex items-center gap-3 px-2 py-2" onClick={() => openVisit(v.id)}>
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: `var(--${v.device})` }} /><span className="min-w-0 flex-1 truncate">{sourceOf(v)} · {country(v.country)} · {v.device}</span><span className="mono text-[12px]">{time(v.active_secs)}</span><span className="w-20 text-right text-[12px]" style={{ color: "var(--faint)" }}>{ago(v.started_at)}</span>
            </button>
          ))}
          {!visits.length && <Empty>Visits appear here once the new version is live.</Empty>}
        </Panel>
        <Panel title="Latest enquiries">
          {inbox.slice(0, 6).map((m) => (
            <button key={m.id} type="button" className="nc-row flex items-center gap-3 px-2 py-2" onClick={() => go("inbox")}>
              <span className="h-2 w-2 rounded-full" style={{ background: m.seen ? "transparent" : "var(--red)" }} /><span className="min-w-0 flex-1 truncate"><b>{m.name}</b> {m.message}</span><span className="text-[12px]" style={{ color: "var(--faint)" }}>{ago(m.created_at)}</span>
            </button>
          ))}
          {!inbox.length && <Empty>No enquiries yet.</Empty>}
        </Panel>
      </div>
    </div>
  );
}

/** The AI writes a first version, you change it, and your own email app sends it. */
function Reply({ mail }) {
  const { saved } = useContent();
  const [text, setText] = useState("");
  const [wish, setWish] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const draft = async () => {
    setBusy(true);
    setError("");
    const { name, message, topic, budget, deadline } = mail;
    try { setText(await askAI("reply", { name: saved.profile[0]?.name_en, wish, enquiry: { name, message, topic, budget, deadline } })); } catch (e) { setError(e.message); }
    setBusy(false);
  };
  const to = `mailto:${encodeURIComponent(mail.email)}?subject=${encodeURIComponent("Re: your project")}${text ? `&body=${encodeURIComponent(text)}` : ""}`;
  return (
    <div className="mt-6 grid gap-3 border-t pt-5" style={{ borderColor: "var(--line)" }}>
      <div className="flex flex-wrap gap-2">
        <input className="nc-input min-w-[180px] flex-1" style={{ width: "auto" }} aria-label="Anything to mention in the reply" placeholder="Anything to mention? For example: I am free from Monday" value={wish} onChange={(e) => setWish(e.target.value)} />
        <button type="button" className="nc-btn" onClick={draft} disabled={busy}><Sparkles size={15} />{busy ? "Writing…" : text ? "Write another" : "Draft a reply"}</button>
      </div>
      {error && <p role="alert" style={{ color: "var(--amber)" }}>{error}</p>}
      {text && <textarea className="nc-input text-[15px] leading-relaxed" aria-label="Your reply" value={text} onChange={(e) => setText(e.target.value)} />}
      <div className="flex flex-wrap gap-2">
        <a className="nc-btn is-go" href={to}><Mail size={15} />{text ? "Open in email" : "Reply by email"}</a>
        {text && <button type="button" className="nc-btn" onClick={(e) => { const b = e.currentTarget.lastChild; navigator.clipboard.writeText(text).then(() => { b.textContent = "Copied"; }); }}><Copy size={15} /><span>Copy</span></button>}
      </div>
    </div>
  );
}

export function Inbox({ inbox, reload, say, start = null }) {
  const [id, setId] = useState(start);
  const [sure, setSure] = useState(false);
  const cur = inbox.find((m) => m.id === id);
  const run = async (q) => { const { error } = await q; if (error) say(error.message); reload(); };
  const open = (m) => { setId(m.id); setSure(false); if (!m.seen) run(db.from("inquiries").update({ seen: true }).eq("id", m.id)); };
  return (
    <div className="grid gap-4">
      <div className="flex items-center"><h1>Enquiries</h1><button type="button" className="nc-btn ml-auto" disabled={!inbox.length} onClick={() => download("enquiries.csv", toCsv(inbox))}><Download size={15} />Export</button></div>
      <div className="grid items-start gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
        <Panel>
          {inbox.map((m) => (
            <button key={m.id} type="button" className={`nc-row flex gap-3 px-2.5 py-3 ${id === m.id ? "is-on" : ""}`} onClick={() => open(m)}>
              <span className="mt-1.5 h-2 w-2 flex-none rounded-full" style={{ background: m.seen ? "transparent" : "var(--red)" }} />
              <span className="min-w-0 flex-1"><b className="block truncate">{m.name}</b><span className="block truncate" style={{ color: "var(--soft)" }}>{m.message}</span></span><span className="text-[12px]" style={{ color: "var(--faint)" }}>{ago(m.created_at)}</span>
            </button>
          ))}
          {!inbox.length && <Empty>Messages from the hire form arrive here.</Empty>}
        </Panel>
        {cur && (
          <Panel>
            <h2 className="text-[20px] font-semibold">{cur.name}</h2>
            <p style={{ color: "var(--soft)" }}>{cur.email} · {new Date(cur.created_at).toLocaleString("en-GB")}</p>
            <div className="mt-3 flex flex-wrap gap-2">{[cur.topic, cur.budget, cur.deadline].filter(Boolean).map((x) => <span key={x} className="nc-chip">{x}</span>)}</div>
            <p className="mt-5 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{cur.message}</p>
            <Reply key={cur.id} mail={cur} />
            <div className="mt-6 flex flex-wrap gap-2">
              <button type="button" className="nc-btn" onClick={() => run(db.from("inquiries").update({ seen: false }).eq("id", cur.id)).then(() => setId(null))}>Mark unread</button>
              <button type="button" className="nc-btn" onClick={() => { if (!sure) { setSure(true); return; } run(db.from("inquiries").delete().eq("id", cur.id)); setId(null); }}><Trash2 size={15} />{sure ? "Click again to delete for good" : "Delete"}</button>
            </div>
          </Panel>
        )}
      </div>
    </div>
  );
}

export function Files({ say }) {
  const { draft } = useContent();
  const [files, setFiles] = useState(null);
  const [busy, setBusy] = useState(false);
  const [sure, setSure] = useState(null);
  const load = useCallback(() => db.storage.from("assets").list("", { limit: 500, sortBy: { column: "created_at", order: "desc" } }).then(({ data, error }) => { if (error) say(error.message); setFiles((data || []).filter((f) => f.id)); }), [say]);
  useEffect(() => { load(); }, [load]);
  const used = JSON.stringify(draft);
  const add = async (e) => {
    const list = [...e.target.files];
    e.target.value = "";
    setBusy(true);
    try { for (const f of list) await upload(f); } catch (err) { say(err.message); }
    setBusy(false);
    load();
  };
  const remove = async (name) => {
    if (sure !== name) { setSure(name); return; }
    const { data, error } = await db.storage.from("assets").remove([name]);
    if (error || !data?.length) say(error?.message || "The file was not deleted.");
    setSure(null);
    load();
  };
  return (
    <div className="grid gap-4">
      <div className="flex items-center"><h1>Files</h1><label className="nc-btn is-go ml-auto cursor-pointer"><Upload size={15} />{busy ? "Uploading…" : "Upload"}<input type="file" multiple className="sr-only" onChange={add} disabled={busy} /></label></div>
      <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))" }}>
        {files?.map((f) => {
          const url = db.storage.from("assets").getPublicUrl(f.name).data.publicUrl;
          const type = f.metadata?.mimetype || "";
          const inUse = used.includes(url) || used.includes(encodeURI(f.name));
          return (
            <div key={f.id} className="nc-panel" style={{ padding: 10 }}>
              <div className="nc-well grid h-32 place-items-center overflow-hidden">
                {type.startsWith("image/") ? <img src={url} alt="" loading="lazy" className="h-full w-full object-contain" /> : type.startsWith("video/") ? <video src={url} preload="metadata" muted className="h-full w-full object-contain" /> : <span className="nc-label">{f.name.split(".").pop()}</span>}
              </div>
              <p className="mt-2 truncate" title={f.name}>{f.name}</p>
              <div className="flex items-center text-[12px]" style={{ color: "var(--faint)" }}>
                {Math.max(1, Math.round((f.metadata?.size || 0) / 1024)).toLocaleString("en-US")} KB{inUse && <span className="ml-2 flex items-center gap-1" style={{ color: "var(--good)" }}><Check size={12} />In use</span>}
                <button type="button" className="nc-icon ml-auto" aria-label="Copy link" onClick={() => navigator.clipboard.writeText(url).then(() => say("Link copied"))}><Copy size={14} /></button>
                <button type="button" className={sure === f.name ? "nc-btn" : "nc-icon"} onBlur={() => setSure(null)} aria-label={`Delete ${f.name}`} onClick={() => remove(f.name)}>{sure === f.name ? "Sure?" : <Trash2 size={14} />}</button>
              </div>
            </div>
          );
        })}
      </div>
      {files && !files.length && <Empty>No files yet.</Empty>}
    </div>
  );
}

export function Settings() {
  const { draft, saved, set } = useContent();
  const row = draft.site_settings[0];
  const t = { on: true, replay: true, sample: 100, days: 30, ...row.tracking };
  const put = (p) => set("site_settings", row.id, { tracking: { ...row.tracking, ...p } });
  const [mine, setMine] = useState(() => localStorage.getItem("kg_owner") !== "1");
  const line = "flex items-center justify-between gap-6 border-b py-3.5";
  const Line = (name, note, control) => <div className={line} style={{ borderColor: "var(--line)" }}><span><span className="block">{name}</span><span className="text-[12.5px]" style={{ color: "var(--faint)" }}>{note}</span></span>{control}</div>;
  const n = (k, max) => <input className="nc-input" style={{ width: 84 }} type="number" min="1" max={max} aria-label={k} value={t[k]} onChange={(e) => put({ [k]: Math.max(1, Math.min(max, Number(e.target.value) || 1)) })} />;
  return (
    <div className="grid max-w-3xl gap-4">
      <h1>Settings</h1>
      <Panel title="Analytics">
        {Line("Count visits", "Device, browser, country, source, sections and time. No cookies, IP address or typed text.", <Switch name="Count visits" on={t.on} set={(v) => put({ on: v })} />)}
        {Line("Record sessions", "Only people who accept analytics. Everything typed is hidden.", <Switch name="Record sessions" on={t.replay} set={(v) => put({ replay: v })} />)}
        {Line("Share of sessions recorded", "Percent. Lower it if the site gets busy.", n("sample", 100))}
        {Line("Keep recordings for", "Days. Older ones are deleted automatically.", n("days", 365))}
        {Line("Count my own visits", "On this device and browser.", <Switch name="Count my own visits" on={mine} set={(v) => { setMine(v); if (v) localStorage.removeItem("kg_owner"); else localStorage.setItem("kg_owner", "1"); }} />)}
      </Panel>
      <Panel title="Backup">
        <p className="mb-3" style={{ color: "var(--soft)" }}>Download all site content as one file. Worth doing before a big change.</p>
        <button type="button" className="nc-btn" onClick={() => download(`site-content-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(Object.fromEntries(CONTENT_TABLES.map((x) => [x, saved[x]])), null, 2), "application/json")}><Download size={15} />Download backup</button>
      </Panel>
    </div>
  );
}
