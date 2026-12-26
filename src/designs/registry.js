import { lazy } from "react";
import CrewLoader from "./CrewLoader";
import GrainLoader from "./GrainLoader";
import InkLoader from "./InkLoader";
import LineLoader from "./LineLoader";
import NightLoader from "./NightLoader";
import QueueLoader from "./QueueLoader";
import SoftLoader from "./SoftLoader";

/* Every full design of the site. To add one: build it in its own folder, add a line here and one in
   door/doors.js (what hangs on the front door).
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
    load: () => import("./murasaki/Murasaki.jsx"),
    Loader: InkLoader,
  },
  {
    id: "softlaunch",
    name: "Soft Launch",
    note: "Fly through the second a build goes live",
    swatch: ["#f1a7b9", "#0e0c0d", "#f2c230"],
    load: () => import("./softlaunch/SoftLaunch.jsx"),
    Loader: SoftLoader,
  },
  {
    id: "afterhours",
    name: "After Hours",
    note: "A night gallery hung with your projects",
    swatch: ["#14110e", "#ff6a3d", "#bba9ff"],
    theme: "dark", // how it opens for somebody who has not chosen day or night
    load: () => import("./afterhours/AfterHours.jsx"),
    Loader: NightLoader,
  },
  {
    id: "mainline",
    name: "Main Line",
    note: "A 3D railway where every project is a stop",
    swatch: ["#1746c2", "#ffc917", "#d8321c"],
    load: () => import("./mainline/MainLine.jsx"),
    Loader: LineLoader,
  },
  {
    id: "standby",
    name: "Standby",
    note: "Projects queue in winter coats",
    swatch: ["#e7eaec", "#2340ff", "#ff5a1f"],
    load: () => import("./standby/Standby.jsx"),
    Loader: QueueLoader,
  },
  {
    id: "halide",
    name: "Halide",
    note: "Grains of light take a new shape as you scroll",
    swatch: ["#03060a", "#3ee5a2", "#5b49ff"],
    load: () => import("./halide/Halide.jsx"),
    Loader: GrainLoader,
  },
  {
    id: "crew",
    name: "Full Crew",
    note: "Twelve cursors build the page in front of you",
    swatch: ["#06060f", "#ff4b1f", "#2f8bff"],
    theme: "dark",
    load: () => import("./crew/Crew.jsx"),
    Loader: CrewLoader,
  },
].map((d) => (d.load ? { ...d, View: lazy(d.load) } : d));

export const DEFAULT_DESIGN = "classic";
export const designById = (id) => DESIGNS.find((d) => d.id === id) || DESIGNS[0];
