import { useEffect, useState } from "react";
import { settle } from "../lib/back";
import { goBack, keepPlace, returning } from "../lib/place";

let done = !returning;
/** Remembers the place on the page, and opens there after a refresh. Until it stands there a plain sheet hides the jump. */
export default function KeepPlace() {
  const [sheet, setSheet] = useState(!done);
  useEffect(() => {
    let leave;
    const shown = () => setSheet(false);
    if (!done) { done = true; leave = goBack(returning, shown); setTimeout(shown, 1500); }
    const id = setTimeout(settle, 1200); // steps left over from windows that did not open again
    const stop = keepPlace();
    return () => { clearTimeout(id); stop(); leave?.(); };
  }, []);
  return sheet ? <div aria-hidden="true" className="fixed inset-0 z-[70] bg-bg" /> : null;
}
