import { useEffect, useRef, useState } from "react";
import { mount } from "./gl/engine";

/** Gives a section its 3D view. `make(stage)` must keep its identity between renders. `off` = no WebGL here. */
export default function useStage(make) {
  const track = useRef(null);
  const stage = useRef(null);
  const [off, setOff] = useState(false);
  useEffect(() => {
    const remove = mount(track.current, stage.current, make);
    if (!remove) { const id = setTimeout(() => setOff(true)); return () => clearTimeout(id); }
    return remove;
  }, [make]);
  return { track, stage, off };
}
