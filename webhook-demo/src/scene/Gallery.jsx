"use client";

import { useRef } from "react";
import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { KINDS } from "@/lib/kinds";
import { C } from "./palette";
import { Eased, HitBox, Label, Person, Star, usePick } from "./parts";
import Rig from "./Rig";

const TAU = Math.PI * 2;
const ring = (i, count, radius) => [
  Math.cos((i / count) * TAU) * radius,
  0,
  Math.sin((i / count) * TAU) * radius,
];

/** One item, with near copies circling it. */
const Similar = () => (
  <>
    <mesh>
      <boxGeometry args={[0.6, 0.6, 0.6]} />
      <meshStandardMaterial color={C.rose500} roughness={0.35} />
    </mesh>
    {[C.rose300, C.rose700, C.rose300, C.rose500, C.rose700].map((color, i) => (
      <mesh key={i} position={ring(i, 5, 0.95)}>
        <boxGeometry args={[0.28, 0.28, 0.28]} />
        <meshStandardMaterial color={color} roughness={0.35} />
      </mesh>
    ))}
  </>
);

const People = () => (
  <>
    {["a", "bc", "def"].map((name, i) => (
      <group key={name} position={ring(i, 3, 0.62)}>
        <Person name={name} />
      </group>
    ))}
  </>
);

/** An item under a circle of stars. */
const Rated = () => (
  <>
    <mesh position={[0, -0.1, 0]}>
      <dodecahedronGeometry args={[0.5]} />
      <meshStandardMaterial color={C.cyan500} roughness={0.3} />
    </mesh>
    {Array.from({ length: 5 }, (_, i) => (
      <Star key={i} position={[ring(i, 5, 0.85)[0], 0.4, ring(i, 5, 0.85)[2]]} />
    ))}
  </>
);

/** Three sliders whose knobs move by themselves. */
function Sliders({ still }) {
  const ref = useRef(null);
  useFrame(({ clock }) => {
    if (still) return;
    ref.current.children.forEach((knob, i) => {
      knob.position.y = Math.sin(clock.elapsedTime * 1.3 + i * 2) * 0.38;
    });
  });
  const xs = [-0.55, 0, 0.55];
  return (
    <>
      {xs.map((x) => (
        <mesh key={x} position={[x, 0, 0]}>
          <capsuleGeometry args={[0.05, 1.1, 6, 12]} />
          <meshStandardMaterial color={C.slate300} roughness={0.5} />
        </mesh>
      ))}
      <group ref={ref}>
        {xs.map((x, i) => (
          <mesh key={x} position={[x, (i - 1) * 0.25, 0]}>
            <sphereGeometry args={[0.2, 24, 24]} />
            <meshStandardMaterial color={[C.rose500, C.amber500, C.cyan500][i]} roughness={0.3} />
          </mesh>
        ))}
      </group>
    </>
  );
}

const MODELS = { content: Similar, collaborative: People, hybrid: Rated, parameter_driven: Sliders };
const PLACES = [
  [-2, 1.55, -0.6],
  [2, 1.55, -0.6],
  [-2, -1.95, 0.6],
  [2, -1.95, 0.6],
];

function Stand({ kind, position, available, selected, onPick }) {
  const reduced = useReducedMotion();
  const [hovered, handlers] = usePick(available ? onPick : undefined);
  const Model = MODELS[kind.id];
  const live = available && !reduced;
  return (
    <group position={position} {...handlers}>
      <HitBox args={[2.4, 2.6, 2.4]} />
      <RoundedBox args={[2.3, 0.35, 2.3]} radius={0.14} position={[0, -1.05, 0]}>
        <meshStandardMaterial
          color={selected ? C.rose500 : available ? C.cream : C.cyan900}
          emissive={C.rose500}
          emissiveIntensity={hovered && !selected ? 0.25 : 0}
          roughness={0.5}
        />
      </RoundedBox>
      <Eased
        position={[0, selected || hovered ? 0.25 : 0, 0]}
        scale={available ? (selected ? 1.15 : 1) : 0.7}
        spin={live && kind.id !== "parameter_driven" ? (hovered || selected ? 1.4 : 0.35) : 0}
      >
        <Model still={!live} />
      </Eased>
      <Label position={[0, -1.45, 1.1]} text={available ? kind.title : `${kind.title} (no model yet)`} strong={selected} />
    </group>
  );
}

/** The four kinds of recommendation. Click one to choose it. */
export default function Gallery({ availableKinds, kindId, onKind }) {
  return (
    <Rig sway={0.16} speed={0.12} tilt={0.05}>
      {KINDS.map((kind, i) => (
        <Stand
          key={kind.id}
          kind={kind}
          position={PLACES[i]}
          available={availableKinds.has(kind.id)}
          selected={kind.id === kindId}
          onPick={() => onKind(kind.id)}
        />
      ))}
    </Rig>
  );
}
