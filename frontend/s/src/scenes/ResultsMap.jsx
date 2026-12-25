"use client";

import { useMemo } from "react";
import { Line } from "@react-three/drei";
import { C } from "./palette";
import { Ball, Label } from "./parts";
import Rig from "./Rig";
import Scene from "./Scene";

const LABELLED = 3;

/** Ranked results around the request: the better the match, the closer and larger the ball. */
export default function ResultsMap({ rows, active, onActive, className }) {
  const points = useMemo(
    () =>
      rows.map((_, i) => {
        const angle = i * 2.4; // golden angle, so neighbours in rank do not overlap
        const radius = 1.3 + (i / Math.max(rows.length - 1, 1)) * 2.5;
        return [Math.cos(angle) * radius, Math.sin(i * 1.7) * 0.8, Math.sin(angle) * radius];
      }),
    [rows],
  );
  return (
    <Scene
      label="Results by rank. Better matches are closer to the centre."
      fit={[9, 6.4]}
      from={[0, 0.45, 1]}
      className={className}
    >
      <Rig speed={0.1} tilt={0.1}>
        <Ball position={[0, 0, 0]} radius={0.5} color={C.ink} segments={32} />
        {rows.map(({ label }, i) => {
          const on = i === active;
          const best = i < LABELLED;
          return (
            <group key={i}>
              <Line
                points={[[0, 0, 0], points[i]]}
                color={on || i === 0 ? C.rose500 : C.slate300}
                lineWidth={on ? 3 : 1.5}
              />
              <Ball
                position={points[i]}
                radius={(best ? 0.34 : 0.22) * (on ? 1.4 : 1)}
                color={i === 0 ? C.rose500 : best ? C.rose900 : C.cyan700}
                onHover={(hovering) => onActive(hovering ? i : null)}
              />
              {(on || (best && active === null)) && (
                <Label
                  position={[points[i][0], points[i][1] + 0.65, points[i][2]]}
                  strong={on}
                  text={`${i + 1}. ${label}`}
                />
              )}
            </group>
          );
        })}
      </Rig>
    </Scene>
  );
}
