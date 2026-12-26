import { isPreview } from "./preview";

/* Where the visitor was: the spot on the page and the open book. A refresh, or coming back from another site, opens there again.
   Kept for this tab only and never sent anywhere. */
const KEY = "kg_place";
const here = () => window.location.pathname + window.location.search;
const kept = (() => {
  if (isPreview) return null;
  try {
    const type = performance.getEntriesByType("navigation")[0]?.type;
    const p = JSON.parse(sessionStorage.getItem(KEY));
    return (type === "reload" || type === "back_forward") && p?.at === here() ? p : null;
  } catch { return null; }
})();
/** This page was open here a moment ago: no loading screen again. */
export const again = !!kept;
/** The place to open again, or null for an ordinary visit and for somebody who was at the top. */
export const returning = kept && (kept.y > 40 || kept.book != null) ? kept : null;
// the browser would try before the content is here, and stay at the top
if (returning) window.history.scrollRestoration = "manual";

const parts = () => [...document.querySelectorAll("section[id], footer[id]")];
/** The part of an open window that scrolls. */
const inner = () => [...document.querySelectorAll('[role="dialog"], [role="dialog"] *, [data-inner]')]
  .map((el) => [Math.max(el.scrollHeight - el.clientHeight, el.scrollWidth - el.clientWidth), el])
  .filter(([room, el]) => room > 40 && /auto|scroll/.test(getComputedStyle(el).overflow)).sort((a, b) => b[0] - a[0])[0]?.[1];

let book = null;
function save() {
  const y = Math.round(window.scrollY), at = parts().filter((el) => el.getBoundingClientRect().top <= 60).at(-1), box = book != null && inner();
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ at: here(), y, book, in: box ? [box.scrollLeft, box.scrollTop] : null, part: at ? [at.id, Math.round(-at.getBoundingClientRect().top)] : null }));
  } catch { /* storage is off */ }
}
/** Starts to remember the place. Returns how to stop. */
export function keepPlace() {
  let id = 0;
  const soon = () => { clearTimeout(id); id = setTimeout(save, 400); };
  const onBook = (e) => { book = e.detail ?? null; soon(); };
  const list = [[window, "scroll", soon, true], [window, "book-active", onBook], [window, "pagehide", save], [document, "visibilitychange", save]];
  list.forEach(([t, n, f, o]) => t.addEventListener(n, f, o));
  return () => { clearTimeout(id); list.forEach(([t, n, f, o]) => t.removeEventListener(n, f, o)); };
}

/** Goes back to the place. The page can still grow for a moment, so it holds on until it is steady or somebody scrolls. */
export function goBack({ y, part, book: id, in: box }, shown) {
  let off = false, steady = 0, first = 0, last = NaN;
  const t0 = performance.now(), touch = ["wheel", "touchmove", "keydown", "pointerdown"];
  const stop = () => {
    if (off) return;
    off = true;
    touch.forEach((n) => window.removeEventListener(n, stop, true));
    window.history.scrollRestoration = "auto";
    shown();
  };
  touch.forEach((n) => window.addEventListener(n, stop, { capture: true, passive: true }));
  if (id != null) window.dispatchEvent(new CustomEvent("open-book", { detail: id }));
  const step = () => {
    if (off) return;
    const el = part && document.getElementById(part[0]);
    const goal = Math.round(el ? el.getBoundingClientRect().top + window.scrollY + part[1] : y);
    if (Math.abs(window.scrollY - goal) > 1) window.scrollTo({ top: goal, behavior: "instant" });
    const b = id != null && box && inner();
    if (b && (Math.abs(b.scrollTop - box[1]) > 1 || Math.abs(b.scrollLeft - box[0]) > 1)) b.scrollTo({ left: box[0], top: box[1], behavior: "instant" });
    const now = performance.now(), fits = Math.abs(window.scrollY - goal) < 3 && (id == null || !box || b);
    if (fits && !first) { first = now; shown(); }
    steady = fits && goal === last ? steady + 1 : 0;
    last = goal;
    if (steady > 45 || now - t0 > 3000) stop(); else requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  return stop;
}
