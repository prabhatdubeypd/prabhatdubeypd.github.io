import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Clapperboard, Download, Hand, Mic, MousePointerClick, Pause, Play, ScrollText, Square, Trash2, X } from "lucide-react";
import { DESIGNS, designById } from "../designs/registry";
import { designNow } from "../lib/week";
import { useContent } from "./content";
import { CARD, SHAPES, canFilm, cropTo, dress, glide, openFilm, settled, shareTab, warmUp } from "./film";
import { Empty, Input, Panel, Seg, Switch, useSize } from "./ui";

const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const LENGTHS = [15, 30, 60, 90];

// finished videos stay while the admin is open, also when another page is looked at
let kept = [];
const change = (fn) => { kept = fn(kept); return kept; };

/** The whole window as a film set: the site in the middle, the controls outside the picture. */
function Studio({ jobs, opts, tables, onTake, onClose }) {
  const [area, { w, h }] = useSize();
  const [at, setAt] = useState({ job: 0, round: 0 });
  const [phase, setPhase] = useState("ready"); // ready, prep, count, film, card, done
  const [count, setCount] = useState(3);
  const [secs, setSecs] = useState(0);
  const [held, setHeld] = useState(false);
  const [error, setError] = useState("");
  const stage = useRef(null);
  const site = useRef(null);
  const run = useRef({ end: "", held: false, film: null, streams: [] });
  const hello = useRef(null); // called when the site inside says it is ready
  const alive = useRef(false); // the site inside has already said so

  const { shape, design } = jobs[at.job];
  const [vw, vh] = shape.view;
  const scale = Math.max(0, Math.min((w - 24) / vw, (h - 24) / vh));
  const free = opts.mode === "free";
  const working = phase !== "ready" && phase !== "done";

  const post = (m) => site.current?.contentWindow?.postMessage(m, window.location.origin);
  useEffect(() => {
    const hear = (e) => {
      if (e.origin !== window.location.origin || e.source !== site.current?.contentWindow || e.data?.kg !== "ready") return;
      const changed = Object.keys(tables);
      if (changed.length) post({ kg: "drafts", tables, changed });
      post({ kg: "set", lang: opts.lang, theme: opts.theme === "own" ? designById(design).theme || "light" : opts.theme });
      dress(site.current.contentWindow, opts.clean);
      alive.current = true;
      hello.current?.();
    };
    window.addEventListener("message", hear);
    return () => window.removeEventListener("message", hear);
  }, [tables, opts, design]);

  // leaving the tab stops the picture, so the film waits as well
  useEffect(() => {
    const see = () => {
      const r = run.current;
      if (!r.film) return;
      if (document.hidden) { r.away = true; r.film.pause(); } else { r.away = false; if (!r.held) r.film.resume(); }
    };
    document.addEventListener("visibilitychange", see);
    const r = run.current;
    r.end = "";
    return () => {
      document.removeEventListener("visibilitychange", see);
      r.end = "cancel";
      r.film?.cancel();
      r.streams.forEach((s) => s.getTracks().forEach((t) => t.stop()));
    };
  }, []);

  const load = async (job, round) => {
    alive.current = false;
    const ready = new Promise((r) => { hello.current = r; });
    setAt({ job, round });
    await Promise.race([ready, wait(20000)]);
    if (!alive.current) throw new Error("The site did not open in the studio. Check the internet connection and try again.");
    await settled(site.current.contentWindow, () => run.current.end === "cancel");
  };

  const film = async (job, stream, mic, cropped) => {
    const r = run.current;
    const stopped = () => r.end !== "";
    const { shape: s, design: d } = jobs[job];
    setPhase("prep");
    setSecs(0);
    const size = s.size.map((n) => Math.round((n * opts.quality) / 1080 / 2) * 2);
    if (!free) {
      await load(job, 1);
      await warmUp(site.current.contentWindow, stopped);
      if (stopped()) return;
      await load(job, 2); // again from the start, now with every picture there
    } else if (!alive.current) await load(job, 1);
    if (stopped()) return;
    r.film = await openFilm({ stream, stage: stage.current, cropped, size, fps: opts.fps, mic, card: opts.card.on ? { ...opts.card, colours: designById(d).swatch } : null });
    if (free || mic) {
      setPhase("count");
      for (let n = 3; n > 0 && !stopped(); n--) { setCount(n); await wait(1000); }
      if (stopped()) return;
    }
    setPhase("film");
    r.film.start();
    let shown = -1;
    const tick = (t) => { if (Math.floor(t * 4) !== shown) { shown = Math.floor(t * 4); setSecs(t); } };
    const win = site.current.contentWindow;
    const project = !free && opts.project ? opts.category : null;
    await (free ? sit({ tick, stopped, paused: () => r.held || r.away }) : glide(win, { secs: opts.secs - (opts.card.on ? CARD : 0), project, post, tick, stopped, paused: () => r.held || r.away }));
    if (r.end === "cancel") return;
    if (opts.card.on) setPhase("card");
    const { blob, ext } = await r.film.finish();
    r.film = null;
    const stamp = new Date().toLocaleString("sv-SE").slice(0, 16).replace(/[-:]/g, "").replace(" ", "-");
    onTake({ id: `${stamp}-${job}-${Math.random().toString(36).slice(2, 6)}`, url: URL.createObjectURL(blob), mb: blob.size / 1048576, size, shape: s, design: d, file: `${d}-${s.id.replace(":", "x")}-${stamp}.${ext}` });
  };

  const start = async () => {
    const r = run.current;
    Object.assign(r, { end: "", held: false, away: false, film: null });
    setHeld(false);
    setError("");
    try {
      const sharp = Math.max(...jobs.map((j) => (j.shape.size[0] * opts.quality) / 1080 / (j.shape.view[0] * Math.min((w - 24) / j.shape.view[0], (h - 24) / j.shape.view[1]))));
      const stream = await shareTab({ fps: opts.fps, sound: opts.sound, cursor: free, sharp });
      r.streams = [stream];
      stream.getVideoTracks()[0].onended = () => { r.end ||= "finish"; }; // "Stop sharing" in the browser
      const cropped = await cropTo(stream.getVideoTracks()[0], stage.current);
      let mic = null;
      if (opts.mic) {
        mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: !opts.sound, noiseSuppression: true, autoGainControl: true } })
          .catch(() => { throw new Error("The microphone is blocked. Allow it next to the address bar, or switch the voice off."); });
        r.streams.push(mic);
      }
      for (let i = 0; i < jobs.length && !r.end; i++) await film(i, stream, mic, cropped);
      if (r.end !== "cancel") setPhase("done");
    } catch (e) {
      r.film?.cancel();
      setPhase("ready");
      if (r.end !== "cancel") setError(e.name === "NotAllowedError" ? "Nothing was recorded: the browser was not allowed to share this tab." : e.message);
    }
    r.film = null;
    r.streams.forEach((s) => s.getTracks().forEach((t) => t.stop()));
    if (r.end === "cancel") onClose();
  };
  const hold = () => {
    const r = run.current;
    r.held = !r.held;
    setHeld(r.held);
    if (r.held) r.film?.pause(); else r.film?.resume();
  };
  const cancel = () => { if (working) { run.current.end = "cancel"; run.current.film?.cancel(); } onClose(); };

  const says = {
    ready: error || (free ? "Press start, choose this tab, then move through the site yourself." : "Press start and choose this tab. Then hands off until it is finished."),
    prep: "Loading every picture first…", count: `Starting in ${count}`, card: "Adding your name at the end…",
    film: held ? "Paused" : free ? "Recording. Click and scroll as you like." : "Recording. Keep this tab open.", done: "Finished. Your videos are on the Video page.",
  }[phase];
  return createPortal(
    <div className="nc nc-studio" role="dialog" aria-modal="true" aria-label="Recording studio">
      <div ref={area} className="nc-set">
        {scale > 0 && (
          <div className="nc-stage" ref={stage} style={{ width: Math.round(vw * scale), height: Math.round(vh * scale), pointerEvents: working && !free ? "none" : undefined }}>
            <iframe key={`${at.job}-${at.round}`} ref={site} src={`/?preview=1&design=${design}`} title="The site being recorded" allow="autoplay" width={vw} height={vh} style={{ transform: `scale(${scale})` }} />
          </div>
        )}
      </div>
      <div className="nc-desk">
        {phase === "film" && !held && <i className="nc-live h-3 w-3 flex-none rounded-full" style={{ background: "var(--red)" }} />}
        <span className="mono text-[15px]">{clock(secs)}{!free && <span style={{ color: "var(--faint)" }}> / {clock(opts.secs)}</span>}</span>
        <span className="min-w-0 flex-1" role={error ? "alert" : "status"} style={{ color: error && phase === "ready" ? "var(--amber)" : "var(--soft)" }}>{says}</span>
        <span className="nc-chip nc-wide">{designById(design).name} · {shape.id}{jobs.length > 1 && ` · ${at.job + 1} of ${jobs.length}`}</span>
        {phase === "ready" && <button type="button" className="nc-btn is-go" onClick={start}><Clapperboard size={15} />Start</button>}
        {phase === "film" && <button type="button" className="nc-btn" onClick={hold}>{held ? <Play size={15} /> : <Pause size={15} />}{held ? "Go on" : "Pause"}</button>}
        {phase === "film" && <button type="button" className="nc-btn is-go" onClick={() => { run.current.end ||= "finish"; }}><Square size={13} fill="currentColor" />Stop</button>}
        {phase === "done" ? <button type="button" className="nc-btn is-go" onClick={onClose}>See the videos</button>
          : <button type="button" className="nc-icon" onClick={cancel} aria-label={working ? "Cancel the recording" : "Close the studio"}><X size={18} /></button>}
      </div>
    </div>,
    document.body
  );
}

/** Free recording: only keeps the time until Stop. */
async function sit({ tick, stopped, paused }) {
  let t = 0;
  let last = performance.now();
  while (!stopped()) {
    await wait(100);
    const now = performance.now();
    if (!paused()) t += (now - last) / 1000;
    last = now;
    tick(t);
  }
}

const Choice = ({ on, pick, children, name }) => (
  <button type="button" className="nc-pick" aria-pressed={on} aria-label={name} onClick={pick}>{children}</button>
);

export default function Recorder() {
  const { draft, tables } = useContent();
  const profile = draft.profile[0] || {};
  const books = draft.categories.filter((c) => c.visible !== false);
  const [o, setO] = useState(() => ({
    mode: "auto", secs: 30, designs: [designById(designNow(draft.site_settings[0])).id], shapes: ["9:16"], theme: "own", lang: "en",
    mic: false, sound: false, fps: 30, quality: 1080, clean: true, project: false, category: books[0]?.id,
    card: { on: true, name: profile.name_en || "", site: window.location.host, line: "Let's build something together" },
  }));
  const [studio, setStudio] = useState(null);
  const [takes, setTakes] = useState(kept);
  const put = (p) => setO((v) => ({ ...v, ...p }));
  const keep = (fn) => setTakes(change(fn));
  const free = o.mode === "free";
  // free recording makes one video at a time; the automatic one can work through a list
  const choose = (k, id) => put({ [k]: free ? [id] : o[k].includes(id) ? (o[k].length > 1 ? o[k].filter((x) => x !== id) : o[k]) : [...o[k], id] });
  const jobs = SHAPES.filter((s) => o.shapes.includes(s.id)).flatMap((shape) => DESIGNS.filter((d) => o.designs.includes(d.id)).map((d) => ({ shape, design: d.id })));
  const Row = (name, control, note) => (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b py-3 last:border-0" style={{ borderColor: "var(--line)" }}>
      <span className="min-w-0 flex-[1_1_170px]"><span className="block">{name}</span>{note && <span className="block text-[12.5px]" style={{ color: "var(--faint)" }}>{note}</span>}</span>{control}
    </div>
  );
  const word = (k, name) => (
    <label className="block"><span className="mb-1.5 block" style={{ color: "var(--soft)" }}>{name}</span>
      <Input table="card" field={{ key: name }} k={k} type="text" value={o.card[k]} set={(v) => put({ card: { ...o.card, [k]: v || "" } })} /></label>
  );

  return (
    <div className="grid gap-4">
      <h1>Video</h1>
      {!canFilm() && <p role="alert" style={{ color: "var(--amber)" }}>This browser cannot record a page. Open the admin in Chrome or Edge on a computer.</p>}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="grid gap-4">
          <Panel title="How">
            <Seg name="How to record" value={o.mode} options={[["auto", "It scrolls by itself", ScrollText], ["free", "I move it myself", Hand]]}
              set={(mode) => put(mode === "free" ? { mode, designs: o.designs.slice(0, 1), shapes: o.shapes.slice(0, 1) } : { mode })} />
            <div className="mt-2">
              {!free && Row("Length of each video", <Seg name="Length" value={o.secs} set={(secs) => put({ secs })} options={LENGTHS.map((s) => [s, `${s} s`])} />)}
              {!free && books.length > 0 && Row("Open a project on the way", <Switch name="Open a project on the way" on={o.project} set={(project) => put({ project })} />, "For five seconds, when the page reaches your work.")}
              {!free && o.project && Row("Which projects", <select className="nc-input" style={{ width: "auto" }} aria-label="Which projects" value={o.category} onChange={(e) => put({ category: books.find((b) => String(b.id) === e.target.value).id })}>{books.map((b) => <option key={b.id} value={b.id}>{b.name_en}</option>)}</select>)}
              {Row(<span className="flex items-center gap-2"><Mic size={15} />Your voice</span>, <Switch name="Your voice" on={o.mic} set={(mic) => put({ mic })} />, "Through the microphone, while it records.")}
              {Row("Sound of the site", <Switch name="Sound of the site" on={o.sound} set={(sound) => put({ sound })} />, "Also tick “share tab audio” when the browser asks.")}
            </div>
          </Panel>
          <Panel title={free ? "Shape" : "Shapes"}>
            <div className="nc-shapes">
              {SHAPES.map((s) => (
                <Choice key={s.id} on={o.shapes.includes(s.id)} pick={() => choose("shapes", s.id)}>
                  <span className="grid h-12 place-items-center"><i style={{ aspectRatio: s.size.join("/"), [s.size[0] > s.size[1] ? "width" : "height"]: 44 }} /></span>
                  <b>{s.name}</b><span className="mono">{s.id}</span><small>{s.note}</small>
                </Choice>
              ))}
            </div>
          </Panel>
          <Panel title={free ? "Design" : "Designs"}>
            <div className="nc-shapes">
              {DESIGNS.map((d) => (
                <Choice key={d.id} on={o.designs.includes(d.id)} pick={() => choose("designs", d.id)}>
                  <span className="mb-1.5 flex h-6 overflow-hidden rounded-md">{d.swatch.map((c) => <em key={c} className="flex-1" style={{ background: c }} />)}</span><b>{d.name}</b>
                </Choice>
              ))}
            </div>
            <div className="mt-2">
              {Row("Light or dark", <Seg name="Light or dark" value={o.theme} set={(theme) => put({ theme })} options={[["own", "As it opens"], ["light", "Light"], ["dark", "Dark"]]} />)}
              {Row("Language", <Seg name="Language" value={o.lang} set={(lang) => put({ lang })} options={[["en", "English"], ["hi", "हिन्दी"]]} />)}
              {Row("Clean picture", <Switch name="Clean picture" on={o.clean} set={(clean) => put({ clean })} />, "Hides the chat, share and all-designs buttons.")}
            </div>
          </Panel>
        </div>
        <div className="grid gap-4">
          <Panel title="Your name at the end" side={<Switch name="Your name at the end" on={o.card.on} set={(on) => put({ card: { ...o.card, on } })} />}>
            {o.card.on ? <div className="grid gap-3">{word("name", "Name")}{word("site", "Website")}{word("line", "One line")}</div> : <p style={{ color: "var(--soft)" }}>The video ends on the site itself.</p>}
          </Panel>
          <Panel title="Quality">
            {Row("Picture", <Seg name="Picture" value={o.quality} set={(quality) => put({ quality })} options={[[1080, "Full HD"], [720, "HD, lighter"]]} />, "HD moves more smoothly on a slow computer, above all with the 3D designs.")}
            {Row("Movement", <Seg name="Movement" value={o.fps} set={(fps) => put({ fps })} options={[[30, "30 a second"], [60, "60, smoother"]]} />)}
          </Panel>
          <button type="button" className="nc-btn is-go" style={{ minHeight: 48 }} disabled={!canFilm()} onClick={() => setStudio(jobs)}>
            <MousePointerClick size={16} />Open the studio{!free && jobs.length > 1 && ` for ${jobs.length} videos, ${clock(jobs.length * o.secs)} in all`}
          </button>
          <Panel title="Your videos">
            {takes.map((t) => (
              <div key={t.id} className="flex gap-3 border-b py-3 last:border-0" style={{ borderColor: "var(--line)" }}>
                <video src={t.url} controls playsInline preload="metadata" className="max-h-56 w-1/2 flex-none rounded-lg bg-black object-contain" />
                <div className="min-w-0 flex-1">
                  <b className="block">{designById(t.design).name}, {t.shape.name}</b>
                  <span className="mono block text-[12px]" style={{ color: "var(--faint)" }}>{t.size.join(" × ")}</span>
                  <span className="mono block text-[12px]" style={{ color: "var(--faint)" }}>{t.mb.toFixed(1)} MB</span>
                  <div className="mt-2 flex flex-wrap items-center gap-1">
                    <a className="nc-btn" href={t.url} download={t.file}><Download size={14} />Download</a>
                    <button type="button" className="nc-icon" aria-label="Delete this video" onClick={() => { URL.revokeObjectURL(t.url); keep((l) => l.filter((x) => x !== t)); }}><Trash2 size={15} /></button>
                  </div>
                </div>
              </div>
            ))}
            {takes.length ? <p className="mt-3 text-[12.5px]" style={{ color: "var(--faint)" }}>Download the ones you want. They are only on this computer and are gone when you close the admin.</p> : <Empty>Finished videos appear here.</Empty>}
          </Panel>
        </div>
      </div>
      {studio && <Studio jobs={studio} opts={o} tables={tables} onTake={(t) => keep((l) => [t, ...l])} onClose={() => setStudio(null)} />}
    </div>
  );
}
