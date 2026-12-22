import { createContext, useCallback, useContext, useEffect, useState } from "react";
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
  // `picked` is the visitor's own choice; until there is one, the design decides (see useNativeTheme)
  const [picked, setPicked] = useState(() => load("theme_picked", false) || load("theme", "light") === "dark");
  const [native, setNative] = useState("light");
  const [chosen, setChosen] = useState(() => load("theme", "light"));
  const theme = picked ? chosen : native;
  const setTheme = useCallback((v) => {
    setChosen(v);
    setPicked(true);
    if (!isPreview) localStorage.setItem("theme_picked", "true");
  }, []);
  const [lang, setLang] = useState(() => load("lang", "en"));

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    if (!isPreview && picked) localStorage.setItem("theme", JSON.stringify(theme));
  }, [theme, picked]);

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
  }, [setTheme]);

  return (
    <SettingsContext.Provider value={{ theme, setTheme, lang, setLang, setNative }}>
      {children}
    </SettingsContext.Provider>
  );
}

export const useSettings = () => useContext(SettingsContext);

/** A design made for the night opens at night, until the visitor chooses for themselves. */
export function useNativeTheme(theme = "light") {
  const { setNative } = useContext(SettingsContext);
  useEffect(() => setNative(theme || "light"), [theme, setNative]);
}