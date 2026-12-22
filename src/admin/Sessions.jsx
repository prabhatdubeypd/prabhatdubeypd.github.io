import { useEffect, useRef, useState } from "react";
import { MonitorPlay, Pause, Play } from "lucide-react";
import "rrweb/dist/style.css";
import { db } from "./api";
import { ago, country, sourceOf, time } from "./stats";
import { Empty, Panel, Seg, useSize } from "./ui";

const LIMIT = 60e6; // a recording never needs more than this once unpacked

async function unpack(text) {
  const bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")).getReader();
  const parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > LIMIT) { reader.cancel(); throw new Error("this recording is too large"); }
    parts.push(value);
  }
  return JSON.parse(await new Blob(parts).text());
}

/** Plays a recording. The page is rebuilt in a sandboxed frame: no scripts from it can run. */
function Replay({ visit }) {
  const [box, { w }] = useSize();
  const stage = useRef(null);
  const player = useRef(null);
  const [state, setState] = useState({ text: "Loading the recording…" });
  const [dim, setDim] = useState([visit.viewport_w || 1280, 800]);
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);
  const [speed, setSpeed] = useState("1");

  useEffect(() => {
    let off = false;
    let p;
    (async () => {
      const { data, error } = await db.from("visit_replays").select("seq,data").eq("visit_id", visit.id).order("seq").limit(60);
      if (error) throw error;
      const events = (await Promise.all(data.map((c) => unpack(c.data)))).flat();
      if (off) return;
      if (events.length < 2) { setState({ text: "This recording is too short to play." }); return; }
      const { Replayer } = await import("rrweb");
      if (off) return;
      p = new Replayer(events, { root: stage.current, mouseTail: { strokeStyle: "#ff3b30" }, skipInactive: true });
      p.on("resize", (d) => setDim([d.width, d.height]));
      p.on("finish", () => setPlaying(false));
      player.current = p;
      setState({ total: p.getMetaData().totalTime });
      p.play(0);
      setPlaying(true);
    })().catch((e) => { if (!off) setState({ text: `Could not play it: ${e.message}` }); });
    return () => { off = true; p?.destroy(); player.current = null; };
  }, [visit.id]);
  useEffect(() => {
    if (!playing) return undefined;
    const id = setInterval(() => player.current && setAt(player.current.getCurrentTime()), 200);
    return () => clearInterval(id);
  }, [playing]);

  const s = Math.min(w / dim[0], 480 / dim[1], 1) || 0.1;
  const toggle = () => {
    if (playing) player.current.pause(); else player.current.play(at >= state.total ? 0 : at);
    setPlaying(!playing);
  };
  return (
    <div>
      <div ref={box}>
        <div className="nc-replay mx-auto" style={{ width: dim[0] * s, height: dim[1] * s }}>
          <div ref={stage} style={{ transform: `scale(${s})`, transformOrigin: "0 0", width: dim[0], height: dim[1] }} />
          {state.text && <p className="absolute inset-0 grid place-items-center p-4 text-center">{state.text}</p>}
        </div>
      </div>
      {state.total && (
        <div className="mt-3 flex items-center gap-3">
          <button type="button" className="nc-btn" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>{playing ? <Pause size={15} /> : <Play size={15} />}</button>
          <input type="range" className="min-w-0 flex-1 accent-[#ff3b30]" aria-label="Position" min="0" max={state.total} value={Math.min(at, state.total)} onChange={(e) => { const t = Number(e.target.value); setAt(t); player.current.play(t); setPlaying(true); }} />
          <span className="mono text-[12px]">{time(at / 1000)} / {time(state.total / 1000)}</span>
          <Seg name="Speed" value={speed} set={(v) => { setSpeed(v); player.current.setConfig({ speed: Number(v) }); }} options={[["1", "1×"], ["2", "2×"], ["4", "4×"]]} />
        </div>
      )}
    </div>
  );
}

const WORD = { section: "Read", click: "Clicked", rage: "Rage-clicked", dead: "Dead click on", error: "Page error:", event: "Did" };

function Detail({ visit }) {
  const [events, setEvents] = useState(null);
  useEffect(() => {
    let off = false;
    db.from("visit_events").select("*").eq("visit_id", visit.id).order("at").order("id").limit(800).then(({ data }) => { if (!off) setEvents(data || []); });
    return () => { off = true; };
  }, [visit.id]);
  const facts = [["Device", `${visit.device}, ${visit.screen}`], ["Browser", `${visit.browser} on ${visit.os}`], ["Country", country(visit.country)], ["Time zone", visit.tz], ["Language", visit.lang], ["Came from", sourceOf(visit)], ["Design", `${visit.design}, ${visit.theme}`], ["Stayed", time(visit.active_secs)], ["Scrolled", `${visit.depth}%`]];
  return (
    <div className="grid gap-4">
      <Panel title="Recording">
        {visit.replay_n ? <Replay key={visit.id} visit={visit} /> : <Empty>No recording. Only people who accept analytics are recorded.</Empty>}
      </Panel>
      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Visitor"><table className="nc-table"><tbody>{facts.map(([k, v]) => <tr key={k}><td style={{ color: "var(--soft)" }}>{k}</td><td>{v || "Unknown"}</td></tr>)}</tbody></table></Panel>
        <Panel title="What happened">
          <ol className="max-h-80 overflow-y-auto">
            {events?.map((e) => (
              <li key={e.id} className="flex gap-3 py-1.5">
                <span className="mono w-12 flex-none text-[12px]" style={{ color: "var(--faint)" }}>{time(Math.max(0, (new Date(e.at) - new Date(visit.started_at)) / 1000))}</span>
                <span className="min-w-0 break-words" style={{ color: ["rage", "dead", "error"].includes(e.kind) ? "var(--amber)" : undefined }}>{WORD[e.kind]} {String(e.name).replace(/_/g, " ")}</span>
              </li>
            ))}
            {events && !events.length && <Empty>Only the visit itself was recorded.</Empty>}
          </ol>
        </Panel>
      </div>
    </div>
  );
}

export default function Sessions({ visits, open }) {
  const [id, setId] = useState(open);
  const [kind, setKind] = useState("all");
  const list = visits.filter((v) => kind === "all" || (kind === "rec" ? v.replay_n > 0 : v.rage + v.dead + v.errors > 0));
  const cur = visits.find((v) => v.id === id) || list[0];
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
      <Panel>
        <Seg name="Show" value={kind} set={setKind} options={[["all", "All"], ["rec", "Recorded"], ["bad", "Trouble"]]} />
        <div className="mt-3 max-h-[70vh] overflow-y-auto">
          {list.slice(0, 200).map((v) => (
            <button key={v.id} type="button" className={`nc-row flex items-center gap-3 px-2.5 py-2.5 ${cur?.id === v.id ? "is-on" : ""}`} onClick={() => setId(v.id)}>
              <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: `var(--${v.device})` }} />
              <span className="min-w-0 flex-1"><span className="block truncate">{sourceOf(v)} · {country(v.country)}</span><span className="block truncate text-[12px]" style={{ color: "var(--faint)" }}>{v.device}, {v.browser} · {ago(v.started_at)}</span></span>
              {v.replay_n > 0 && <MonitorPlay size={15} aria-label="Has a recording" style={{ color: "var(--soft)" }} />}
              <span className="mono text-[12px]">{time(v.active_secs)}</span>
            </button>
          ))}
          {!list.length && <Empty>No visits like this in the period.</Empty>}
        </div>
      </Panel>
      {cur && <Detail key={cur.id} visit={cur} />}
    </div>
  );
}
