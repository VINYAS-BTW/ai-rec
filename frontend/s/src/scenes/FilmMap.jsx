"use client";

import { useMemo, useState } from "react";
import { Line } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { closest, FILMS } from "./films";
import { C, CLUSTER_COLORS } from "./palette";
import { Ball, Label } from "./parts";
import { inBall, seeded } from "./random";
import Rig from "./Rig";
import Scene from "./Scene";

const DUST = (() => {
  const random = seeded(7);
  return new Float32Array(Array.from({ length: 700 }, () => inBall(random, 6)).flat());
})();

function Films({ selected, onSelect }) {
  const [hovered, setHovered] = useState(null);
  const matches = useMemo(() => closest(selected), [selected]);

  return (
    <>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[DUST, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.035} color={C.rose700} transparent opacity={0.35} depthWrite={false} />
      </points>

      {matches.map((i, rank) => (
        <Line
          key={`${selected}-${i}`}
          points={[FILMS[selected].position, FILMS[i].position]}
          color={C.rose500}
          lineWidth={3.5 - rank * 0.5}
          transparent
          opacity={0.9 - rank * 0.1}
        />
      ))}

      {FILMS.map((film, i) => {
        const isSelected = i === selected;
        const isMatch = matches.includes(i);
        const shown = isSelected || isMatch || i === hovered;
        const radius = isSelected ? 0.32 : isMatch ? 0.22 : i === hovered ? 0.2 : 0.13;
        return (
          <group key={film.title}>
            <Ball
              position={film.position}
              radius={radius}
              color={CLUSTER_COLORS[film.cluster]}
              onPick={onSelect && (() => onSelect(i))}
              onHover={onSelect && ((on) => setHovered(on ? i : null))}
            />
            {shown && (
              <Label
                position={[film.position[0], film.position[1] + radius + 0.22, film.position[2]]}
                strong={isSelected}
                text={film.title}
              />
            )}
          </group>
        );
      })}
    </>
  );
}

const FIT = [8.6, 9.2];

/** Shifts its children to the right half of a wide frame, leaving the left for text. */
function Beside({ on, children }) {
  const { width, height } = useThree((state) => state.size);
  const shift = on && width >= 1024 ? (FIT[1] * width) / height / 4 : 0;
  return <group position={[shift, 0, 0]}>{children}</group>;
}

/** The example catalog as a map: a film is joined to its five closest matches. */
export default function FilmMap({ selected, onSelect, className, beside = false }) {
  return (
    <Scene label="Example map of films. Similar films are close together." fit={FIT} className={className}>
      <Beside on={beside}>
        <Rig>
          <Films selected={selected} onSelect={onSelect} />
        </Rig>
      </Beside>
    </Scene>
  );
}
