import { memo, useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";

/* The 3D dice of Ludo. Loaded on demand by Ludo.jsx because Three.js is large. */
const DICE_FACE_ROTATIONS = {
  1: [0, 0, 0],
  2: [0, -Math.PI / 2, 0],
  3: [Math.PI / 2, 0, 0],
  4: [-Math.PI / 2, 0, 0],
  5: [0, Math.PI / 2, 0],
  6: [0, Math.PI, 0],
};

const DICE_PIPS = {
  1: [[0, 0]],
  2: [[-0.32, 0.32], [0.32, -0.32]],
  3: [[-0.32, 0.32], [0, 0], [0.32, -0.32]],
  4: [[-0.32, 0.32], [0.32, 0.32], [-0.32, -0.32], [0.32, -0.32]],
  5: [[-0.32, 0.32], [0.32, 0.32], [0, 0], [-0.32, -0.32], [0.32, -0.32]],
  6: [[-0.32, 0.35], [0.32, 0.35], [-0.32, 0], [0.32, 0], [-0.32, -0.35], [0.32, -0.35]],
};

const DICE_CAMERA = { position: [0, 0, 5.8], fov: 30 };
const DICE_GL = { antialias: true, alpha: true, powerPreference: "high-performance" };
const DICE_STYLE = { width: "100%", height: "100%" };
const DICE_DPR = [1, 1.5];

/* Individual pip */
function DicePip({ position }) {
  return (
    <mesh position={position}>
      <sphereGeometry args={[0.085, 10, 10]} />
      <meshStandardMaterial color="#11151d" roughness={0.35} metalness={0.05} />
    </mesh>
  );
}

/* Individual face */
function DiceFace({ number, position, rotation }) {
  return (
    <group position={position} rotation={rotation}>
      {DICE_PIPS[number].map(([x, y], i) => (
        <DicePip
          key={`${number}-${i}`}
          position={[x, y, 0.012]}
        />
      ))}
    </group>
  );
}

/* Physical dice cube: tumbles, bounces, settles on the exact face */
function RealDice({ value, rolling }) {
  const ref = useRef(null);
  const invalidate = useThree((s) => s.invalidate);
  const elapsed = useRef(0);
  const from = useRef([0, 0, 0]);
  const to = useRef([0, 0, 0]);
  const running = useRef(false);
  const duration = 0.8;

  useEffect(() => {
    if (!ref.current || rolling) return;
    const t0 = DICE_FACE_ROTATIONS[value] || DICE_FACE_ROTATIONS[1];
    ref.current.rotation.set(t0[0], t0[1], t0[2]);
    invalidate();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!rolling || !ref.current) return;
    const r = ref.current.rotation;
    const target = DICE_FACE_ROTATIONS[value] || DICE_FACE_ROTATIONS[1];
    from.current = [r.x, r.y, r.z]; // start from where it is now, no jump
    to.current = [target[0] + Math.PI * 6, target[1] - Math.PI * 8, target[2] + Math.PI * 4];
    elapsed.current = 0;
    running.current = true;
    invalidate();
  }, [rolling, value, invalidate]);

  useFrame((state, delta) => {
    const m = ref.current;
    if (!m || !running.current) return;

    elapsed.current += Math.min(delta, 0.04);
    const t = Math.min(elapsed.current / duration, 1);
    const ease = 1 - Math.pow(1 - t, 3); // fast spin, slows down smoothly

    const f = from.current, e = to.current;
    m.rotation.set(
      f[0] + (e[0] - f[0]) * ease,
      f[1] + (e[1] - f[1]) * ease,
      f[2] + (e[2] - f[2]) * ease
    );

    // bounces that get smaller, like a real dice landing
    const hop = Math.abs(Math.sin(t * Math.PI * 2.6)) * Math.pow(1 - t, 1.4) * 0.55;
    m.position.y = hop;
    const sq = Math.max(0, 0.05 - hop) * 1.5; // squash on touching the ground
    m.scale.set(1 + sq, 1 - sq, 1 + sq);

    if (t >= 1) {
      const target = DICE_FACE_ROTATIONS[value] || DICE_FACE_ROTATIONS[1];
      m.rotation.set(target[0], target[1], target[2]);
      m.position.set(0, 0, 0);
      m.scale.set(1, 1, 1);
      running.current = false;
      return;
    }
    state.invalidate();
  });

  return (
    <group ref={ref}>
      <RoundedBox args={[1.65, 1.65, 1.65]} radius={0.19} smoothness={4}>
        <meshStandardMaterial color="#ffffff" roughness={0.3} metalness={0.02} />
      </RoundedBox>

      <DiceFace number={1} position={[0, 0, 0.831]} rotation={[0, 0, 0]} />
      <DiceFace number={6} position={[0, 0, -0.831]} rotation={[0, Math.PI, 0]} />
      <DiceFace number={2} position={[0.831, 0, 0]} rotation={[0, Math.PI / 2, 0]} />
      <DiceFace number={5} position={[-0.831, 0, 0]} rotation={[0, -Math.PI / 2, 0]} />
      <DiceFace number={3} position={[0, 0.831, 0]} rotation={[-Math.PI / 2, 0, 0]} />
      <DiceFace number={4} position={[0, -0.831, 0]} rotation={[Math.PI / 2, 0, 0]} />
    </group>
  );
}

/* 3D lighting and camera (no Environment, no shadows, renders only while rolling).
   memo: the game re-renders a lot, the 3D scene only needs to when value or rolling change */
const DiceScene = memo(function DiceScene({ value, rolling }) {
  return (
    <Canvas camera={DICE_CAMERA} dpr={DICE_DPR} gl={DICE_GL} frameloop="demand" style={DICE_STYLE}>
      <ambientLight intensity={1.0} />
      <directionalLight position={[3, 5, 5]} intensity={2.6} />
      <directionalLight position={[-4, 2, 3]} intensity={1.4} />
      <pointLight position={[0, 0, 6]} intensity={1.0} />
      <RealDice value={value} rolling={rolling} />
    </Canvas>
  );
});

export default DiceScene;
