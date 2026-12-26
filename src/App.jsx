import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import ChatBot from "./components/ChatBot";
import CodeGuard from "./components/CodeGuard";
import ConsentBanner from "./components/ConsentBanner";
import HireModal from "./components/HireModal";
import HireNudge from "./components/HireNudge";
import InTurns from "./components/InTurns";
import KeepPlace from "./components/KeepPlace";
import LinkBio, { LinkAction, LinkGate, readRoute } from "./components/LinkBio";
import MetaSync from "./components/MetaSync";
import Preloader from "./components/Preloader";
import PreviewHeat from "./components/PreviewHeat";
import PrivacyModal from "./components/PrivacyModal";
import RoomScroll from "./components/RoomScroll";
import ShareSite from "./components/ShareSite";
import SiteExtras from "./components/SiteExtras";
import { useData } from "./context/DataContext";
import { useNativeTheme } from "./context/SettingsContext";
import Classic from "./designs/Classic";
import BackToDoor from "./designs/door/BackToDoor";
import DoorWait from "./designs/door/DoorWait";
import { designById } from "./designs/registry";
import useFonts from "./designs/useFonts";
import "./designs/softlaunch/shared.css";
import "./designs/afterhours/shared.css";
import "./designs/mainline/shared.css";
import "./designs/standby/shared.css";
import "./designs/halide/shared.css";
import "./designs/crew/shared.css";
import useDesign from "./designs/useDesign";
import { useBackSoon } from "./lib/backSoon";
import { again } from "./lib/place";
import { connectPreview, isPreview } from "./lib/preview";
import { logEvent } from "./lib/siteExtras";
import { startTracking, watchDoor } from "./lib/tracker";

const BackSoon = lazy(() => import("./designs/soon/BackSoon.jsx"));
const loadDoor = () => import("./designs/door/Door.jsx");
if (window.location.pathname === "/" && !window.location.hash) loadDoor().catch(() => {}); // most visitors see it first
const Door = lazy(loadDoor);

// when the graphics card drops a 3D picture, browsers paint it solid white: show the page behind it until it is back
const hide = (on) => (e) => { if (e.target.style) e.target.style.visibility = on ? "hidden" : ""; };
window.addEventListener("webglcontextlost", hide(true), true);
window.addEventListener("webglcontextrestored", hide(false), true);

/** Sits next to a design that loads by itself and tells when it is there. */
function Ready({ onReady }) {
  useEffect(() => { onReady(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export default function App() {
  const { loading, error } = useData();
  const [route, setRoute] = useState(() => { const r = readRoute(); return isPreview && r?.slug !== "links" ? null : r; }); // short links like /hire, and the /links page
  const { id: design, today, hide, atDoor, hasDoor, open, leave, setLook } = useDesign(!!route); // which full design to show (null until known)
  const [door, setDoor] = useState(null); // while walking in: "open", then "leaving". The door stays until the design stands behind it
  const [greeted, setGreeted] = useState(again); // came through the door, or was here already: no loading screen
  const timers = useRef([]);
  useFonts(design);
  useEffect(() => { if (design && !atDoor) designById(design).load?.().catch(() => {}); }, [design, atDoor]); // its code and the content travel at the same time
  useNativeTheme(design && designById(design).theme);
  const soon = useBackSoon(); // is the "Back soon" page on? (null until known)
  const [epoch, setEpoch] = useState(0); // goes up when the admin preview needs the page rebuilt
  const [heat, setHeat] = useState(null);
  const remount = useCallback(() => setEpoch((n) => n + 1), []);

  useEffect(() => connectPreview({ remount, onHeat: setHeat }), [remount]);
  const inside = !atDoor && (soon === "open" || soon === "owner");
  useEffect(() => { if (design && !loading && inside) startTracking(design); }, [design, loading, inside]);
  useEffect(() => (atDoor ? watchDoor() : undefined), [atDoor]);
  const walkIn = useCallback((id) => { timers.current.forEach(clearTimeout); setDoor("open"); setGreeted(true); open(id); logEvent("design_open", id); }, [open]);
  const arrived = () => {
    if (!door) return;
    timers.current = [setTimeout(() => setDoor("leaving"), 350), setTimeout(() => setDoor(null), 950)];
  };

  // the link-in-bio page opens instantly, without waiting for the whole site
  if (route && route.slug === "links") {
    if (!design) return null; // a moment on the first visit: otherwise the page would change colour in front of them
    return (
      <>
        <LinkBio key={epoch} route={route} />
        <HireModal />
      </>
    );
  }
  // any other short link (/hire, /call, /resume ...): count it, then redirect or open the site
  if (route) return <LinkGate route={route} done={() => setRoute(null)} />;

  if (soon === "soon" || soon === "back") return <Suspense fallback={null}><BackSoon back={soon === "back"} /></Suspense>;
  if (error && !atDoor) return <div className="p-10 text-red-600">Could not load data: {error}</div>;
  if (!design || (atDoor && !soon)) return <DoorWait />;

  const { View = Classic, Loader = Preloader } = designById(design);

  return (
    <>
    {(atDoor || door) && <Suspense key="door" fallback={<DoorWait />}><Door today={today} hide={hide} onLook={setLook} onOpen={walkIn} leaving={!atDoor && door === "leaving"} /></Suspense>}
    {!atDoor && <div className="min-h-screen overflow-x-clip bg-bg text-ink transition-colors">
      {!isPreview && !greeted && <Loader />}
      {!loading && soon && (
        <div key={epoch}>
          <MetaSync /><LinkAction /><RoomScroll />
          {!isPreview && <CodeGuard />}
          {hasDoor && !isPreview && <BackToDoor onClick={leave} />}
          <HireModal />
          <Suspense fallback={null}>
            <View key={design} /><Ready key={`ready-${design}`} onReady={arrived} />
            {!isPreview && <KeepPlace />}
            {/* shared by every design, and only after its first screen */}
            <InTurns>
              <SiteExtras />
              {!isPreview && <ConsentBanner />}
              <ChatBot /><ShareSite /><PrivacyModal />
              {!isPreview && <HireNudge />}
            </InTurns>
          </Suspense>
        </div>
      )}
      {soon === "owner" && (
        <div role="status" className="fixed bottom-3 left-1/2 z-[45] flex w-max max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-4 rounded-2xl bg-black px-4 py-2.5 text-sm text-white">
          Visitors see the Back soon page. Only you see the site.
          <a className="whitespace-nowrap underline" href="/?soon=1">See the page</a>
        </div>
      )}
      {heat && <PreviewHeat points={heat} />}
    </div>}
    </>
  );
}
