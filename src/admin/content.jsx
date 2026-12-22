import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { CONTENT_TABLES, db, readAll } from "./api";

const Ctx = createContext(null);
export const useContent = () => useContext(Ctx);

export const pkOf = (row) => ("key" in row ? "key" : "id");
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
let temp = 0;

/** All site content: what is saved, and the unsaved draft the live preview shows. */
export function ContentProvider({ children }) {
  const [saved, setSaved] = useState(null);
  const [draft, setDraft] = useState(null);
  const [touched, setTouched] = useState([]); // tables edited since the page opened, in the preview's language
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      const lists = await Promise.all(CONTENT_TABLES.map(async (t) => {
        const rows = await readAll(() => db.from(t).select("*"));
        const by = rows[0] && ("sort" in rows[0] ? "sort" : pkOf(rows[0]));
        return [t, rows.sort((a, b) => (a[by] > b[by] ? 1 : a[by] < b[by] ? -1 : 0))];
      }));
      const all = Object.fromEntries(lists);
      setSaved(all);
      setDraft(all);
    } catch (e) { setError(e.message); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const change = useCallback((table, fn) => {
    setDraft((d) => ({ ...d, [table]: fn(d[table]) }));
    setTouched((t) => (t.includes(table) ? t : [...t, table]));
  }, []);

  const api = useMemo(() => {
    if (!draft) return null;
    const dirty = CONTENT_TABLES.filter((t) => draft[t] !== saved[t] && !same(draft[t], saved[t]));
    return {
      saved, draft, dirty, reload: load,
      tables: Object.fromEntries(touched.map((t) => [t, draft[t]])),
      set: (table, id, patch) => change(table, (rows) => rows.map((r) => (r[pkOf(r)] === id ? { ...r, ...patch } : r))),
      add: (table, from) => {
        const model = from || Object.fromEntries(Object.entries(saved[table][0] || {}).map(([k, v]) =>
          [k, Array.isArray(v) ? [] : k === "visible" || k === "enabled" ? true : ["kind", "status", "device", "style", "lang"].includes(k) ? v : typeof v === "boolean" ? false : null]));
        const pk = pkOf(model);
        const id = typeof saved[table][0]?.[pk] === "number" ? -(++temp) : `new-${++temp}`;
        const sort = Math.max(0, ...draft[table].map((r) => Number(r.sort) || 0)) + 1;
        change(table, (rows) => [...rows, { ...model, [pk]: id, ...("sort" in model ? { sort } : {}) }]);
        return id;
      },
      remove: (table, id) => change(table, (rows) => rows.filter((r) => r[pkOf(r)] !== id)),
      move: (table, id, by) => change(table, (rows) => {
        const list = [...rows];
        const i = list.findIndex((r) => r[pkOf(r)] === id);
        if (i + by < 0 || i + by >= list.length) return rows;
        [list[i], list[i + by]] = [list[i + by], list[i]];
        return list.map((r, n) => (r.sort === n + 1 ? r : { ...r, sort: n + 1 }));
      }),
      discard: () => setDraft(saved),
      /** Writes only what changed. Tables that fail stay unsaved; returns their messages. */
      save: async () => {
        const problems = [];
        for (const t of dirty) {
          const done = [];
          try {
            const pk = pkOf(draft[t][0] || saved[t][0]);
            const old = new Map(saved[t].map((r) => [r[pk], r]));
            for (const r of draft[t]) {
              const was = old.get(r[pk]);
              old.delete(r[pk]);
              if (was && same(was, r)) { done.push(r); continue; }
              let q;
              if (was) q = db.from(t).update(Object.fromEntries(Object.entries(r).filter(([k, v]) => !same(v, was[k])))).eq(pk, r[pk]);
              else {
                const row = { ...r };
                if (typeof row[pk] === "number") delete row[pk]; // the database gives it a number
                q = db.from(t).insert(row);
              }
              const { data, error: e } = await q.select();
              if (e) throw e;
              if (!data.length) throw new Error("the database refused the change (is this login an admin?)");
              done.push(data[0]);
            }
            for (const id of old.keys()) {
              const { error: e } = await db.from(t).delete().eq(pk, id);
              if (e) throw e;
            }
            setSaved((s) => ({ ...s, [t]: done }));
            setDraft((d) => ({ ...d, [t]: d[t] === draft[t] ? done : d[t] }));
          } catch (e) {
            problems.push(`${t.replace(/_/g, " ")}: ${e.message}`);
            // some rows may have been written before the failure: compare against what is really stored
            const { data } = await db.from(t).select("*").limit(1000);
            if (data) {
              const order = new Map(draft[t].map((r, i) => [r[pkOf(r)], i]));
              setSaved((s) => ({ ...s, [t]: data.sort((a, b) => (order.get(a[pkOf(a)]) ?? 1e6) - (order.get(b[pkOf(b)]) ?? 1e6)) }));
            }
          }
        }
        return problems;
      },
    };
  }, [draft, saved, touched, change, load]);

  if (error) return <p className="p-10" role="alert">Could not read the site content: {error}</p>;
  if (!api) return <p className="nc-label p-10">Reading the site…</p>;
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
