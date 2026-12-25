"use client";

import { useMemo } from "react";
import { Line } from "@react-three/drei";
import { C } from "./palette";
import { Ball, Label } from "./parts";
import Rig from "./Rig";
import Scene from "./Scene";

const MAX_EVENTS = 40;
const COLORS = { recommendation_served: C.cyan500, training_completed: C.rose500 };

/** Events along a helix, newest at the right end. Click one to find it in the list. */
export default function EventHelix({ events, selectedId, onSelect, className }) {
  const shown = events.slice(0, MAX_EVENTS);
  const points = useMemo(
    () =>
      Array.from({ length: MAX_EVENTS }, (_, i) => [
        5 - (i / (MAX_EVENTS - 1)) * 10,
        Math.cos(i * 0.6) * 1.05,
        Math.sin(i * 0.6) * 1.05,
      ]),
    [],
  );
  return (
    <Scene label="Recent events, newest on the right" fit={[11.4, 3.6]} from={[0, 0.15, 1]} className={className}>
      <Rig sway={0.15} speed={0.12} tilt={0}>
        <Line points={points} color={C.slate300} lineWidth={1.5} />
        {shown.map((event, i) => (
          <group key={event.event_id}>
            <Ball
              position={points[i]}
              radius={event.event_id === selectedId ? 0.36 : i === 0 ? 0.26 : 0.18}
              color={COLORS[event.event_type] || C.amber500}
              onPick={() => onSelect(event.event_id)}
            />
            {event.event_id === selectedId && (
              <Label
                position={[points[i][0], points[i][1] + 0.6, points[i][2]]}
                strong
                text={event.event_type.replaceAll("_", " ")}
              />
            )}
          </group>
        ))}
      </Rig>
    </Scene>
  );
}
