"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { MathUtils } from "three";
import { C } from "./palette";
import { Eased, Label, usePick } from "./parts";
import Rig from "./Rig";
import Scene from "./Scene";

const MAX_VERSIONS = 7;
const ROLES = {
  champion: { height: 2, color: C.rose500 },
  challenger: { height: 1.2, color: C.cyan500 },
  other: { height: 0.5, color: C.slate300 },
};

function Column({ entry, x, selected, onPick }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const [hovered, handlers] = usePick(onPick);
  const { height, color } = ROLES[entry.role] || ROLES.other;
  const on = hovered || selected;
  useFrame((_, delta) => {
    ref.current.scale.y = reduced ? height : MathUtils.damp(ref.current.scale.y, height, 7, delta);
  });
  return (
    <group position={[x, -1.7, 0]} {...handlers}>
      <group ref={ref} scale={[1, 0.01, 1]}>
        <mesh position={[0, 0.5, 0]}>
          <cylinderGeometry args={[0.62, 0.68, 1, 48]} />
          <meshStandardMaterial color={color} emissive={C.rose500} emissiveIntensity={on ? 0.2 : 0} roughness={0.4} />
        </mesh>
      </group>
      <Eased position={[0, height + 0.5 + (on ? 0.2 : 0), 0]} spin={entry.role === "champion" || on ? 1 : 0}>
        <mesh>
          {entry.role === "champion" ? <octahedronGeometry args={[0.42]} /> : <boxGeometry args={[0.5, 0.5, 0.5]} />}
          <meshStandardMaterial color={entry.role === "champion" ? C.amber500 : C.ink} roughness={0.3} />
        </mesh>
      </Eased>
      <Label position={[0, height + 1.3, 0]} strong={on} text={`v${entry.version}${entry.note ? ` ${entry.note}` : ""}`} />
    </group>
  );
}

/** Model versions side by side; the live one stands highest. `entries` are { id, version, role, note? }. */
export default function VersionPodium({ entries, selectedId, onSelect, className }) {
  const shown = entries.slice(0, MAX_VERSIONS).sort((a, b) => a.version - b.version);
  return (
    <Scene
      label="Model versions. The live version stands highest."
      fit={[Math.max(shown.length * 1.9, 5), 5.8]}
      from={[0, 0.28, 1]}
      className={className}
    >
      <Rig sway={0.2} speed={0.13} tilt={0}>
        {shown.map((entry, i) => (
          <Column
            key={entry.id}
            entry={entry}
            x={(i - (shown.length - 1) / 2) * 1.6}
            selected={entry.id === selectedId}
            onPick={() => onSelect(entry.id)}
          />
        ))}
      </Rig>
    </Scene>
  );
}
