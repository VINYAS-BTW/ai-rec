"use client";

import { useRef } from "react";
import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { MODEL_SHAPES } from "./modelShapes";
import { C } from "./palette";
import { Eased, HitBox, Label, usePick } from "./parts";
import Rig from "./Rig";
import Scene from "./Scene";

const PER_ROW = 6;
const GAP = 2.3;
const MAX_LABELS = 6;

/** Bounces while a model trains. */
function Training({ active, children }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  useFrame(({ clock }) => {
    ref.current.position.y = active && !reduced ? Math.abs(Math.sin(clock.elapsedTime * 3)) * 0.4 : 0;
  });
  return <group ref={ref}>{children}</group>;
}

function Stand({ item, position, selected, labelled, onPick }) {
  const [hovered, handlers] = usePick(onPick);
  const Model = MODEL_SHAPES[item.type];
  const on = selected || hovered;
  return (
    <group position={position} {...handlers}>
      <HitBox args={[2, 2, 2]} />
      <RoundedBox args={[1.9, 0.25, 1.9]} radius={0.1} position={[0, -0.9, 0]}>
        <meshStandardMaterial
          color={selected ? C.rose500 : item.failed ? C.slate400 : hovered ? C.rose300 : C.slate200}
          roughness={0.5}
        />
      </RoundedBox>
      <Eased position={[0, on ? 0.2 : 0, 0]} scale={on ? 1.05 : 0.88} spin={on ? 1.2 : 0}>
        <Training active={item.training}>{Model && !item.failed && <Model />}</Training>
      </Eased>
      {(on || labelled) && <Label position={[0, 1.05, 0]} text={item.label} strong={on} />}
    </group>
  );
}

/** Models as objects on stands, shaped by type. `items` are { id, type, label, training?, failed? }. */
export default function ModelYard({ items, selectedId, onSelect, perRow = PER_ROW, label, className }) {
  const columns = Math.min(perRow, items.length);
  const rows = Math.ceil(items.length / perRow);
  return (
    <Scene
      label={label}
      fit={[Math.max(columns * GAP + 1.8, 7), 4.2 + (rows - 1) * 2.4]}
      from={[0, 0.42, 1]}
      className={className}
    >
      <Rig sway={0.14} speed={0.12} tilt={0.05}>
        {items.map((item, i) => {
          const row = Math.floor(i / perRow);
          const inRow = row === rows - 1 ? items.length - row * perRow : columns;
          return (
            <Stand
              key={item.id}
              item={item}
              position={[((i % perRow) - (inRow - 1) / 2) * GAP, ((rows - 1) / 2 - row) * 1.1, (row - (rows - 1) / 2) * GAP]}
              selected={item.id === selectedId}
              labelled={items.length <= MAX_LABELS}
              onPick={() => onSelect(item.id)}
            />
          );
        })}
      </Rig>
    </Scene>
  );
}
