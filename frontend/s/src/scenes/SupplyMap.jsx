"use client";

import { useMemo, useRef } from "react";
import { Line, RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { QuadraticBezierCurve3, Vector3 } from "three";
import { C } from "./palette";
import { Eased, HitBox, Label, usePick } from "./parts";
import Rig from "./Rig";
import Scene from "./Scene";

const Block = ({ args, color, ...props }) => (
  <RoundedBox args={args} radius={0.05} {...props}>
    <meshStandardMaterial color={color} roughness={0.45} />
  </RoundedBox>
);

const Truck = () => (
  <>
    <Block args={[1.1, 0.75, 0.7]} color={C.rose500} position={[-0.2, 0.62, 0]} />
    <Block args={[0.45, 0.55, 0.66]} color={C.rose900} position={[0.63, 0.5, 0]} />
    {[-0.5, 0.05, 0.62].flatMap((x) =>
      [-0.33, 0.33].map((z) => (
        <mesh key={`${x} ${z}`} position={[x, 0.17, z]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.17, 0.17, 0.12, 20]} />
          <meshStandardMaterial color={C.ink} roughness={0.6} />
        </mesh>
      )),
    )}
  </>
);

/** Two places and a load that travels between them. */
function Lane() {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const path = useMemo(
    () => new QuadraticBezierCurve3(new Vector3(-0.8, 0.2, 0), new Vector3(0, 1.7, 0), new Vector3(0.8, 0.2, 0)),
    [],
  );
  const points = useMemo(() => path.getPoints(24), [path]);
  useFrame(({ clock }) => path.getPoint(reduced ? 0.5 : (clock.elapsedTime * 0.4) % 1, ref.current.position));
  return (
    <>
      <Line points={points} color={C.cyan700} lineWidth={3} />
      {[-0.8, 0.8].map((x) => (
        <mesh key={x} position={[x, 0.15, 0]}>
          <cylinderGeometry args={[0.24, 0.3, 0.3, 24]} />
          <meshStandardMaterial color={C.cyan500} roughness={0.4} />
        </mesh>
      ))}
      <mesh ref={ref}>
        <boxGeometry args={[0.26, 0.26, 0.26]} />
        <meshStandardMaterial color={C.amber500} roughness={0.4} />
      </mesh>
    </>
  );
}

const Warehouse = () => (
  <>
    <Block args={[1.7, 0.8, 1.2]} color={C.slate200} position={[0, 0.4, 0]} />
    <mesh position={[0, 1.02, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1.05, 1, 0.8]}>
      <coneGeometry args={[1.2, 0.45, 4]} />
      <meshStandardMaterial color={C.cyan900} roughness={0.5} />
    </mesh>
    {[-0.45, 0.45].map((x) => (
      <Block key={x} args={[0.55, 0.5, 0.06]} color={C.cyan700} position={[x, 0.28, 0.61]} />
    ))}
  </>
);

const Factory = () => (
  <>
    <Block args={[1.6, 0.7, 1]} color={C.rose300} position={[0, 0.35, 0]} />
    {[-0.5, -0.1].map((x, i) => (
      <mesh key={x} position={[x, 1.05 + i * 0.1, -0.2]}>
        <cylinderGeometry args={[0.13, 0.17, 0.8 + i * 0.2, 20]} />
        <meshStandardMaterial color={C.rose900} roughness={0.5} />
      </mesh>
    ))}
    <Block args={[0.4, 0.45, 0.06]} color={C.ink} position={[0.45, 0.24, 0.51]} />
  </>
);

const Materials = () => (
  <>
    {[
      [-0.42, 0.21],
      [0, 0.21],
      [0.42, 0.21],
      [-0.21, 0.57],
      [0.21, 0.57],
      [0, 0.93],
    ].map(([x, y], i) => (
      <mesh key={i} position={[x, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 1.2, 24]} />
        <meshStandardMaterial color={i % 2 ? C.slate400 : C.amber500} roughness={0.35} metalness={0.2} />
      </mesh>
    ))}
  </>
);

const Boxes = () => (
  <>
    <Block args={[0.62, 0.62, 0.62]} color={C.cyan500} position={[-0.36, 0.31, 0]} />
    <Block args={[0.62, 0.62, 0.62]} color={C.cyan700} position={[0.36, 0.31, 0]} />
    <Block args={[0.62, 0.62, 0.62]} color={C.cyan300} position={[0.02, 0.94, 0]} rotation={[0, 0.4, 0]} />
  </>
);

const PLACES = {
  supply_chain_suppliers: { Model: Factory, position: [-2.5, 0, -1.5] },
  supply_chain_materials: { Model: Materials, position: [0, 0, -1.8] },
  supply_chain_skus: { Model: Boxes, position: [2.5, 0, -1.5] },
  logistics_carriers: { Model: Truck, position: [-2.5, 0, 1.3] },
  logistics_lanes: { Model: Lane, position: [0, 0, 1.6] },
  logistics_warehouses: { Model: Warehouse, position: [2.5, 0, 1.3] },
};

function Place({ domain, selected, onPick }) {
  const { Model, position } = PLACES[domain.id];
  const [hovered, handlers] = usePick(onPick);
  return (
    <group position={position} {...handlers}>
      <mesh position={[0, -0.05, 0]}>
        <cylinderGeometry args={[1.12, 1.12, 0.1, 48]} />
        <meshStandardMaterial color={selected ? C.rose500 : hovered ? C.rose300 : "#ffffff"} roughness={0.6} />
      </mesh>
      <Eased position={[0, selected ? 0.3 : hovered ? 0.12 : 0, 0]} scale={selected ? 1.12 : 0.95} spin={selected ? 0.7 : 0}>
        <HitBox args={[1.7, 1.4, 1.3]} position={[0, 0.7, 0]} />
        <Model />
      </Eased>
      <Label position={[0, selected ? 1.85 : 1.5, 0]} text={domain.label} strong={selected || hovered} />
    </group>
  );
}

/** The six prebuilt domains as places on a map. Click one to choose it. */
export default function SupplyMap({ domains, selectedId, onSelect, className }) {
  return (
    <Scene label="Map of the prebuilt domains" fit={[9.8, 7.2]} from={[0, 0.75, 1]} className={className}>
      <Rig sway={0.18} speed={0.1} tilt={0}>
        <group position={[0, -0.1, 0]}>
          <mesh position={[0, -0.25, 0]} scale={[1.35, 1, 1]}>
            <cylinderGeometry args={[3.3, 3.4, 0.25, 96]} />
            <meshStandardMaterial color={C.cyan300} roughness={0.8} />
          </mesh>
          {domains.map((domain) => (
            <Place
              key={domain.id}
              domain={domain}
              selected={domain.id === selectedId}
              onPick={() => onSelect(domain.id)}
            />
          ))}
        </group>
      </Rig>
    </Scene>
  );
}
