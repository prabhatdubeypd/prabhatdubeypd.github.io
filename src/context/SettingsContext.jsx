import { createContext, useContext, useEffect, useState } from "react";
import { isPreview } from "../lib/preview";

const SettingsContext = createContext(null);

const load = (key, fallback) => {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch {
    return fallback;
  }
};

export function SettingsProvider({ children }) {
  const [theme, setTheme] = useState(() => load("theme", "light"));
  const [lang, setLang] = useState(() => load("lang", "en"));

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    if (!isPreview) localStorage.setItem("theme", JSON.stringify(theme));
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    if (!isPreview) localStorage.setItem("lang", JSON.stringify(lang));
  }, [lang]);

  // the admin preview can switch the theme and language of its own frame
  useEffect(() => {
    if (!isPreview) return;
    const h = (e) => {
      if (e.detail.theme) setTheme(e.detail.theme);
      if (e.detail.lang) setLang(e.detail.lang);
    };
    window.addEventListener("kg-set", h);
    return () => window.removeEventListener("kg-set", h);
  }, []);

  return (
    <SettingsContext.Provider value={{ theme, setTheme, lang, setLang }}>
      {children}
    </SettingsContext.Provider>
  );
}

export const useSettings = () => useContext(SettingsContext);