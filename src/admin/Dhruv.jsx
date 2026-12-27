import { useCallback, useEffect, useState } from "react";
import { CircleAlert, CircleCheck, ExternalLink, RotateCw } from "lucide-react";
import { Bars } from "./charts";
import { ago, num } from "./stats";
import { Empty, Panel } from "./ui";

/* Dhruv, the voice assistant. GitHub hosts the installer and counts each download itself, so nothing about the person is stored. */
const SITE = "https://dhruv.prabhatdubey.com", REPO = "prabhatdubeypd/dhruv-app", FILE = "Dhruv-Setup.exe", KEEP = "kg_dhruv";
const old = () => { try { return JSON.parse(sessionStorage.getItem(KEEP)); } catch { return null; } };
const when = (d) => (ago(d) === "now" ? "just now" : ago(d));

async function load() {
  const [list, up] = await Promise.all([
    fetch(`https://api.github.com/repos/${REPO}/releases?per_page=100`, { cache: "no-store", signal: AbortSignal.timeout(15000) }).then(async (r) => (r.ok ? r.json() : r.status === 404 ? [] : Promise.reject(new Error(r.status === 403 ? "GitHub is busy. Try again in an hour" : `GitHub answered ${r.status}`)))),
    fetch(`${SITE}/?admin=${Date.now()}`, { mode: "no-cors", cache: "no-store", signal: AbortSignal.timeout(15000) }).then(() => true, () => false),
  ]);
  const versions = list.filter((r) => !r.draft).map((r) => { const a = r.assets.find((x) => x.name === FILE); return { name: r.tag_name, at: r.published_at, count: a?.download_count || 0, mb: a ? Math.round(a.size / 1e6) : null }; });
  return { at: Date.now(), up, versions };
}
const Fact = ({ name, value, more }) => <Panel><div className="nc-label">{name}</div><div className="mt-1 text-[26px] font-semibold tracking-tight">{value ?? "–"}</div>{more && <div style={{ color: "var(--soft)" }}>{more}</div>}</Panel>;
const Out = ({ href, children }) => <a className="nc-btn" href={href} target="_blank" rel="noreferrer">{children}<ExternalLink size={14} /></a>;

export default function Dhruv() {
  const [data, setData] = useState(old), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const run = useCallback(async () => {
    setBusy(true);
    try { const d = await load(); setData(d); setError(""); try { sessionStorage.setItem(KEEP, JSON.stringify(d)); } catch { /* storage is off */ } } catch (e) { setError(e.message); }
    setBusy(false);
  }, []);
  useEffect(() => { if (Date.now() - (old()?.at || 0) < 5 * 60e3) return undefined; const id = setTimeout(run); return () => clearTimeout(id); }, [run]);
  const v = data?.versions, last = v?.[0], total = v?.reduce((a, x) => a + x.count, 0);
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1>Dhruv</h1>
        {data && <span className="nc-chip" role="status">{data.up ? <CircleCheck size={15} style={{ color: "var(--good)" }} /> : <CircleAlert size={15} style={{ color: "var(--red)" }} />}{data.up ? "Site is online" : "Site does not answer"}</span>}
        <span style={{ color: "var(--soft)" }}>{busy ? "Looking…" : data ? `Checked ${when(data.at)}` : ""}</span>
        <div className="flex flex-wrap gap-2 sm:ml-auto"><Out href={SITE}>Open site</Out><Out href={`https://github.com/${REPO}/releases`}>Versions</Out><button type="button" className="nc-btn is-go" disabled={busy} onClick={run}><RotateCw size={15} className={busy ? "animate-spin" : ""} />Check now</button></div>
      </div>
      {error && <p role="alert" style={{ color: "var(--amber)" }}>Could not read the downloads: {error}.</p>}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Fact name="Downloads" value={v && num(total)} more="All versions together" />
        <Fact name="Newest version" value={last?.name} more={last ? `Out ${when(last.at)}` : v && "Nothing is out yet"} />
        <Fact name="Downloads of it" value={last && num(last.count)} />
        <Fact name="Installer size" value={last?.mb ? `${last.mb} MB` : null} />
      </div>
      <Panel title="Downloads by version">{v?.length ? <Bars data={v.map((x) => [x.name, x.count])} /> : <Empty>{busy ? "Looking…" : "No version is out yet."}</Empty>}</Panel>
      <Panel title="How this is counted"><p style={{ color: "var(--soft)" }}>GitHub counts each time the installer is downloaded, including when one person downloads it twice. It does not say who, or whether they opened it. Dhruv himself reports nothing back.</p></Panel>
    </div>
  );
}
