import { lazy } from "react";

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
  },
];

export const DEFAULT_DESIGN = "classic";
export const designById = (id) => DESIGNS.find((d) => d.id === id) || DESIGNS[0];
