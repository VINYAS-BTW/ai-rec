"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { C } from "./palette";

const ring = (i, count, radius) => {
  const angle = (i / count) * Math.PI * 2;
  return [Math.cos(angle) * radius, 0, Math.sin(angle) * radius];
};

/** One item, with near copies around it. */
const Content = () => (
  <>
    <mesh>
      <boxGeometry args={[0.6, 0.6, 0.6]} />
      <meshStandardMaterial color={C.rose500} roughness={0.35} />
    </mesh>
    {[C.rose300, C.rose700, C.rose300, C.rose500, C.rose700].map((color, i) => (
      <mesh key={i} position={ring(i, 5, 0.9)}>
        <boxGeometry args={[0.27, 0.27, 0.27]} />
        <meshStandardMaterial color={color} roughness={0.35} />
      </mesh>
    ))}
  </>
);

const Collaborative = () =>
  [C.cyan700, C.rose500, C.amber500].map((color, i) => (
    <group key={color} position={ring(i, 3, 0.55)}>
      <mesh position={[0, -0.15, 0]}>
        <capsuleGeometry args={[0.24, 0.32, 8, 24]} />
        <meshStandardMaterial color={color} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.44, 0]}>
        <sphereGeometry args={[0.2, 24, 24]} />
        <meshStandardMaterial color={C.rose300} roughness={0.5} />
      </mesh>
    </group>
  ));

/** An item under a circle of stars. */
const Hybrid = () => (
  <>
    <mesh position={[0, -0.1, 0]}>
      <dodecahedronGeometry args={[0.48]} />
      <meshStandardMaterial color={C.cyan500} roughness={0.3} />
    </mesh>
    {Array.from({ length: 5 }, (_, i) => {
      const [x, , z] = ring(i, 5, 0.8);
      return (
        <mesh key={i} position={[x, 0.4, z]}>
          <octahedronGeometry args={[0.13]} />
          <meshStandardMaterial color={C.amber500} emissive={C.amber500} emissiveIntensity={0.4} />
        </mesh>
      );
    })}
  </>
);

/** Three sliders whose knobs move by themselves. */
function ParameterDriven() {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  useFrame(({ clock }) => {
    if (reduced) return;
    ref.current.children.forEach((knob, i) => {
      knob.position.y = Math.sin(clock.elapsedTime * 1.3 + i * 2) * 0.36;
    });
  });
  const xs = [-0.5, 0, 0.5];
  return (
    <>
      {xs.map((x) => (
        <mesh key={x} position={[x, 0, 0]}>
          <capsuleGeometry args={[0.05, 1, 6, 12]} />
          <meshStandardMaterial color={C.slate400} roughness={0.5} />
        </mesh>
      ))}
      <group ref={ref}>
        {xs.map((x, i) => (
          <mesh key={x} position={[x, (i - 1) * 0.25, 0]}>
            <sphereGeometry args={[0.18, 24, 24]} />
            <meshStandardMaterial color={[C.rose500, C.ink, C.cyan500][i]} roughness={0.3} />
          </mesh>
        ))}
      </group>
    </>
  );
}

/** A small object for each model type, about 2 units wide and centred. */
export const MODEL_SHAPES = {
  content: Content,
  collaborative: Collaborative,
  hybrid: Hybrid,
  parameter_driven: ParameterDriven,
};
