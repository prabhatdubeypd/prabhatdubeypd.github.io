import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AudioLines, Bot, ChartNoAxesCombined, Clapperboard, Construction, ExternalLink, Eye, HeartPulse, Images, Inbox as InboxIcon, LayoutDashboard, LayoutTemplate, LogOut, Palette, PencilLine, Search as Glass, SlidersHorizontal } from "lucide-react";
import "./admin.css";
import { soonState } from "../lib/backSoon";
import { designById } from "../designs/registry";
import { designNow } from "../lib/week";
import { db } from "./api";
import { ContentProvider, useContent } from "./content";
import Designs from "./Designs";
import Editor from "./Editor";
import Health from "./Health";
import { checkSite, lastCheck } from "./checks";
import { Files, Inbox, Overview, Settings } from "./Pages";
import Search from "./Search";
import Soon from "./Soon";
import { forgetTemplates } from "./templateFiles";
import { Switch } from "./ui";

const Analytics = lazy(() => import("./Analytics"));
const Pip = lazy(() => import("./Pip"));
const Dhruv = lazy(() => import("./Dhruv"));
const Templates = lazy(() => import("./Templates"));
const Recorder = lazy(() => import("./Recorder"));
const FONTS = "https://fonts.googleapis.com/css2?family=Red+Hat+Display:wght@400;500;600;700&family=Red+Hat+Mono:wght@400;500&display=swap";
const PAGES = [
  ["overview", "Overview", LayoutDashboard], ["analytics", "Analytics", ChartNoAxesCombined], ["editor", "Site editor", PencilLine],
  ["designs", "Designs", Palette], ["templates", "Templates", LayoutTemplate], ["pip", "Pip Lab", Bot], ["dhruv", "Dhruv", AudioLines], ["video", "Video", Clapperboard], ["soon", "Back soon", Construction], ["inbox", "Enquiries", InboxIcon], ["files", "Files", Images], ["health", "Site health", HeartPulse], ["settings", "Settings", SlidersHorizontal],
];

const Logo = () => (
  <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
    <defs><linearGradient id="nclg" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ff6a5c" /><stop offset="1" stopColor="#c8160c" /></linearGradient></defs>
    <rect width="30" height="30" rx="9" fill="url(#nclg)" /><path d="M6 21 A9 9 0 0 1 24 21 Z" fill="#1a0504" /><path d="M14.2 12.2 L15.8 12.2 L16.6 21 L13.4 21 Z" fill="url(#nclg)" /><circle cx="21.5" cy="8" r="1.4" fill="#fff" />
  </svg>
);

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const id = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(id); }, []);
  return <span className="nc-chip mono nc-wide text-[12px]">{now.toLocaleTimeString("en-GB")}</span>;
}

/** Checks the site when the admin is opened and the last look is more than half a day old. */
function useHealth(saved) {
  const [result, setResult] = useState(lastCheck);
  const [step, setStep] = useState("");
  const now = useRef(saved);
  const busy = useRef(false);
  useEffect(() => { now.current = saved; }, [saved]);
  const run = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setResult(await checkSite(now.current, setStep));
    setStep("");
    busy.current = false;
  }, []);
  useEffect(() => {
    if (Date.now() - (lastCheck()?.at || 0) < 12 * 36e5) return undefined;
    const id = setTimeout(run, 5000);
    return () => clearTimeout(id);
  }, [run]);
  return { result, step, run };
}

function Console({ night, setNight }) {
  const [page, setPage] = useState(() => (PAGES.some(([id]) => id === location.hash.slice(1)) ? location.hash.slice(1) : "overview"));
  const [visit, setVisit] = useState(null);
  const [target, setTarget] = useState(null); // where in the page to start: { n, area, table, row, q, mail }
  const [finding, setFinding] = useState(false);
  const [inbox, setInbox] = useState([]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 15e3); return () => clearInterval(id); }, []);
  const { dirty, save, discard, saved } = useContent();
  const health = useHealth(saved);
  const broken = health.result?.items.filter((i) => i.level === "bad").length || 0;

  const say = useCallback((text) => setNote(String(text)), []);
  useEffect(() => { if (!note) return undefined; const id = setTimeout(() => setNote(""), 6000); return () => clearTimeout(id); }, [note]);
  const readInbox = useCallback(() => db.from("inquiries").select("*").order("created_at", { ascending: false }).limit(500).then(({ data, error }) => (error ? say(error.message) : setInbox(data))), [say]);
  useEffect(() => { readInbox(); const id = setInterval(readInbox, 60e3); return () => clearInterval(id); }, [readInbox]);
  useEffect(() => {
    if (!dirty.length) return undefined;
    const warn = (e) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty.length]);

  const go = useCallback((id) => { setPage(id); setVisit(null); setTarget(null); history.replaceState(null, "", `${location.pathname}${location.search}#${id}`); }, []);
  const openVisit = useCallback((id) => { go("analytics"); setVisit(id); }, [go]);
  const open = useCallback((to) => {
    go(to.page);
    setTarget((t) => ({ ...to, n: (t?.n || 0) + Math.random() })); // a new number starts the page afresh
    if (to.mail) db.from("inquiries").update({ seen: true }).eq("id", to.mail).then(readInbox);
  }, [go, readInbox]);
  useEffect(() => {
    const key = (e) => { if (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey) && !document.querySelector(".nc-studio")) { e.preventDefault(); setFinding((v) => !v); } };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const saver = useRef(null);
  const doSave = async () => {
    setBusy(true);
    const bad = await save();
    setNow(Date.now());
    setBusy(false);
    say(bad.length ? `Not everything was saved. ${bad.join(" ")}` : "Saved. The site is updated.");
  };
  useEffect(() => { saver.current = doSave; });
  const actions = useMemo(() => [
    ...(dirty.length ? [{ name: "Save and publish", run: () => saver.current() }] : []),
    { name: "Record a video", run: () => go("video") }, { name: "Check the site now", run: () => { go("health"); health.run(); } },
    { name: night ? "Turn night vision off" : "Turn night vision on", run: () => setNight(!night) }, { name: "Open the site in a new tab", run: () => window.open("/", "_blank", "noopener") }, { name: "Open Pip Lab", run: () => window.open("https://lab.prabhatdubey.com", "_blank", "noopener") },
  ], [dirty.length, go, health.run, night, setNight]); // eslint-disable-line react-hooks/exhaustive-deps
  const closed = soonState(saved.site_settings[0].design_options?.maintenance || {}, now) === "soon";
  const fresh = inbox.filter((m) => !m.seen).length;

  return (
    <div className="nc-body">
      <header className="nc-top">
        <Logo /><b className="text-[17px] tracking-tight">{saved.profile[0]?.name_en || "Site"}</b>
        <div className="ml-auto flex items-center gap-2">
          {closed && <button type="button" className="nc-chip" style={{ color: "var(--amber)" }} onClick={() => go("soon")}><Construction size={14} />Site closed</button>}
          <button type="button" className="nc-chip" onClick={() => setFinding(true)} aria-label="Quick search (Ctrl+K)"><Glass size={15} /><span className="nc-wide">Search</span><kbd className="mono nc-wide text-[11px]" style={{ color: "var(--faint)" }}>Ctrl K</kbd></button>
          <Clock />
          <span className="nc-chip nc-wide" style={{ paddingRight: 7 }}><Eye size={15} />Night vision<Switch name="Night vision (N)" on={night} set={setNight} /></span>
          <a className="nc-chip" href="/" target="_blank" rel="noreferrer"><ExternalLink size={14} />Open site</a>
          <button type="button" className="nc-chip" onClick={() => { if (!dirty.length || confirm("Leave without saving your changes?")) { forgetTemplates(); db.auth.signOut(); } }} aria-label="Sign out"><LogOut size={15} /></button>
        </div>
      </header>
      <div className="nc-main">
        <nav className="nc-nav" aria-label="Admin">
          {PAGES.map(([id, name, Icon]) => (
            <button key={id} type="button" aria-current={page === id ? "page" : undefined} onClick={() => go(id)}>
              <Icon size={17} />{name}{id === "inbox" && fresh > 0 && <span className="mono ml-auto rounded-full px-1.5 text-[11px] max-lg:absolute max-lg:right-1 max-lg:top-1" style={{ background: "var(--red)", color: "#1a0504" }}>{fresh}</span>}
              {id === "health" && broken > 0 && <span className="mono ml-auto rounded-full px-1.5 text-[11px] max-lg:absolute max-lg:right-1 max-lg:top-1" style={{ background: "var(--red)", color: "#1a0504" }}>{broken}</span>}
            </button>
          ))}
        </nav>
        <main className="nc-page">
          {page === "overview" && <Overview inbox={inbox} go={go} openVisit={openVisit} health={health.result} />}
          {page === "analytics" && <Suspense fallback={null}><Analytics key={visit} current={designById(designNow(saved.site_settings[0])).id} open={visit} /></Suspense>}
          {page === "editor" && <Editor key={target?.n} target={target} />}
          {page === "designs" && <Designs />}
          {page === "pip" && <Suspense fallback={null}><Pip /></Suspense>}
          {page === "dhruv" && <Suspense fallback={null}><Dhruv /></Suspense>}
          {page === "templates" && <Suspense fallback={null}><Templates say={say} /></Suspense>}
          {page === "video" && <Suspense fallback={null}><Recorder /></Suspense>}
          {page === "soon" && <Soon />}
          {page === "inbox" && <Inbox key={target?.n} start={target?.mail} inbox={inbox} reload={readInbox} say={say} />}
          {page === "files" && <Files say={say} />}
          {page === "health" && <Health health={health} open={open} />}
          {page === "settings" && <Settings />}
        </main>
      </div>
      {dirty.length > 0 && (
        <div className="nc-savebar">
          <span>Unsaved changes</span>
          <button type="button" className="nc-btn" onClick={discard} disabled={busy}>Discard</button>
          <button type="button" className="nc-btn is-go" onClick={doSave} disabled={busy}>{busy ? "Saving…" : "Save and publish"}</button>
        </div>
      )}
      {finding && <Search pages={PAGES} actions={actions} inbox={inbox} open={open} onClose={() => setFinding(false)} />}
      {note && <div className="nc-toast" role="status">{note}</div>}
    </div>
  );
}

function SignIn({ problem }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const { error: err } = await db.auth.signInWithPassword({ email, password });
    setBusy(false);
    setError(err ? err.message : "");
  };
  return (
    <div className="absolute inset-0 grid place-items-center overflow-y-auto p-5">
      <form className="nc-panel w-full max-w-[380px]" style={{ padding: 28 }} onSubmit={submit}>
        <Logo />
        <h1 className="mt-5">Sign in</h1>
        <label className="mt-5 block"><span className="mb-1.5 block" style={{ color: "var(--soft)" }}>Email</span><input className="nc-input" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="mt-4 block"><span className="mb-1.5 block" style={{ color: "var(--soft)" }}>Password</span><input className="nc-input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {(error || problem) && <p role="alert" className="mt-4" style={{ color: "var(--amber)" }}>{error || problem}</p>}
        <button type="submit" className="nc-btn is-go mt-6 w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </div>
  );
}

export default function Admin() {
  const [state, setState] = useState("wait"); // wait, out, in
  const [problem, setProblem] = useState("");
  const [night, setNight] = useState(false);

  useEffect(() => {
    document.title = "Admin";
    Object.assign(document.documentElement.style, { scrollbarGutter: "auto", background: "#050303" });
    document.head.append(
      Object.assign(document.createElement("link"), { rel: "stylesheet", href: FONTS }),
      Object.assign(document.createElement("meta"), { name: "robots", content: "noindex, nofollow" })
    );
    const key = (e) => { if (e.key.toLowerCase() === "n" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest("input,textarea,select")) setNight((v) => !v); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  useEffect(() => {
    const check = async (session) => {
      if (!session) { setState("out"); return; }
      const { data, error } = await db.rpc("is_admin");
      if (data === true) {
        try { if (localStorage.getItem("kg_owner") == null) localStorage.setItem("kg_owner", "1"); } catch { /* ignore */ }
        setProblem("");
        setState("in");
        return;
      }
      setProblem(!error ? "This login is not an admin yet. Add it to the admins table (step 2 in supabase/admin-setup.sql)."
        : error.code === "PGRST202" ? "The database is not set up yet. Run supabase/admin-setup.sql in the Supabase SQL editor." : error.message);
      await db.auth.signOut({ scope: "local" });
    };
    // Supabase must not be called from inside this callback, so the check runs just after it
    const { data } = db.auth.onAuthStateChange((event, session) => { if (event !== "TOKEN_REFRESHED") setTimeout(() => check(session)); });
    return () => data.subscription.unsubscribe();
  }, []);

  return (
    <div className="nc" style={night ? { filter: "url(#nc-night)" } : undefined}>
      <svg width="0" height="0" className="absolute" aria-hidden="true"><filter id="nc-night" colorInterpolationFilters="sRGB"><feColorMatrix values=".42 .5 .2 0 0  .05 .07 .02 0 0  .03 .04 .02 0 0  0 0 0 1 0" /></filter></svg>
      <div className="nc-back" />
      {state === "out" && <SignIn problem={problem} />}
      {state === "in" && <ContentProvider><Console night={night} setNight={setNight} /><div className="nc-door is-l" /><div className="nc-door is-r" /></ContentProvider>}
      <div className="nc-led" />
    </div>
  );
}
