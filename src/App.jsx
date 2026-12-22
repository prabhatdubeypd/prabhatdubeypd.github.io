import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import ChatBot from "./components/ChatBot";
import CodeGuard from "./components/CodeGuard";
import ConsentBanner from "./components/ConsentBanner";
import HireModal from "./components/HireModal";
import HireNudge from "./components/HireNudge";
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
import { designById } from "./designs/registry";
import useFonts from "./designs/useFonts";
import "./designs/softlaunch/shared.css";
import "./designs/afterhours/shared.css";
import useDesign from "./designs/useDesign";
import { useBackSoon } from "./lib/backSoon";
import { connectPreview, isPreview } from "./lib/preview";
import { startTracking } from "./lib/tracker";

const BackSoon = lazy(() => import("./designs/soon/BackSoon.jsx"));

export default function App() {
  const { loading, error } = useData();
  const [route, setRoute] = useState(() => { const r = readRoute(); return isPreview && r?.slug !== "links" ? null : r; }); // short links like /hire, and the /links page
  const design = useDesign(); // which full design to show (null until known)
  useFonts(design);
  useNativeTheme(design && designById(design).theme);
  const soon = useBackSoon(); // is the "Back soon" page on? (null until known)
  const [epoch, setEpoch] = useState(0); // goes up when the admin preview needs the page rebuilt
  const [heat, setHeat] = useState(null);
  const remount = useCallback(() => setEpoch((n) => n + 1), []);

  useEffect(() => connectPreview({ remount, onHeat: setHeat }), [remount]);
  useEffect(() => { if (design && !loading && (soon === "open" || soon === "owner")) startTracking(design); }, [design, loading, soon]);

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
  if (error) return <div className="p-10 text-red-600">Could not load data: {error}</div>;
  if (!design) return null;

  const { View = Classic, Loader = Preloader } = designById(design);

  return (
    <div className="min-h-screen overflow-x-clip bg-bg text-ink transition-colors">
      {!isPreview && <Loader />}
      {!loading && soon && (
        <div key={epoch}>
          {/* shared by every design */}
          <MetaSync /><LinkAction />
          {!isPreview && <CodeGuard />}
          <HireModal /><ShareSite />
          <PrivacyModal />
          {!isPreview && <><HireNudge /><ConsentBanner /></>}
          <ChatBot />
          <RoomScroll />
          <SiteExtras />
          <Suspense fallback={null}><View key={design} /></Suspense>
        </div>
      )}
      {soon === "owner" && (
        <div role="status" className="fixed bottom-3 left-1/2 z-[45] flex w-max max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-4 rounded-2xl bg-black px-4 py-2.5 text-sm text-white">
          Visitors see the Back soon page. Only you see the site.
          <a className="whitespace-nowrap underline" href="/?soon=1">See the page</a>
        </div>
      )}
      {heat && <PreviewHeat points={heat} />}
    </div>
  );
}
