import { useEffect, useMemo, useRef, useState } from "react";
import { LayoutGrid, Monitor, Moon, RotateCw, Smartphone, Sun, Tablet } from "lucide-react";
import { Seg, useSize } from "./ui";

const SIZES = { phone: [390, 844], tablet: [820, 1180], desktop: [1440, 900] };

/** The real site in a frame of the chosen size. Drafts are sent as they are typed; nothing is saved by it. */
function Frame({ device, path, tables, action, look, heat, w, h }) {
  const ref = useRef(null);
  const sent = useRef(null); // the tables the frame already has; null until it says it is ready
  const now = useRef({});
  useEffect(() => { now.current = { tables, action, look, heat }; });

  const post = (m) => ref.current?.contentWindow?.postMessage(m, window.location.origin);
  const act = (a) => { if (a) post(a.goto ? { kg: "goto", id: a.goto } : { kg: "open", event: a.open, detail: a.detail }); };
  const sendTables = (t) => {
    const changed = [...new Set([...Object.keys(t), ...Object.keys(sent.current)])].filter((k) => t[k] !== sent.current[k]);
    sent.current = t;
    if (changed.length) post({ kg: "drafts", tables: t, changed });
  };

  useEffect(() => {
    let timer;
    const hear = (e) => {
      if (e.origin !== window.location.origin || e.source !== ref.current?.contentWindow || e.data?.kg !== "ready") return;
      sent.current = {};
      sendTables(now.current.tables);
      post({ kg: "set", ...now.current.look });
      if (now.current.heat) post({ kg: "heat", points: now.current.heat });
      clearTimeout(timer);
      timer = setTimeout(() => act(now.current.action), 1600); // once the page has drawn
    };
    window.addEventListener("message", hear);
    return () => { clearTimeout(timer); window.removeEventListener("message", hear); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!sent.current) return undefined;
    const id = setTimeout(() => sendTables(tables), 180);
    return () => clearTimeout(id);
  }, [tables]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (sent.current) act(action); }, [action]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (sent.current) post({ kg: "set", ...look }); }, [look]);
  useEffect(() => { if (sent.current && heat) post({ kg: "heat", points: heat }); }, [heat]);

  const [dw, dh] = SIZES[device];
  const s = Math.min(w / dw, h / dh, 1);
  if (s <= 0) return null;
  return (
    <div className="nc-frame" style={{ width: dw * s, height: dh * s }}>
      <iframe ref={ref} src={path} title={`${device} preview`} width={dw} height={dh} style={{ transform: `scale(${s})` }} />
    </div>
  );
}

export default function Preview({ path = "/?preview=1", tables, action, heat, only, theme = "light" }) {
  const [device, setDevice] = useState("phone");
  const [picked, setLook] = useState({ theme: null, lang: "en" }); // no theme: the one the design opens with
  const look = useMemo(() => ({ lang: picked.lang, theme: picked.theme || theme }), [picked, theme]);
  const [round, setRound] = useState(0);
  const [ref, { w, h }] = useSize();
  const shown = only || device;
  const pad = 14;
  const frame = (d, fw, fh) => <Frame key={`${d}${round}${path}`} device={d} path={path} tables={tables} action={action} look={look} heat={heat} w={fw} h={fh} />;
  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {!only && <Seg name="Screen size" value={device} set={setDevice} options={[["phone", "Phone", Smartphone], ["tablet", "Tablet", Tablet], ["desktop", "Desktop", Monitor], ["all", "All three", LayoutGrid]]} />}
        <div className="ml-auto flex">
          <button type="button" className="nc-icon" onClick={() => setLook((l) => ({ ...l, lang: l.lang === "en" ? "hi" : "en" }))} aria-label="Switch preview language">{look.lang === "en" ? "हिं" : "EN"}</button>
          <button type="button" className="nc-icon" onClick={() => setLook((l) => ({ ...l, theme: look.theme === "light" ? "dark" : "light" }))} aria-label="Light or dark preview">{look.theme === "light" ? <Moon size={16} /> : <Sun size={16} />}</button>
          <button type="button" className="nc-icon" onClick={() => setRound((r) => r + 1)} aria-label="Reload preview"><RotateCw size={16} /></button>
        </div>
      </div>
      <div ref={ref} className="relative min-h-[420px] flex-1">
        <div className="absolute inset-0 grid place-content-center justify-items-center gap-4">
          {w > 0 && (shown === "all" ? (
            <>
              {frame("desktop", w - pad, h * 0.5 - pad)}
              <div className="flex items-end justify-center gap-5">{frame("tablet", w * 0.55 - pad, h * 0.5 - pad)}{frame("phone", w * 0.4 - pad, h * 0.5 - pad)}</div>
            </>
          ) : frame(shown, w - pad, h - pad))}
        </div>
      </div>
    </div>
  );
}
