import { useEffect, useRef } from "react";
import { isPreview } from "./preview";

/* The Back button of a phone closes what is open on top (a book, a card, a form) and does not leave the page.
   Every open window owns one step in the browser's history, counted in history.state.layer. */
const stack = []; // how to close each open window, the newest last
const steps = () => window.history.state?.layer || 0;
let ours = false; // the step back that is coming was made here, not by the visitor
let due = 0;

/** Brings the history in line with the windows that are open. Waits a moment: often one closes as the next one opens. */
export function settle() {
  clearTimeout(due);
  due = setTimeout(() => {
    const more = stack.length - steps();
    if (more < 0) { ours = true; window.history.go(more); }
    for (let i = 0; i < more; i++) window.history.pushState({ ...window.history.state, layer: steps() + 1 }, "");
  }, 30);
}
if (!isPreview) window.addEventListener("popstate", () => {
  if (ours) { ours = false; if (stack.length !== steps()) settle(); return; }
  while (stack.length > steps()) stack.pop()();
  if (steps() > stack.length) settle(); // the forward button cannot open a window again
});

/** `close` runs when the visitor goes back while `open` is true. */
export function useBack(open, close) {
  const last = useRef(close);
  useEffect(() => { last.current = close; });
  useEffect(() => {
    if (!open || isPreview) return undefined;
    const me = () => last.current();
    stack.push(me);
    settle();
    return () => { const i = stack.indexOf(me); if (i >= 0) { stack.splice(i, 1); settle(); } };
  }, [open]);
}
