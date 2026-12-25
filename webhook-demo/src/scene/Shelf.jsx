"use client";

import { useRef } from "react";
import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { itemName } from "@/lib/delivery";
import { C } from "./palette";
import { Eased, HitBox, Label, Product, Star, usePick } from "./parts";
import Rig from "./Rig";

const PER_ROW = 4;
const STEP = 1.35;
const BURST_SECONDS = 1.1;

/** Feedback on its way to AiREC. */
function Burst() {
  const ref = useRef(null);
  const age = useRef(0);
  const reduced = useReducedMotion();
  useFrame((_, delta) => {
    age.current = Math.min(age.current + delta / BURST_SECONDS, 1);
    ref.current.visible = !reduced && age.current < 1;
    ref.current.position.y = 0.6 + age.current * 3;
    ref.current.rotation.y = age.current * 8;
    ref.current.scale.setScalar(1 - age.current * 0.7);
  });
  return (
    <mesh ref={ref}>
      <octahedronGeometry args={[0.26]} />
      <meshStandardMaterial color={C.rose300} emissive={C.rose500} emissiveIntensity={0.6} />
    </mesh>
  );
}

function Result({ item, rank, position, selected, feedback, onPick }) {
  const [hovered, handlers] = usePick(onPick);
  const { skipped, clicked, rating = 0, count = 0 } = feedback || {};
  const name = itemName(item);
  return (
    <group position={position} {...handlers}>
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.6, 0.6, 0.08, 40]} />
        <meshStandardMaterial
          color={selected || clicked ? C.rose500 : C.cream}
          emissive={C.rose500}
          emissiveIntensity={hovered ? 0.3 : 0}
          roughness={0.5}
        />
      </mesh>
      <Eased
        position={[0, selected ? 1 : hovered ? 0.75 : 0.58, 0]}
        scale={selected ? 1.25 : 1}
        spin={selected ? 1.3 : 0}
        tip={skipped ? 1.35 : 0}
      >
        <HitBox args={[1.1, 1.1, 1.1]} />
        <Product name={name} muted={skipped} />
      </Eased>
      {Array.from({ length: rating }, (_, i) => (
        <Star key={i} position={[(i - (rating - 1) / 2) * 0.27, selected ? 1.95 : 1.35, 0]} />
      ))}
      {count > 0 && <Burst key={count} />}
      <Label
        position={selected || hovered ? [0, selected ? 2.2 : 1.55, 0] : [0, 0, 0.75]}
        text={selected || hovered ? `${rank}. ${name}` : String(rank)}
        strong={selected || hovered}
      />
    </group>
  );
}

/** The results as products on a stepped shelf, best match top left. */
export default function Shelf({ items, active, onActive, feedback }) {
  const rows = Math.max(Math.ceil(items.length / PER_ROW), 1);
  const heightOf = (row) => (rows - 1 - row) * STEP;
  return (
    <Rig sway={0.22} speed={0.12} tilt={0.05}>
      <group position={[0, -(rows * STEP) / 2 + 0.1, -((rows - 1) * STEP) / 2]}>
        {Array.from({ length: rows }, (_, row) => (
          <RoundedBox
            key={row}
            args={[PER_ROW * 1.7 + 0.4, heightOf(row) + 0.5, STEP + 0.12]}
            radius={0.08}
            position={[0, (heightOf(row) - 0.5) / 2, row * STEP]}
          >
            <meshStandardMaterial color={row % 2 ? C.cyan900 : C.cyan700} roughness={0.75} />
          </RoundedBox>
        ))}
        {items.map((item, i) => {
          const row = Math.floor(i / PER_ROW);
          return (
            <Result
              key={i}
              item={item}
              rank={i + 1}
              position={[((i % PER_ROW) - (PER_ROW - 1) / 2) * 1.7, heightOf(row), row * STEP]}
              selected={i === active}
              feedback={feedback[i]}
              onPick={() => onActive(i === active ? null : i)}
            />
          );
        })}
      </group>
    </Rig>
  );
}
