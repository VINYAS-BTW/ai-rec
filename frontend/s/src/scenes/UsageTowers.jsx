"use client";

import { useRef } from "react";
import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { MathUtils } from "three";
import { C } from "./palette";
import { Label } from "./parts";
import Rig from "./Rig";
import Scene from "./Scene";

const MAX_HEIGHT = 3.4;
const BASE = -1.6;

const GAP = 1.25;

function Tower({ x, height, name, count, active, onActive }) {
  const ref = useRef(null);
  useFrame((_, delta) => {
    const h = MathUtils.damp(ref.current.scale.y, height, 5, delta);
    ref.current.scale.y = h;
    ref.current.position.y = BASE + h / 2;
  });
  return (
    <group position={[x, 0, 0]}>
      <group
        ref={ref}
        scale={[1, 0.01, 1]}
        onPointerOver={(e) => {
          e.stopPropagation();
          onActive(name);
        }}
        onPointerOut={() => onActive(null)}
      >
        <RoundedBox args={[0.8, 1, 0.8]} radius={0.04}>
          <meshStandardMaterial color={active ? C.rose500 : C.cyan700} roughness={0.35} />
        </RoundedBox>
      </group>
      <Label
        position={[0, BASE + height + 0.4, 0]}
        strong={active}
        text={active ? `${name}: ${count.toLocaleString()}` : count.toLocaleString()}
      />
    </group>
  );
}

/** The busiest apps as towers; height is the number of requests. */
export default function UsageTowers({ rows, active, onActive, className }) {
  const most = Math.max(...rows.map((r) => r.count), 1);
  return (
    <Scene
      label="Requests by application, busiest first"
      fit={[rows.length * GAP + 2, 5.4]}
      from={[0, 0.2, 1]}
      className={className}
    >
      <Rig sway={0.3} speed={0.08} tilt={0.12}>
        {rows.map(({ name, count }, i) => (
          <Tower
            key={name}
            x={(i - (rows.length - 1) / 2) * GAP}
            height={Math.max((count / most) * MAX_HEIGHT, 0.05)}
            name={name}
            count={count}
            active={name === active}
            onActive={onActive}
          />
        ))}
        <RoundedBox args={[rows.length * GAP + 0.6, 0.1, 1.8]} radius={0.05} position={[0, BASE - 0.05, 0]}>
          <meshStandardMaterial color={C.slate200} roughness={0.6} />
        </RoundedBox>
      </Rig>
    </Scene>
  );
}
