import { useEffect, useState } from "react";
import { LayoutGrid } from "lucide-react";
import { useSettings } from "../../context/SettingsContext";
import { WORDS } from "./doors";
import "./door.css";

/** Inside a design: the way back to the front door. It sits above the share button and appears with it. */
export default function BackToDoor({ onClick }) {
  const { lang } = useSettings();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const see = () => setShow(window.scrollY > 240);
    see();
    window.addEventListener("scroll", see, { passive: true });
    return () => window.removeEventListener("scroll", see);
  }, []);
  const name = (WORDS[lang] || WORDS.en).back;
  return <button type="button" className="dr-back" hidden={!show} onClick={onClick} aria-label={name} title={name}><LayoutGrid size={20} /></button>;
}
