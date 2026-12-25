"use client";

import { levelOf, nextValue } from "@/lib/filters";
import { C } from "./palette";
import { Eased, HitBox, Label, Person, Product, usePick } from "./parts";
import Rig from "./Rig";

const RADIUS = 3.1;
const PILLAR_COLORS = [C.rose500, C.cyan500, C.amber500, C.rose300, C.cyan300, C.cream];
const MAX_PILLARS = PILLAR_COLORS.length;

function Choice({ name, Model, angle, selected, dimmed, onPick }) {
  const [hovered, handlers] = usePick(onPick);
  const radius = selected ? RADIUS - 0.35 : RADIUS;
  const lift = selected ? 0.75 : hovered ? 0.25 : 0;
  return (
    <group {...handlers}>
      <Eased
        position={[Math.cos(angle) * radius, 0.3 + lift, Math.sin(angle) * radius]}
        scale={selected ? 1.35 : hovered ? 1.1 : 0.9}
        spin={selected ? 1.2 : 0}
      >
        <HitBox args={[1.1, 1.3, 1.1]} />
        <Model name={name} muted={dimmed && !hovered} />
        {(selected || hovered) && <Label position={[0, 0.95, 0]} text={name} strong />}
      </Eased>
    </group>
  );
}

/** One requirement. The higher the pillar, the higher the value; click it to step through the values. */
function Pillar({ filter, value, position, color, onChange }) {
  const [hovered, handlers] = usePick(() => onChange(nextValue(filter, value)));
  const set = value !== undefined;
  const height = set ? 0.4 + levelOf(filter, value) * 1.7 : 0.22;
  return (
    <group position={position} {...handlers}>
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.42, 0.42, 0.1, 32]} />
        <meshStandardMaterial color={hovered ? C.rose300 : C.cyan900} roughness={0.5} />
      </mesh>
      <group scale={[1, height, 1]}>
        <mesh position={[0, 0.5, 0]}>
          <cylinderGeometry args={[0.28, 0.28, 1, 32]} />
          <meshStandardMaterial color={set ? color : C.slate400} roughness={0.35} />
        </mesh>
      </group>
      <Label position={[0, height + 0.4, 0]} text={set ? `${filter.name}: ${value}` : filter.name} strong={set || hovered} />
    </group>
  );
}

/** A turntable of items or people to choose from, around the requirements the model understands. */
export default function Picker({ choices, people, chosen, onChoose, filters, values, onFilter }) {
  const pillars = filters.slice(0, MAX_PILLARS);
  const Model = people ? Person : Product;
  return (
    <Rig speed={0.09} tilt={0.1}>
      <group position={[0, -0.7, 0]}>
        <mesh position={[0, -0.35, 0]}>
          <cylinderGeometry args={[RADIUS + 0.8, RADIUS + 0.95, 0.35, 96]} />
          <meshStandardMaterial color={C.cyan700} roughness={0.75} />
        </mesh>
        <mesh position={[0, -0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[RADIUS - 0.04, RADIUS + 0.04, 96]} />
          <meshStandardMaterial color={C.cyan300} />
        </mesh>
        {choices.map((name, i) => (
          <Choice
            key={name}
            name={name}
            Model={Model}
            angle={(i / choices.length) * Math.PI * 2}
            selected={name === chosen}
            dimmed={Boolean(chosen) && name !== chosen}
            onPick={() => onChoose(name === chosen ? "" : name)}
          />
        ))}
        {pillars.map((filter, i) => (
          <Pillar
            key={filter.name}
            filter={filter}
            value={values[filter.name]}
            color={PILLAR_COLORS[i]}
            position={[((i % 3) - 1) * 1.25, -0.17, (Math.floor(i / 3) - (pillars.length > 3 ? 0.5 : 0)) * 1.4]}
            onChange={(value) => onFilter(filter.name, value)}
          />
        ))}
      </group>
    </Rig>
  );
}
