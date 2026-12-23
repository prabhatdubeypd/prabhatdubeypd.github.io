import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, Copy, Eye, EyeOff, Plus, Search, Trash2 } from "lucide-react";
import { pkOf, useContent } from "./content";
import Preview from "./Preview";
import { AREAS, FIXED, SINGLE, TABLE_NAMES, fieldsOf, titleOf } from "./schema";
import { Field, Helper, Input, Seg, Switch } from "./ui";

function Single({ table, hide }) {
  const { draft, set } = useContent();
  return draft[table].map((r) => (
    <div key={r[pkOf(r)]} className="nc-panel grid gap-4">
      {fieldsOf(table, draft[table], ["id", "key", ...(hide || [])]).map((f) => <Field key={f.key} table={table} field={f} row={r} set={(p) => set(table, r[pkOf(r)], p)} />)}
    </div>
  ));
}

/** One line per row: wording, colours, features. */
function Compact({ table, find = "" }) {
  const { draft, set } = useContent();
  const [q, setQ] = useState(find);
  const rows = draft[table].filter((r) => !q || JSON.stringify(r).toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="nc-panel">
      {(draft[table].length > 15 || find) && (
        <label className="relative mb-3 block"><Search size={15} className="absolute left-3 top-3" style={{ color: "var(--faint)" }} />
          <input className="nc-input" style={{ paddingLeft: 34 }} placeholder="Find a word or phrase" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      )}
      {rows.map((r) => {
        const id = r.key;
        const put = (p) => set(table, id, p);
        if (table === "features") return <div key={id} className="flex items-center justify-between gap-4 border-b py-2.5" style={{ borderColor: "var(--line)" }}><span>{r.label_en || id}</span><Switch on={r.enabled} set={(v) => put({ enabled: v })} name={r.label_en || id} /></div>;
        return (
          <div key={id} className="border-b py-3" style={{ borderColor: "var(--line)" }}>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-3 text-[12.5px]" style={{ color: "var(--soft)" }}>{(r.label || id).replace(/_/g, " ")}{"hi" in r && <Helper table={table} k="en" hi="hi" row={r} set={put} write={false} />}</div>
            <div className="grid gap-2 sm:grid-cols-2">
              {(table === "theme_colors" ? ["light", "dark"] : ["en", "hi"]).map((k) => (
                <Input key={k} table={table} field={{ key: `${id} ${k}` }} k={k} type={table === "theme_colors" ? "color" : (r[k] || "").length > 60 ? "long" : "text"} value={r[k]} set={(v) => put({ [k]: v })} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function List({ table, onOpen, start = null }) {
  const { draft, set, add, remove, move } = useContent();
  const [open, setOpen] = useState(start);
  const first = useRef(null);
  useEffect(() => {
    // not scrollIntoView: that would also push the whole console up
    const box = first.current?.closest(".nc-scroll");
    if (box) box.scrollTop += first.current.getBoundingClientRect().top - box.getBoundingClientRect().top - 12;
  }, []);
  const [q, setQ] = useState("");
  const [sure, setSure] = useState(null);
  const rows = draft[table];
  const fields = fieldsOf(table, rows);
  const fixed = FIXED.has(table);
  const onKey = rows[0] && ("visible" in rows[0] ? "visible" : "enabled" in rows[0] ? "enabled" : null);
  const toggle = (id, row) => { setOpen(open === id ? null : id); if (open !== id) onOpen?.(row); };
  return (
    <div className="nc-panel">
      <div className="mb-3 flex gap-2">
        <input className="nc-input" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        {!fixed && <button type="button" className="nc-btn" onClick={() => { setQ(""); setOpen(add(table)); }}><Plus size={15} />Add</button>}
      </div>
      {rows.map((r, i) => {
        const pk = pkOf(r);
        const id = r[pk];
        if (q && !JSON.stringify(r).toLowerCase().includes(q.toLowerCase())) return null;
        const isNew = typeof id === "string" ? id.startsWith("new-") : id < 0;
        const shown = open === id;
        return (
          <div key={id} ref={start != null && id === start ? first : undefined} className="border-b" style={{ borderColor: "var(--line)" }}>
            <div className="flex items-center">
              <button type="button" className="nc-row flex min-w-0 flex-1 items-center gap-2 px-2 py-3" onClick={() => toggle(id, r)} aria-expanded={shown}>
                <ChevronDown size={15} className="flex-none transition-transform" style={{ transform: shown ? "" : "rotate(-90deg)", color: "var(--faint)" }} />
                <span className="truncate" style={{ opacity: onKey && !r[onKey] ? 0.5 : 1 }}>{isNew ? "New: " : ""}{titleOf(r)}</span>
                {r.kind && <span className="ml-auto text-[12px]" style={{ color: "var(--faint)" }}>{r.kind}</span>}
              </button>
              {onKey && <button type="button" className="nc-icon" onClick={() => set(table, id, { [onKey]: !r[onKey] })} aria-label={r[onKey] ? "Hide" : "Show"}>{r[onKey] ? <Eye size={15} /> : <EyeOff size={15} />}</button>}
              {"sort" in r && !q && <>
                <button type="button" className="nc-icon" disabled={!i} onClick={() => move(table, id, -1)} aria-label="Move up"><ArrowUp size={15} /></button>
                <button type="button" className="nc-icon" disabled={i === rows.length - 1} onClick={() => move(table, id, 1)} aria-label="Move down"><ArrowDown size={15} /></button>
              </>}
            </div>
            {shown && (
              <div className="grid gap-4 px-2 pb-5 pt-2">
                {fields.filter((f) => f.key !== onKey).map((f) => (
                  <Field key={f.key} table={table} field={f} row={r} categories={draft.categories}
                    locked={f.key === pk && (typeof id === "number" || !isNew)}
                    set={(p) => { set(table, id, p); if (pk in p) setOpen(p[pk]); }} />
                ))}
                {!fixed && (
                  <div className="flex gap-2">
                    <button type="button" className="nc-btn" onClick={() => setOpen(add(table, r))}><Copy size={14} />Duplicate</button>
                    <button type="button" className="nc-btn" style={{ color: "#ff8a80" }} onBlur={() => setSure(null)} onClick={() => { if (sure === id) { remove(table, id); setOpen(null); } else setSure(id); }}><Trash2 size={14} />{sure === id ? "Click again to delete" : "Delete"}</button>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** `target` opens it at one place: { area, table, row, q }. */
export default function Editor({ target }) {
  const { tables, dirty } = useContent();
  const [id, setId] = useState(target?.area || "profile");
  const [side, setSide] = useState("form");
  const area = AREAS.find((a) => a.id === id);
  const [action, setAction] = useState(() => (area.open ? { open: area.open } : { goto: area.goto || "home" }));
  const [sub, setSub] = useState(target?.table || null);
  const here = target?.area === id && (!target.table || target.table === (sub || area.tables[0])) ? target : null;
  const pick = (a) => { setId(a.id); setSub(null); setAction(a.goto ? { goto: a.goto } : a.open ? { open: a.open } : { goto: "home" }); };
  const path = area.path || (area.design ? `/?preview=1&design=${area.design}` : "/?preview=1");
  const table = area.tables.includes(sub) ? sub : area.tables[0];
  const drafts = useMemo(() => tables, [tables]);
  return (
    <div className="nc-editor" data-side={side}>
      <nav className="nc-areas nc-scroll" aria-label="Parts of the site">
        {AREAS.map((a) => a.group ? <p key={a.group} className="nc-label mb-1 mt-4 px-3 first:mt-0">{a.group}</p> : (
          <button key={a.id} type="button" className={`nc-row px-3 py-2 ${a.id === id ? "is-on" : ""}`} aria-current={a.id === id} onClick={() => pick(a)}>
            {a.name}{a.tables.some((t) => dirty.includes(t)) && <span className="ml-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle" style={{ background: "var(--red)" }} title="Unsaved" />}
          </button>
        ))}
      </nav>
      <div className="nc-side-form nc-scroll">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <h1>{area.name}</h1>
          <div className="nc-sides ml-auto"><Seg name="View" value={side} set={setSide} options={[["form", "Edit"], ["preview", "Preview"]]} /></div>
        </div>
        {area.note && <p className="mb-3" style={{ color: "var(--soft)" }}>{area.note}</p>}
        {area.tables.length > 1 && <div className="mb-3"><Seg name="Part" value={table} set={setSub} options={area.tables.map((t) => [t, TABLE_NAMES[t]])} /></div>}
        {area.compact ? <Compact key={table} table={table} find={here?.q} /> : SINGLE.has(table) ? <Single key={table} table={table} hide={area.hide} /> : (
          <List key={table} table={table} start={here?.row} onOpen={area.openBook ? (r) => { if (r.categories?.[0]) setAction({ open: "open-book", detail: r.categories[0] }); } : undefined} />
        )}
      </div>
      <div className="nc-side-preview">
        <div className="nc-sides mb-2"><Seg name="View" value={side} set={setSide} options={[["form", "Edit"], ["preview", "Preview"]]} /></div>
        <Preview path={path} tables={drafts} action={action} />
      </div>
    </div>
  );
}
