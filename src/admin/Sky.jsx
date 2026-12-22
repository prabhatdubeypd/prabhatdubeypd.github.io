import { Component, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { ago, country, sourceOf, time } from "./stats";

/* The observatory's dome, showing real visits. Each star is one visit from the last 7 days:
   around the dome by hour of the day, higher the longer they stayed. Live visitors pulse. */
const R = 4.5;
const COLOURS = { phone: "#ff6a5c", tablet: "#ffb547", desktop: "#8fb8ff" };
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) / 4294967296;
const onDome = (alt, az, r = R) => [Math.sin(az) * Math.cos(alt) * r, Math.sin(alt) * r, -Math.cos(az) * Math.cos(alt) * r];

function Dust() {
  const geo = useMemo(() => {
    const p = [];
    for (let i = 0; i < 900; i++) p.push(...onDome(Math.asin((i * 0.618) % 1), i * 2.399, R + 0.05));
    return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  }, []);
  return <points geometry={geo}><pointsMaterial size={0.022} color="#cfd8ff" transparent opacity={0.4} depthWrite={false} /></points>;
}

function Grid() {
  const geo = useMemo(() => {
    const p = [];
    const arc = (n, f) => { for (let i = 0; i < n; i++) p.push(...f(i / n), ...f((i + 1) / n)); };
    for (const alt of [0, Math.PI / 6, Math.PI / 3]) arc(96, (t) => onDome(alt, t * Math.PI * 2));
    for (let k = 0; k < 12; k++) arc(20, (t) => onDome((t * Math.PI) / 2, (k * Math.PI) / 6));
    return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  }, []);
  return <lineSegments geometry={geo}><lineBasicMaterial color="#ff6a5c" transparent opacity={0.16} depthWrite={false} /></lineSegments>;
}

const SHELL = {
  uniforms: {},
  vertexShader: "varying vec3 n; varying vec3 w; void main(){ n=normalize(position); vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }",
  fragmentShader: "varying vec3 n; varying vec3 w; void main(){ float f=pow(1.-abs(dot(n,normalize(cameraPosition-w))),2.6); vec3 c=vec3(.62,.7,1.)*f*.42+vec3(1.,.25,.14)*pow(1.-n.y,4.)*.16; gl_FragColor=vec4(c,clamp(f*.5+.05,0.,1.)); }",
  transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
};

function Star({ v, on, setOver, onOpen }) {
  const mesh = useRef(null);
  const live = Date.now() - new Date(v.last_at) < 120e3;
  const pos = useMemo(() => {
    const d = new Date(v.started_at);
    const stay = Math.sqrt(Math.min(1, v.active_secs / 600));
    return onDome(0.1 + stay * 1.2, ((d.getHours() + d.getMinutes() / 60) / 24) * Math.PI * 2 + (hash(v.id) - 0.5) * 0.12);
  }, [v.id, v.started_at, v.active_secs]);
  useFrame(({ clock }) => {
    const k = (on ? 1.9 : 1) * (live ? 1.5 + Math.sin(clock.elapsedTime * 4) * 0.45 : 1);
    mesh.current?.scale.setScalar(k);
  });
  return (
    <group position={pos}>
      <mesh ref={mesh}><sphereGeometry args={[0.055, 12, 8]} /><meshBasicMaterial color={live ? "#62d394" : COLOURS[v.device]} toneMapped={false} /></mesh>
      <mesh onPointerOver={(e) => { e.stopPropagation(); setOver(v); }} onPointerOut={() => setOver(null)} onClick={(e) => { e.stopPropagation(); onOpen(v); }}>
        <sphereGeometry args={[0.2, 8, 6]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Dome({ children, held }) {
  const g = useRef(null);
  const still = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  useFrame((_, dt) => { if (!held && !still) g.current.rotation.y += Math.min(dt, 0.1) * 0.05; });
  return <group ref={g}>{children}</group>;
}

class Quiet extends Component {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? null : this.props.children; } // no WebGL: the rest of the page still works
}

export default function Sky({ visits, onOpen }) {
  const [over, setOver] = useState(null);
  return (
    <div className="relative h-full min-h-[320px]" style={{ cursor: over ? "pointer" : "default" }}>
      <Quiet>
        <Canvas camera={{ position: [0, 5.6, 13], fov: 34 }} dpr={[1, 1.75]} onCreated={({ camera }) => camera.lookAt(0, 1.7, 0)} gl={{ alpha: true }} style={{ position: "absolute", inset: 0 }}>
          <Dome held={!!over}>
            <Dust /><Grid />
            <mesh><sphereGeometry args={[R, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2]} /><shaderMaterial args={[SHELL]} /></mesh>
            {visits.slice(0, 250).map((v) => <Star key={v.id} v={v} on={over?.id === v.id} setOver={setOver} onOpen={onOpen} />)}
          </Dome>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]}><circleGeometry args={[R, 64]} /><meshBasicMaterial color="#0d0809" /></mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[R + 0.02, R + 0.07, 96]} /><meshBasicMaterial color="#ff3b30" toneMapped={false} /></mesh>
        </Canvas>
      </Quiet>
      <div className="pointer-events-none absolute left-1 top-0">
        <h2 className="nc-label">Last 7 days</h2>
        <p className="mt-1 max-w-[16rem] text-[12.5px]" style={{ color: "var(--soft)" }}>Each star is a visit. Around by time of day, higher the longer they stayed.</p>
      </div>
      <div className="pointer-events-none absolute bottom-0 left-1 flex flex-wrap gap-x-4 gap-y-1 text-[12px]" style={{ color: "var(--soft)" }}>
        {[["Desktop", COLOURS.desktop], ["Phone", COLOURS.phone], ["Tablet", COLOURS.tablet], ["Here now", "#62d394"]].map(([n, c]) => <span key={n} className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full" style={{ background: c }} />{n}</span>)}
      </div>
      {over && (
        <div className="nc-tip right-1 top-0">
          <b>{ago(over.started_at)}</b><br />{over.device} · {over.browser} · {country(over.country)}<br />{sourceOf(over)} · stayed {time(over.active_secs)}
        </div>
      )}
    </div>
  );
}
