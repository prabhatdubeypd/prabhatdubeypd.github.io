import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, Copy, Download, LayoutGrid, Maximize2, Minimize2, Monitor, Plus, RotateCw, Search as Glass, Smartphone, Tablet, Trash2 } from "lucide-react";
import { db, download } from "./api";
import { Frame } from "./PipPreview";
import { addTemplate, forgetTemplates, openTemplate, removeTemplate } from "./templateFiles";
import { Empty, Panel, Seg, useSize } from "./ui";

/* Private: every website template, its whole prompt and a live preview. Read with the admin's login, never part of the public site. */
const size = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
const day = (d) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const Swatch = ({ colors = [] }) => <span className="flex h-12 w-16 flex-none overflow-hidden rounded-lg" aria-hidden="true">{colors.map((c) => <i key={c} className="flex-1" style={{ background: c }} />)}</span>;

function Live({ t }) {
  const [device, setDevice] = useState(() => (window.innerWidth < 700 ? "phone" : "both")), [src, setSrc] = useState(t.info.live || ""), [bad, setBad] = useState(""), [round, setRound] = useState(0), [big, setBig] = useState(false), [ref, { w, h }] = useSize();
  useEffect(() => {
    if (t.info.live || !t.bytes) return undefined;
    let on = true;
    openTemplate(t.id).then((u) => on && setSrc(u), (e) => on && setBad(e.message));
    return () => { on = false; };
  }, [t]);
  useEffect(() => { if (!big) return undefined; const f = (e) => { if (e.key === "Escape") setBig(false); }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, [big]);
  const frame = (d, fw, fh) => <Frame key={`${d}${round}`} title={`${t.name} on a ${d}`} device={d} src={src} w={fw} h={fh} />;
  return (
    <Panel title="Live preview" className={big ? "is-full" : ""}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Seg name="Screen size" value={device} set={setDevice} options={[["phone", "Phone", Smartphone], ["tablet", "Tablet", Tablet], ["desktop", "Computer", Monitor], ["both", "Computer and phone", LayoutGrid]]} />
        <div className="ml-auto flex">
          <button type="button" className="nc-icon" onClick={() => setRound(round + 1)} aria-label="Reload preview"><RotateCw size={16} /></button>
          <button type="button" className="nc-icon" onClick={() => setBig(!big)} aria-label={big ? "Make preview smaller" : "Fill the screen"}>{big ? <Minimize2 size={16} /> : <Maximize2 size={16} />}</button>
        </div>
      </div>
      <div ref={ref} className="relative" style={big ? { flex: 1, minHeight: 0 } : { height: "min(720px, 74vh)" }}>
        <div className="absolute inset-0 flex items-center justify-center gap-5">
          {!src ? <p role="status" style={{ color: bad ? "var(--amber)" : "var(--soft)" }}>{bad ? `The preview could not open: ${bad}` : t.bytes ? `Opening the preview (${size(t.bytes)})…` : "This one has no built site to show."}</p>
            : w > 0 && (device !== "both" ? frame(device, w - 14, h - 14) : <>{frame("desktop", w * 0.74 - 20, h - 14)}{frame("phone", w * 0.26 - 20, h - 14)}</>)}
        </div>
      </div>
    </Panel>
  );
}

function One({ t, back, gone }) {
  const [copied, setCopied] = useState(false), [sure, setSure] = useState(false), i = t.info;
  const copy = async () => { await navigator.clipboard.writeText(t.prompt); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  const facts = [["Original name", i.original], ["Kind", i.kind], ["Built with", i.stack?.join(", ")], ["What I changed", i.changed], ["Files in the prompt", i.files], ["Prompt length", `${t.prompt.length.toLocaleString("en-GB")} characters`], ["Pictures it downloads", i.media], ["Built site", t.bytes ? size(t.bytes) : null], ["Added", day(t.added_at)]].filter(([, v]) => v);
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="nc-btn" onClick={back}><ArrowLeft size={15} />All templates</button><h1>{t.name}</h1>
        <div className="flex gap-2 sm:ml-auto">
          <button type="button" className="nc-btn is-go" onClick={copy}>{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? "Copied" : "Copy prompt"}</button>
          <button type="button" className="nc-btn" onClick={() => download(`${t.id}-prompt.md`, t.prompt, "text/markdown")}><Download size={15} />Download</button>
        </div>
      </div>
      <Live key={t.id} t={t} />
      <div className="grid items-start gap-4 lg:grid-cols-[1fr_1.6fr]">
        <Panel title="Details">
          <p style={{ color: "var(--soft)" }}>{i.about}</p>
          <dl className="mt-4 grid gap-3">{facts.map(([k, v]) => <div key={k}><dt style={{ color: "var(--faint)" }}>{k}</dt><dd>{v}</dd></div>)}</dl>
          <button type="button" className="nc-btn mt-5" onClick={() => (sure ? gone(t) : setSure(true))}><Trash2 size={15} />{sure ? "Press again to delete it for good" : "Delete template"}</button>
        </Panel>
        <Panel title="Full prompt"><textarea className="nc-input mono text-[12px]" style={{ height: "min(620px, 70vh)", maxHeight: "none", fieldSizing: "fixed" }} readOnly spellCheck={false} aria-label={`Prompt of ${t.name}`} value={t.prompt} /></Panel>
      </div>
    </div>
  );
}

export default function Templates({ say }) {
  const [list, setList] = useState(null), [bad, setBad] = useState(""), [open, setOpen] = useState(null), [q, setQ] = useState(""), [busy, setBusy] = useState("");
  const read = useCallback(() => db.from("templates").select("*").order("added_at").order("name").then(({ data, error }) => {
    setBad(!error ? "" : /PGRST205|42P01/.test(error.code) ? "The database is not ready for templates yet. Run supabase/templates.sql in the Supabase SQL editor." : error.message);
    setList(data || []);
  }), []);
  useEffect(() => { read(); return () => { forgetTemplates(); }; }, [read]);
  const add = async (e) => {
    const files = [...e.target.files], wrong = [];
    e.target.value = "";
    for (const [i, f] of files.entries()) { setBusy(`Adding ${i + 1} of ${files.length}…`); try { await addTemplate(f); } catch (err) { wrong.push(`${f.name}: ${err.message}`); } }
    setBusy("");
    await forgetTemplates();
    await read();
    say(wrong.length ? `Not added. ${wrong.join(" ")}` : `${files.length} ${files.length === 1 ? "template" : "templates"} added.`);
  };
  const gone = async (t) => { try { await removeTemplate(t.id); setOpen(null); await read(); say(`${t.name} was deleted.`); } catch (e) { say(e.message); } };
  const shown = useMemo(() => { const words = q.toLowerCase().split(/\s+/).filter(Boolean); return (list || []).filter((t) => words.every((x) => `${t.name} ${t.info.original} ${t.info.kind} ${t.info.about}`.toLowerCase().includes(x))); }, [list, q]);
  const one = list?.find((t) => t.id === open);
  if (one) return <One t={one} back={() => setOpen(null)} gone={gone} />;
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1>Templates</h1><span style={{ color: "var(--soft)" }}>{list ? `${list.length} saved. Only you can see them.` : "Looking…"}</span>
        <label className="nc-btn is-go cursor-pointer sm:ml-auto"><Plus size={15} />{busy || "Add template files"}<input type="file" className="sr-only" accept=".tpl" multiple disabled={!!busy} onChange={add} /></label>
      </div>
      {bad && <Panel><p role="alert" style={{ color: "var(--amber)" }}>{bad}</p></Panel>}
      {list?.length > 0 && <label className="nc-chip" style={{ maxWidth: 360 }}><Glass size={15} /><input className="min-w-0 flex-1 bg-transparent outline-none" placeholder="Search templates" aria-label="Search templates" value={q} onChange={(e) => setQ(e.target.value)} /></label>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((t) => (
          <button key={t.id} type="button" className="nc-panel text-left" onClick={() => { setOpen(t.id); document.querySelector(".nc-page")?.scrollTo(0, 0); }}>
            <span className="flex items-center gap-4"><Swatch colors={t.info.colors} /><span className="min-w-0"><b className="block text-[16px]">{t.name}</b><span style={{ color: "var(--faint)" }}>{t.info.kind}</span></span></span>
            <span className="mt-3 block" style={{ color: "var(--soft)" }}>{t.info.about}</span>
          </button>
        ))}
      </div>
      {list && !shown.length && !bad && <Panel><Empty>{q ? "Nothing matches that." : "No templates yet."}</Empty></Panel>}
    </div>
  );
}
