import { useEffect, useRef, useState } from "react";
import { ExternalLink, Languages, Sparkles, Undo2, Upload } from "lucide-react";
import { askAI } from "./ai";
import { upload } from "./api";
import { choicesOf, label } from "./schema";

export const Switch = ({ on, set, name }) => (
  <button type="button" role="switch" aria-checked={!!on} aria-label={name} className="nc-switch" onClick={() => set(!on)} />
);

export const Seg = ({ value, set, options, name }) => (
  <div className="nc-seg" role="group" aria-label={name}>
    {options.map(([v, text, Icon]) => (
      <button key={v} type="button" aria-pressed={value === v} onClick={() => set(v)}>{Icon && <Icon size={14} />}{text}</button>
    ))}
  </div>
);

export const Panel = ({ title, side, className = "", children }) => (
  <section className={`nc-panel ${className}`}>
    {title && <div className="mb-3 flex items-center justify-between gap-3"><h2 className="nc-label">{title}</h2>{side}</div>}
    {children}
  </section>
);

export const Empty = ({ children }) => <p className="py-6 text-center" style={{ color: "var(--faint)" }}>{children}</p>;

/** Size of an element, kept up to date. */
export function useSize() {
  const ref = useRef(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    if (!ref.current) return undefined;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, size];
}

function FileField({ type, value, set }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pick = async (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    setBusy(true);
    setError("");
    try { set(await upload(f)); } catch (err) { setError(err.message); }
    setBusy(false);
  };
  const accept = { image: "image/*", video: "video/*" }[type];
  return (
    <div>
      <div className="flex gap-2">
        {type === "image" && value && <img src={value} alt="" className="h-10 w-10 flex-none rounded-lg object-cover" />}
        <input className="nc-input" value={value || ""} placeholder="Link, or upload a file" onChange={(e) => set(e.target.value || null)} />
        <label className="nc-btn cursor-pointer"><Upload size={15} />{busy ? "Uploading…" : "Upload"}<input type="file" className="sr-only" accept={accept} onChange={pick} disabled={busy} /></label>
        {/^https?:/.test(value || "") && <a className="nc-icon" href={value} target="_blank" rel="noreferrer" aria-label="Open file"><ExternalLink size={15} /></a>}
      </div>
      {error && <p role="alert" className="mt-1" style={{ color: "var(--amber)" }}>{error}</p>}
    </div>
  );
}

/** Text that is parsed on the way out (JSON): keeps what you type until it is valid. */
function JsonField({ value, set }) {
  const [text, setText] = useState(() => JSON.stringify(value, null, 2));
  const [bad, setBad] = useState(false);
  return (
    <>
      <textarea className="nc-input mono text-[12px]" value={text} spellCheck={false} onChange={(e) => {
        setText(e.target.value);
        try { set(JSON.parse(e.target.value)); setBad(false); } catch { setBad(true); }
      }} />
      {bad && <p style={{ color: "var(--amber)" }}>Not valid yet, so this change is not kept.</p>}
    </>
  );
}

export function Input({ table, field, k, type, value, set, categories }) {
  const props = { className: "nc-input", "aria-label": `${label(field.key)}${k.endsWith("hi") ? " (Hindi)" : ""}` };
  const text = (e) => set(e.target.value === "" ? null : e.target.value);
  switch (type) {
    case "bool": return <Switch on={value} set={set} name={label(field.key)} />;
    case "number": return <input {...props} type="number" step="any" value={value ?? ""} onChange={(e) => set(e.target.value === "" ? null : Number(e.target.value))} />;
    case "long": return <textarea {...props} value={value || ""} onChange={text} />;
    case "code": return <textarea {...props} className="nc-input mono text-[12px]" spellCheck={k.startsWith("body")} value={value || ""} onChange={text} />;
    case "list": return <textarea {...props} placeholder="One per line" value={(value || []).join("\n")} onChange={(e) => set(e.target.value ? e.target.value.split("\n") : [])} />;
    case "json": return <JsonField value={value} set={set} />;
    case "choice": return (
      <select {...props} value={value || ""} onChange={text}>
        {[...new Set([...choicesOf(table, k), value].filter(Boolean))].map((o) => <option key={o}>{o}</option>)}
      </select>
    );
    case "categories": return (
      <div className="nc-seg">
        {categories.map((c) => {
          const on = (value || []).includes(c.id);
          return <button key={c.id} type="button" aria-pressed={on} onClick={() => set(on ? value.filter((x) => x !== c.id) : [...(value || []), c.id])}>{c.name_en}</button>;
        })}
      </div>
    );
    case "color": return (
      <div className="flex gap-2">
        <input type="color" aria-label={`Pick ${label(field.key)}`} className="h-10 w-12 flex-none rounded-lg bg-transparent" value={/^#[0-9a-f]{6}$/i.test(value || "") ? value : "#000000"} onChange={text} />
        <input {...props} value={value || ""} onChange={text} />
      </div>
    );
    case "image": case "video": case "file": return <FileField type={type} value={value} set={set} />;
    default: return <input {...props} value={value ?? ""} onChange={text} />;
  }
}

/** Lets the AI write, improve or translate a text. What it gives is a draft: nothing is saved by it. */
export function Helper({ table, k, hi, long, row, set, write = true }) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [was, setWas] = useState(null); // the text before, for undo
  const now = String(row[k] || "").trim();
  const run = async (what) => {
    setBusy(what);
    setError("");
    try {
      const facts = Object.fromEntries(Object.entries(row).filter(([key, v]) => v != null && v !== "" && !/^(id|sort|visible|created_at|updated_at)$|_hi$|(image|video|photo|cover)_url$/.test(key)));
      const text = what === "translate" ? await askAI("translate", { text: now }) : await askAI("write", { kind: table.replace(/s$/, "").replace(/_/g, " "), field: label(k), long, facts, current: now });
      const to = what === "translate" ? hi : k;
      setWas({ [to]: row[to] });
      set({ [to]: text });
    } catch (e) { setError(e.message); }
    setBusy("");
  };
  if (!write && !now) return null;
  return (
    <>
      <span className="nc-help">
        {was && !busy && <button type="button" onClick={() => { set(was); setWas(null); }}><Undo2 size={13} />Undo</button>}
        {write && <button type="button" disabled={!!busy} onClick={() => run("write")}><Sparkles size={13} />{busy === "write" ? "Writing…" : now ? "Improve" : "Write"}</button>}
        {hi && now && <button type="button" disabled={!!busy} onClick={() => run("translate")}><Languages size={13} />{busy === "translate" ? "Translating…" : "Translate to Hindi"}</button>}
      </span>
      {error && <span role="alert" className="block w-full" style={{ color: "var(--amber)" }}>{error}</span>}
    </>
  );
}

/** One field, or its English and Hindi versions together. */
export function Field({ table, field, row, set, locked, categories }) {
  const one = (k) => <Input table={table} field={field} k={k} type={field.type} value={row[k]} set={(v) => set({ [k]: v })} categories={categories} />;
  if (locked) return null;
  if (field.type === "bool")
    return <div className="flex items-center justify-between gap-4 py-1"><span>{label(field.key)}</span>{one(field.key)}</div>;
  return (
    <div>
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-3" style={{ color: "var(--soft)" }}>{label(field.key)}
        {(field.type === "long" || (field.hi && field.type === "text")) && <Helper table={table} k={field.key} hi={field.hi} long={field.type === "long"} write={field.type === "long"} row={row} set={set} />}
      </div>
      {one(field.key)}
      {field.hi && <div className="mt-1.5 flex items-start gap-2"><span className="mt-2.5 w-6 flex-none text-[12px]" style={{ color: "var(--faint)" }}>हिं</span><div className="flex-1">{one(field.hi)}</div></div>}
    </div>
  );
}
