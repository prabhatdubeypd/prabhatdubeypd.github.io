import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { SettingsProvider } from "./context/SettingsContext.jsx";
import { DataProvider } from "./context/DataContext.jsx";
import { initAnalytics } from "./lib/analytics";
import { initCal } from "./lib/cal";
import { isPreview } from "./lib/preview";
import { initOffline } from "./lib/offline";
import { initOutbox } from "./lib/outbox";
import { initPwa } from "./lib/pwa";

const root = createRoot(document.getElementById("root"));

// the admin opens at yoursite.com/yuknow (the 404 page turns it into /?l=yuknow)
const ADMIN = "yuknow";
const { pathname, search, hash } = window.location;
const isAdmin =
  pathname.replace(/^\/+|\/+$/g, "").toLowerCase() === ADMIN || new URLSearchParams(search).get("l") === ADMIN;

if (isAdmin) {
  window.history.replaceState(null, "", `/${ADMIN}${hash}`); // keep the short address in the bar
  import("./admin/Admin.jsx").then(({ default: Admin }) => root.render(<StrictMode><Admin /></StrictMode>));
} else {
  if (!isPreview) {
    initAnalytics();
    initCal();
    initPwa();
    initOffline();
    initOutbox();
  }
  root.render(
    <StrictMode>
      <SettingsProvider>
        <DataProvider>
          <App />
        </DataProvider>
      </SettingsProvider>
    </StrictMode>
  );
}
