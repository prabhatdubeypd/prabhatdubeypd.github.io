import { supabase } from "./supabase";

/* Messages from the hire form. Written without internet, they wait on this device and go out by themselves
   as soon as the connection is back (or the next time the site is opened online). */
const KEY = "kg_outbox";
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const write = (list) => {
  try {
    if (list.length) localStorage.setItem(KEY, JSON.stringify(list)); else localStorage.removeItem(KEY);
    return true;
  } catch { return false; }
};
const insert = (row) => supabase.from("inquiries").insert(row).then(({ error }) => error);

/** Resolves to "sent", "waiting" (saved until there is internet) or "failed". */
export async function sendInquiry(row) {
  if (!navigator.onLine) return write([...read(), row]) ? "waiting" : "failed";
  return (await insert(row)) ? "failed" : "sent";
}

async function flush() {
  while (navigator.onLine) {
    const [row, ...rest] = read();
    if (!row) return;
    if (await insert(row)) return; // still not reachable: kept for the next try
    write(rest);
  }
}
export function initOutbox() {
  // one tab at a time, so nothing is sent twice
  const go = () => (navigator.locks ? navigator.locks.request("kg-outbox", { ifAvailable: true }, (lock) => lock && flush()) : flush());
  window.addEventListener("online", () => setTimeout(go, 1500));
  go();
}
