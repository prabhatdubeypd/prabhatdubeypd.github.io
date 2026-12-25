import { useEffect, useMemo, useState } from "react";
import { ExternalLink, Maximize2, Minimize2, Monitor, Moon, RotateCw, Smartphone, Sun, Tablet, LayoutGrid } from "lucide-react";
import { Panel, Seg, useSize } from "./ui";

/* The live Pip Lab in frames of real screen sizes. Everything in it works. ?preview tells it not to count this as a visit. */
const SITE = "https://lab.prabhatdubey.com", SIZES = { phone: [390, 844], tablet: [820, 1180], desktop: [1440, 900] };
const PAGES = [["", "Home"], ["tools", "Tools"], ["saved", "Saved"], ["me", "Me"], ["open", "Open a file"], ["build", "Website editor"], ["how", "Guides"], ["new", "What’s new"], ["privacy", "Your data"]];

export function Frame({ device, src, w, h, title = `Pip Lab on a ${device}` }) {
  const [dw, dh] = SIZES[device], s = Math.min(w / dw, h / dh, 1);
  if (s <= 0) return null;
  return <div className="nc-frame" style={{ width: dw * s, height: dh * s, borderRadius: device === "phone" ? 22 : 14 }}><iframe src={src} title={title} width={dw} height={dh} allow="clipboard-read; clipboard-write; camera; microphone; fullscreen" style={{ transform: `scale(${s})` }} /></div>;
}

export default function PipPreview({ tools = [], groups = [] }) {
  const [device, setDevice] = useState("phone"), [page, setPage] = useState(""), [dark, setDark] = useState(false), [round, setRound] = useState(0), [big, setBig] = useState(false), [ref, { w, h }] = useSize();
  const src = `${SITE}/?preview${dark ? "&dark" : ""}#/${page}`, by = useMemo(() => groups.map(([id, name]) => [name, tools.filter((t) => t.group === id)]), [tools, groups]);
  useEffect(() => { if (!big) return undefined; const f = (e) => { if (e.key === "Escape") setBig(false); }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, [big]);
  const frame = (d, fw, fh) => <Frame key={`${d}${round}${dark}`} device={d} src={src} w={fw} h={fh} />;
  return (
    <Panel title="Live preview" className={big ? "is-full" : ""} side={<a className="nc-btn" href={`${SITE}/#/${page}`} target="_blank" rel="noreferrer">Open<ExternalLink size={14} /></a>}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Seg name="Screen size" value={device} set={setDevice} options={[["phone", "Phone", Smartphone], ["tablet", "Tablet", Tablet], ["desktop", "Computer", Monitor], ["all", "All three", LayoutGrid]]} />
        <select className="nc-input" style={{ width: "auto", maxWidth: 240 }} aria-label="Page to show" value={page} onChange={(e) => setPage(e.target.value)}>
          <optgroup label="Pages">{PAGES.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</optgroup>
          {by.map(([n, l]) => <optgroup key={n} label={n}>{l.map((t) => <option key={t.id} value={`t/${t.id}`}>{t.name}</option>)}</optgroup>)}
        </select>
        <div className="ml-auto flex">
          <button type="button" className="nc-icon" onClick={() => setDark(!dark)} aria-label={dark ? "Light colours" : "Dark colours"}>{dark ? <Sun size={16} /> : <Moon size={16} />}</button>
          <button type="button" className="nc-icon" onClick={() => setRound(round + 1)} aria-label="Reload preview"><RotateCw size={16} /></button>
          <button type="button" className="nc-icon" onClick={() => setBig(!big)} aria-label={big ? "Make preview smaller" : "Fill the screen"}>{big ? <Minimize2 size={16} /> : <Maximize2 size={16} />}</button>
        </div>
      </div>
      <div ref={ref} className="relative" style={big ? { flex: 1, minHeight: 0 } : { height: "min(780px, 78vh)" }}>
        <div className="absolute inset-0 flex items-center justify-center gap-5">
          {w > 0 && (device !== "all" ? frame(device, w - 14, h - 14) : w < 700 ? <div className="grid justify-items-center gap-4">{frame("desktop", w - 14, h * 0.4)}<div className="flex items-end gap-4">{frame("tablet", w * 0.55 - 14, h * 0.55)}{frame("phone", w * 0.38 - 14, h * 0.55)}</div></div> : <>{frame("desktop", w * 0.54 - 20, h - 14)}{frame("tablet", w * 0.27 - 20, h - 14)}{frame("phone", w * 0.17 - 20, h - 14)}</>)}
        </div>
      </div>
      {!big && <p className="mt-3" style={{ color: "var(--faint)" }}>This is the real site, and everything in it works. What you save in it stays in this browser. Your looks here are not counted as visits.</p>}
    </Panel>
  );
}
