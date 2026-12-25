"use client";

import { useMemo, useRef } from "react";
import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { MathUtils, Object3D } from "three";
import { C } from "./palette";
import { Label } from "./parts";
import Rig from "./Rig";
import Scene from "./Scene";

const COUNT = 60;
const COLORS = [C.rose500, C.cyan500, C.amber500, C.rose900];
const START_X = -3.6;
const END_X = 3.4;

function Users({ z: lane, color, from, to, moving }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const object = useMemo(() => new Object3D(), []);
  const time = useRef(0);
  useFrame((_, delta) => {
    if (moving && !reduced) time.current += delta;
    for (let i = from; i < to; i++) {
      const index = (i * 37) % COUNT; // mixes the lanes, as real traffic does
      const t = (index / COUNT + time.current * 0.12) % 1;
      const split = MathUtils.smoothstep(t, 0.25, 0.6);
      object.position.set(
        MathUtils.lerp(START_X, END_X, t),
        0.12 + Math.abs(Math.sin(t * 30 + i)) * 0.12,
        split * lane + Math.sin(i * 5.3) * 0.22,
      );
      object.scale.setScalar(Math.min(t * 12, (1 - t) * 12, 1) * 0.13 + 0.001);
      object.updateMatrix();
      ref.current.setMatrixAt(i - from, object.matrix);
    }
    ref.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, to - from]} frustumCulled={false}>
      <sphereGeometry args={[1, 16, 16]} />
      <meshStandardMaterial color={color} roughness={0.35} />
    </instancedMesh>
  );
}

/** Users flowing into the variants of an experiment, by weight. `variants` are { id, label, weight }. */
export default function SplitFlow({ variants, moving, className }) {
  const total = variants.reduce((sum, v) => sum + v.weight, 0) || 1;
  const lanes = variants.map((variant, i) => {
    const before = variants.slice(0, i).reduce((sum, v) => sum + v.weight, 0);
    return {
      ...variant,
      color: COLORS[i % COLORS.length],
      z: (i - (variants.length - 1) / 2) * 2.4,
      from: Math.round((before / total) * COUNT),
      to: Math.round(((before + variant.weight) / total) * COUNT),
    };
  });
  return (
    <Scene label="Users split between the variants" fit={[11.6, 5]} from={[0, 0.7, 1]} className={className}>
      <Rig sway={0.12} speed={0.12} tilt={0}>
        {lanes.map((lane) => (
          <group key={lane.id}>
            <RoundedBox args={[1, 0.3 + (lane.weight / total) * 1.6, 1.3]} radius={0.1} position={[4, 0, lane.z]}>
              <meshStandardMaterial color={lane.color} roughness={0.4} />
            </RoundedBox>
            <Label
              position={[4, 0.7 + (lane.weight / total) * 0.8, lane.z]}
              text={`${lane.label}: ${Math.round((lane.weight / total) * 100)}%`}
            />
            {lane.to > lane.from && (
              <Users key={lane.to - lane.from} z={lane.z} color={lane.color} from={lane.from} to={lane.to} moving={moving} />
            )}
          </group>
        ))}
        <RoundedBox args={[0.7, 0.7, 1.4]} radius={0.12} position={[-4, 0, 0]}>
          <meshStandardMaterial color={C.ink} roughness={0.4} />
        </RoundedBox>
        <Label position={[-4, 0.8, 0]} text="Users" />
      </Rig>
    </Scene>
  );
}
