import { useCallback, useEffect, useMemo, useState } from "react";
import { ChartNoAxesCombined, CircleAlert, CircleCheck, CircleDashed, CircleDot, ExternalLink, GitCommitHorizontal, RotateCw, Search as Glass } from "lucide-react";
import PipPreview from "./PipPreview";
import PipVisits from "./PipVisits";
import { Bars } from "./charts";
import { ago, num } from "./stats";
import { Empty, Panel, Seg } from "./ui";

/* Everything about Pip Lab in one place. The facts come from the live site itself (facts.json, made with every build)
   and from its public GitHub page. Nothing is stored here and nothing is guessed: what is not recorded is said to be so. */
const SITE = "https://lab.prabhatdubey.com", REPO = "prabhatdubeypd/prabhat-lab", GIT = `https://api.github.com/repos/${REPO}`;
const KEEP = "kg_pip", FRESH = 5 * 60e3; // GitHub answers 60 questions an hour
const old = () => { try { return JSON.parse(sessionStorage.getItem(KEEP)); } catch { return null; } };
const ask = async (url) => { const r = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };

async function load() {
  const t0 = performance.now();
  const site = fetch(`${SITE}/?admin=${Date.now()}`, { cache: "no-store", signal: AbortSignal.timeout(15000) }).then(async (r) => { await r.text(); return { ok: r.ok, ms: Math.round(performance.now() - t0) }; }, () => ({ ok: false }));
  const [up, facts, repo, commits, runs] = await Promise.all([site, ask(`${SITE}/facts.json?${Date.now()}`), ask(GIT), ask(`${GIT}/commits?per_page=30`), ask(`${GIT}/actions/runs?per_page=30`)].map((p) => p.catch(() => null)));
  return {
    at: Date.now(), up, facts,
    repo: repo && { made: repo.created_at, stars: repo.stargazers_count, forks: repo.forks_count, issues: repo.open_issues_count },
    commits: commits?.map((c) => ({ id: c.sha.slice(0, 7), text: c.commit.message.split("\n")[0], at: c.commit.committer.date, url: c.html_url })),
    runs: runs?.workflow_runs.map((r) => ({ id: r.head_sha.slice(0, 7), state: r.status === "completed" ? r.conclusion : "running", secs: (new Date(r.updated_at) - new Date(r.run_started_at)) / 1000 })),
  };
}

const size = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
const day = (d) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const when = (d) => (ago(d) === "now" ? "just now" : ago(d));
const STATES = { done: ["Done", CircleCheck, "var(--good)"], part: ["Partly done", CircleDot, "var(--amber)"], next: ["Next", CircleDot, "var(--ink)"], todo: ["Planned", CircleDashed, "var(--faint)"] };
const Out = ({ href, children }) => <a className="nc-btn" href={href} target="_blank" rel="noreferrer">{children}<ExternalLink size={14} /></a>;
const Fact = ({ name, value, more }) => <Panel><div className="nc-label">{name}</div><div className="mt-1 text-[26px] font-semibold tracking-tight">{value ?? "–"}</div>{more && <div style={{ color: "var(--soft)" }}>{more}</div>}</Panel>;

export default function Pip() {
  const [data, setData] = useState(old), [busy, setBusy] = useState(false), [group, setGroup] = useState(""), [q, setQ] = useState(""), [by, setBy] = useState("group"), [all, setAll] = useState(false);
  const run = useCallback(async () => {
    setBusy(true);
    const d = await load();
    setData(d);
    setBusy(false);
    if (d.facts && d.commits) try { sessionStorage.setItem(KEEP, JSON.stringify(d)); } catch { /* storage is off */ }
  }, []);
  useEffect(() => {
    if (Date.now() - (old()?.at || 0) < FRESH) return undefined;
    const id = setTimeout(run);
    return () => clearTimeout(id);
  }, [run]);

  const f = data?.facts, nameOf = useMemo(() => Object.fromEntries(f?.groups || []), [f]);
  const perGroup = useMemo(() => (f?.groups || []).map(([id, name]) => [name, f.tools.filter((t) => t.group === id).length]).sort((a, b) => b[1] - a[1]), [f]);
  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const list = (f?.tools || []).filter((t) => (!group || nameOf[t.group] === group) && words.every((w) => `${t.name} ${t.what} ${nameOf[t.group]}`.toLowerCase().includes(w)));
    return by === "size" ? [...list].sort((a, b) => (b.bytes || 0) - (a.bytes || 0)) : by === "name" ? [...list].sort((a, b) => a.name.localeCompare(b.name)) : list;
  }, [f, group, q, by, nameOf]);
  const done = f?.progress.filter(([, s]) => s === "done").length, live = data?.commits?.find((c) => c.id === f?.commit), runOf = (id) => data.runs?.find((r) => r.id === id);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1>Pip Lab</h1>
        {data?.up && <span className="nc-chip" role="status">{data.up.ok ? <CircleCheck size={15} style={{ color: "var(--good)" }} /> : <CircleAlert size={15} style={{ color: "var(--red)" }} />}{data.up.ok ? "Online" : "Does not answer"}</span>}
        <span style={{ color: "var(--soft)" }}>{busy ? "Looking…" : data ? `Checked ${when(data.at)}` : ""}</span>
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          <Out href={SITE}>Open Pip Lab</Out><Out href={`https://github.com/${REPO}`}>Code</Out>
          <button type="button" className="nc-btn is-go" disabled={busy} onClick={run}><RotateCw size={15} className={busy ? "animate-spin" : ""} />Check now</button>
        </div>
      </div>

      {data && !f && !busy && <Panel><p style={{ color: "var(--amber)" }}>The facts about the tools could not be read from the live site. Check the internet and press Check now.</p></Panel>}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Fact name="Tools" value={f && num(f.tools.length)} more={f && `in ${f.groups.length} groups`} />
        <Fact name="Last update" value={f && when(f.built)} more={f && [f.version && `Version ${f.version}`, live?.text || (!f.version && `Version ${f.commit}`)].filter(Boolean).join(". ")} />
        <Fact name="Site answers in" value={data?.up?.ok ? `${(data.up.ms / 1000).toFixed(2)} s` : null} more="Measured from this device" />
        <Fact name="Your plan" value={f && `${done} of ${f.progress.length}`} more="parts are done" />
      </div>

      <PipPreview tools={f?.tools} groups={f?.groups} />

      <PipVisits tools={f?.tools} />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel title="Not recorded">
          <ul className="grid gap-2" style={{ color: "var(--soft)" }}>
            <li><b style={{ color: "var(--ink)" }}>Chai payments</b> go straight to your UPI app. The site is not told about them.</li>
            <li><b style={{ color: "var(--ink)" }}>Files and what people type</b> never leave their device, so nobody can see them, not even you.</li>
            <li><b style={{ color: "var(--ink)" }}>People who say no</b> are not counted anywhere.</li>
          </ul>
          <div className="mt-4"><Out href="https://analytics.google.com/analytics/web/"><ChartNoAxesCombined size={15} />Open Google Analytics</Out></div>
        </Panel>
        <Panel title="Tools in each group">{f ? <Bars data={perGroup} onPick={(k) => setGroup(group === k ? "" : k)} /> : <Empty>{busy ? "Looking…" : "Nothing to show."}</Empty>}</Panel>
      </div>

      {f && (
        <Panel title={`Every tool${group ? `: ${group}` : ""}`} side={<span className="mono" style={{ color: "var(--soft)" }}>{shown.length}</span>}>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <label className="relative min-w-[200px] flex-1"><Glass size={15} className="absolute left-3 top-3" style={{ color: "var(--faint)" }} /><input className="nc-input" style={{ paddingLeft: 34 }} type="search" placeholder="Find a tool" aria-label="Find a tool" value={q} onChange={(e) => setQ(e.target.value)} /></label>
            <Seg name="Order" value={by} set={setBy} options={[["group", "By group"], ["name", "A to Z"], ["size", "Biggest first"]]} />
            {group && <button type="button" className="nc-btn" onClick={() => setGroup("")}>Show all groups</button>}
          </div>
          <div className="max-h-[460px] overflow-y-auto">
            {shown.map((t) => (
              <a key={t.id} className="nc-row flex items-center gap-3 px-2 py-2" href={`${SITE}/#/t/${t.id}`} target="_blank" rel="noreferrer">
                <span className="min-w-0 flex-1"><b className="block truncate">{t.name}</b><span className="block truncate" style={{ color: "var(--soft)" }}>{t.what}</span></span>
                <span className="nc-wide" style={{ color: "var(--faint)" }}>{nameOf[t.group]}</span>
                <span className="mono w-16 text-right text-[12.5px]" title="Size of the code file it is in">{t.bytes ? size(t.bytes) : "–"}</span>
              </a>
            ))}
            {!shown.length && <Empty>No tool with those words.</Empty>}
          </div>
          <p className="mt-3" style={{ color: "var(--faint)" }}>The size is the code file a tool lives in. Some tools share one file. The whole site is {num(f.files)} files, {size(f.bytes)}, and each part is only downloaded when it is needed.</p>
        </Panel>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-2">
        {f && (
          <Panel title="Your plan">
            <ul className="grid gap-1">
              {f.progress.map(([name, s, note]) => {
                const [word, Icon, color] = STATES[s];
                return <li key={name} className="flex items-start gap-3 py-1.5"><Icon size={17} className="mt-0.5 flex-none" style={{ color }} aria-hidden="true" /><span className="min-w-0 flex-1"><b className="block">{name}</b>{note && <span style={{ color: "var(--soft)" }}>{note}</span>}</span><span className="flex-none" style={{ color }}>{word}</span></li>;
              })}
            </ul>
          </Panel>
        )}
        {data && (
          <Panel title="Updates" side={data.repo && <span style={{ color: "var(--faint)" }}>Started {day(data.repo.made)}</span>}>
            {!data.commits && <Empty>GitHub did not answer. It allows 60 looks an hour, so try again later.</Empty>}
            {data.commits?.slice(0, all ? 30 : 8).map((c) => {
              const r = runOf(c.id);
              return (
                <a key={c.id} className="nc-row flex items-start gap-3 px-2 py-2" href={c.url} target="_blank" rel="noreferrer">
                  <GitCommitHorizontal size={17} className="mt-0.5 flex-none" style={{ color: "var(--faint)" }} />
                  <span className="min-w-0 flex-1"><b className="block break-words">{c.text}</b><span style={{ color: r && !["success", "running"].includes(r.state) ? "var(--amber)" : "var(--soft)" }}>{when(c.at)}{r ? r.state === "success" ? `, went live in ${Math.round(r.secs)} s` : r.state === "running" ? ", going live now" : ", did not go live by itself" : ""}{c.id === f?.commit && ". This is what visitors see now"}</span></span>
                </a>
              );
            })}
            {data.commits?.length > 8 && <button type="button" className="nc-btn mt-2" onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${data.commits.length}`}</button>}
            {data.repo && <p className="mt-3" style={{ color: "var(--faint)" }}>On GitHub: {data.repo.stars} {data.repo.stars === 1 ? "star" : "stars"}, {data.repo.forks} {data.repo.forks === 1 ? "copy" : "copies"}, {data.repo.issues} open {data.repo.issues === 1 ? "question" : "questions"}.</p>}
          </Panel>
        )}
      </div>
    </div>
  );
}
