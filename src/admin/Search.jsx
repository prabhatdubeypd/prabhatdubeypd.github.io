import { useEffect, useMemo, useRef, useState } from "react";
import { Search as Glass } from "lucide-react";
import { DESIGNS } from "../designs/registry";
import { pkOf, useContent } from "./content";
import { AREAS, SINGLE, TABLE_NAMES, fieldsOf, label, titleOf } from "./schema";

const text = (v) => (typeof v === "string" && !/^(https?:|\/)/.test(v) ? v : Array.isArray(v) ? v.join(" ") : "");
const SETTINGS = ["Count visits", "Record sessions", "Share of sessions recorded", "Keep recordings for", "Count my own visits", "Download backup"];

/** Everything that can be jumped to: { kind, name, more, to } */
function useThings(pages, inbox) {
  const { draft } = useContent();
  return useMemo(() => {
    const out = pages.map(([id, name]) => ({ kind: "Page", name, more: "", to: { page: id } }));
    for (const a of AREAS) {
      if (a.group) continue;
      out.push({ kind: "Site editor", name: a.name, more: "", to: { page: "editor", area: a.id } });
      for (const t of a.tables) {
        const to = { page: "editor", area: a.id, table: t };
        const kind = TABLE_NAMES[t] || a.name;
        if (SINGLE.has(t)) fieldsOf(t, draft[t], ["id", "key", ...(a.hide || [])]).forEach((f) => out.push({ kind, name: label(f.key), more: text(draft[t][0]?.[f.key]), to }));
        else for (const r of draft[t]) {
          const id = r[pkOf(r)];
          out.push({ kind, name: a.compact ? r.label || r.label_en || r.en || String(id).replace(/_/g, " ") : titleOf(r), more: Object.entries(r).filter(([k]) => !/^(id|key|status|device|kind|style|lang|categories|title_en|label_en|name_en)$/.test(k)).map(([, v]) => text(v)).filter(Boolean).join(" · "), to: a.compact ? { ...to, q: id } : { ...to, row: id } });
        }
      }
    }
    SETTINGS.forEach((name) => out.push({ kind: "Settings", name, more: "", to: { page: "settings" } }));
    DESIGNS.forEach((d) => out.push({ kind: "Design", name: d.name, more: d.note, to: { page: "designs" } }));
    inbox.forEach((m) => out.push({ kind: "Enquiry", name: m.name || m.email, more: [m.message, m.email, m.topic].filter(Boolean).join(" · "), to: { page: "inbox", mail: m.id } }));
    return out.map((x) => ({ ...x, low: x.name.toLowerCase(), all: `${x.name} ${x.kind} ${x.more}`.toLowerCase() }));
  }, [draft, pages, inbox]);
}

const score = (x, q, words) => {
  if (!words.every((w) => x.all.includes(w))) return 0;
  return (x.low === q ? 60 : x.low.startsWith(q) ? 40 : x.low.includes(q) ? 25 : words.every((w) => x.low.includes(w)) ? 15 : 1) + (x.kind === "Page" ? 8 : x.kind === "Action" ? 6 : x.kind === "Site editor" ? 4 : 0);
};

/** The few words around the match, so it is clear why a row is listed. */
function around(more, words) {
  const at = Math.max(0, ...words.map((w) => more.toLowerCase().indexOf(w)));
  return (at > 30 ? "…" : "") + more.slice(at > 30 ? at - 20 : 0, (at > 30 ? at - 20 : 0) + 110);
}

export default function Search({ pages, actions, inbox, open, onClose }) {
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const things = useThings(pages, inbox);
  const list = useRef(null);
  const before = useRef(document.activeElement);
  const found = useMemo(() => {
    const low = q.trim().toLowerCase();
    const acts = actions.map((a) => ({ ...a, kind: "Action", more: "", low: a.name.toLowerCase(), all: a.name.toLowerCase() }));
    if (!low) return [...acts, ...things.filter((x) => x.kind === "Page")];
    const words = low.split(/\s+/);
    return [...acts, ...things].map((x) => [score(x, low, words), x]).filter(([s]) => s).sort((a, b) => b[0] - a[0]).slice(0, 40).map(([, x]) => ({ ...x, hint: x.more && around(x.more, words) }));
  }, [q, things, actions]);
  useEffect(() => {
    const box = list.current;
    const row = box?.querySelector('[aria-selected="true"]');
    if (row) box.scrollTop = Math.min(Math.max(box.scrollTop, row.offsetTop + row.offsetHeight + 7 - box.clientHeight), Math.max(0, row.offsetTop - 7));
  }, [at, found]);
  useEffect(() => { const el = before.current; return () => el?.focus?.(); }, []);
  const pick = (x) => { onClose(); if (x.run) x.run(); else open(x.to); };
  const key = (e) => {
    if (e.key === "Escape") onClose();
    else if (e.key === "Enter" && found[at]) { e.preventDefault(); pick(found[at]); }
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setAt((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + found.length) % (found.length || 1)); }
    else if (e.key === "Tab") e.preventDefault(); // nothing else in here to reach
  };
  return (
    <div className="nc-find" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label="Quick search" onKeyDown={key}>
        <label><Glass size={18} style={{ color: "var(--faint)" }} />
          <input autoFocus role="combobox" aria-expanded="true" aria-controls="nc-found" aria-activedescendant={found[at] ? `nc-f${at}` : undefined} aria-label="Search the admin" placeholder="A page, project, text or setting" value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }} />
          <kbd className="mono">Esc</kbd></label>
        <div ref={list} id="nc-found" role="listbox" aria-label="Results" className="nc-found">
          {found.map((x, i) => (
            <div key={i} id={`nc-f${i}`} role="option" aria-selected={i === at} onPointerMove={() => { if (i !== at) setAt(i); }} onClick={() => pick(x)}>
              <span className="min-w-0 flex-1"><b className="block truncate">{x.name}</b>{x.hint && <small className="block truncate">{x.hint}</small>}</span><span className="flex-none text-[12px]" style={{ color: "var(--faint)" }}>{x.kind}</span>
            </div>
          ))}
          {!found.length && <p className="px-4 py-8 text-center" style={{ color: "var(--soft)" }}>Nothing matches “{q}”. Try one word of the text you are looking for.</p>}
        </div>
      </div>
    </div>
  );
}
