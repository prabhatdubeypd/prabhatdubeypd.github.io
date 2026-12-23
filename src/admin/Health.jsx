import { ArrowRight, CircleAlert, CircleCheck, RotateCw, TriangleAlert } from "lucide-react";
import { ago } from "./stats";
import { Panel } from "./ui";

const GROUPS = [["Links", "Every link opens."], ["Photos and videos", "Every photo and video opens."], ["Missing", "Every project has its photo and its text in both languages."], ["Speed", "Pages are quick for your visitors, or there are too few visits to tell."], ["Errors", "No page errors in the last 7 days."]];

export default function Health({ health, open }) {
  const { result, step, run } = health;
  const bad = result?.items.filter((i) => i.level === "bad").length || 0;
  const warn = (result?.items.length || 0) - bad;
  return (
    <div className="grid max-w-4xl gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1>Site health</h1>
        <span role="status" style={{ color: "var(--soft)" }}>{step ? `${step}…` : result ? `Checked ${ago(result.at) === "now" ? "just now" : ago(result.at)}` : ""}</span>
        <button type="button" className="nc-btn is-go ml-auto" disabled={!!step} onClick={run}><RotateCw size={15} className={step ? "animate-spin" : ""} />{step ? "Checking" : "Check now"}</button>
      </div>
      {result && (
        <Panel>
          <p className="text-[20px] font-semibold">{bad ? `${bad} ${bad === 1 ? "thing is" : "things are"} broken` : warn ? "Nothing is broken" : "Everything is fine"}</p>
          <p style={{ color: "var(--soft)" }}>{warn > 0 && `${warn} ${warn === 1 ? "thing" : "things"} could be better. `}Looked at {Object.entries(result.counts).map(([k, n]) => `${n} ${n === 1 ? k.toLowerCase().replace(/s$/, "") : k.toLowerCase()}`).join(", ")}, and the last two weeks of visits.</p>
          {result.notes.map((n) => <p key={n} className="mt-2" style={{ color: "var(--amber)" }}>{n}</p>)}
        </Panel>
      )}
      {result && GROUPS.map(([group, fine]) => {
        const items = result.items.filter((i) => i.group === group);
        return (
          <Panel key={group} title={group}>
            {!items.length && <p className="flex items-center gap-2"><CircleCheck size={17} style={{ color: "var(--good)" }} />{fine}</p>}
            {items.map((i, n) => (
              <button key={n} type="button" className="nc-row flex items-start gap-3 px-2 py-2.5" onClick={() => open(i.target)}>
                {i.level === "bad" ? <CircleAlert size={17} className="mt-0.5 flex-none" style={{ color: "var(--red)" }} aria-label="Broken" /> : <TriangleAlert size={17} className="mt-0.5 flex-none" style={{ color: "var(--amber)" }} aria-label="Could be better" />}
                <span className="min-w-0 flex-1"><b className="block">{i.title}</b><span className="block break-words" style={{ color: "var(--soft)" }}>{i.detail}</span></span>
                <ArrowRight size={16} className="mt-1 flex-none" style={{ color: "var(--faint)" }} />
              </button>
            ))}
          </Panel>
        );
      })}
      {!result && !step && <Panel><p>Press check to look over every link, photo and page.</p></Panel>}
    </div>
  );
}
