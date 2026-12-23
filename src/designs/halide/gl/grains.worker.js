import { buildShapes } from "./shapes.js";

self.onmessage = ({ data }) => {
  const g = buildShapes(data);
  self.postMessage(g, [...g.positions, ...g.colors, ...g.sizes, ...g.orbits].map((a) => a.buffer));
};
