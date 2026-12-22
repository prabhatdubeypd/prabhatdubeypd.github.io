import { lazy } from "react";
import InkLoader from "./InkLoader";
import NightLoader from "./NightLoader";
import SoftLoader from "./SoftLoader";

/* Every full design of the site. To add one: build it in its own folder, then add a line here.
   All designs read the same content and share the same features; the admin picks which one is live. */
export const DESIGNS = [
  {
    id: "classic",
    name: "Classic",
    note: "The original library of books",
    swatch: ["#f4f4f0", "#18181b", "#b8862b"],
  },
  {
    id: "murasaki",
    name: "Murasaki",
    note: "Wisteria painted in ink as you scroll",
    swatch: ["#f2ece2", "#231f1d", "#6a4b95"],
    View: lazy(() => import("./murasaki/Murasaki.jsx")),
    Loader: InkLoader,
  },
  {
    id: "softlaunch",
    name: "Soft Launch",
    note: "Fly through the second a build goes live",
    swatch: ["#f1a7b9", "#0e0c0d", "#f2c230"],
    View: lazy(() => import("./softlaunch/SoftLaunch.jsx")),
    Loader: SoftLoader,
  },
  {
    id: "afterhours",
    name: "After Hours",
    note: "A night gallery hung with your projects",
    swatch: ["#14110e", "#ff6a3d", "#bba9ff"],
    theme: "dark", // how it opens for somebody who has not chosen day or night
    View: lazy(() => import("./afterhours/AfterHours.jsx")),
    Loader: NightLoader,
  },
];

export const DEFAULT_DESIGN = "classic";
export const designById = (id) => DESIGNS.find((d) => d.id === id) || DESIGNS[0];
