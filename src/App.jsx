import { Suspense, useCallback, useEffect, useState } from "react";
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
import Classic from "./designs/Classic";
import InkLoader from "./designs/InkLoader";
import { designById } from "./designs/registry";
import useDesign from "./designs/useDesign";
import { connectPreview, isPreview } from "./lib/preview";
import { startTracking } from "./lib/tracker";

export default function App() {
  const { loading, error } = useData();
  const [route, setRoute] = useState(() => { const r = readRoute(); return isPreview && r?.slug !== "links" ? null : r; }); // short links like /hire, and the /links page
  const design = useDesign(); // which full design to show (null until known)
  const [epoch, setEpoch] = useState(0); // goes up when the admin preview needs the page rebuilt
  const [heat, setHeat] = useState(null);
  const remount = useCallback(() => setEpoch((n) => n + 1), []);

  useEffect(() => connectPreview({ remount, onHeat: setHeat }), [remount]);
  useEffect(() => { if (design && !loading) startTracking(design); }, [design, loading]);

  // the link-in-bio page opens instantly, without waiting for the whole site
  if (route && route.slug === "links") {
    return (
      <>
        <LinkBio key={epoch} route={route} />
        <HireModal />
      </>
    );
  }
  // any other short link (/hire, /call, /resume ...): count it, then redirect or open the site
  if (route) return <LinkGate route={route} done={() => setRoute(null)} />;

  if (error) return <div className="p-10 text-red-600">Could not load data: {error}</div>;
  if (!design) return null;

  const View = designById(design).View || Classic;
  const Loader = designById(design).View ? InkLoader : Preloader;

  return (
    <div className="min-h-screen overflow-x-clip bg-bg text-ink transition-colors">
      {!isPreview && <Loader />}
      {!loading && (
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
      {heat && <PreviewHeat points={heat} />}
    </div>
  );
}
