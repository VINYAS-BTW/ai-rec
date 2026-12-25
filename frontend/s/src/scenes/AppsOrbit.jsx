"use client";

import { useMemo } from "react";
import { Line, RoundedBox } from "@react-three/drei";
import { C, CLUSTER_COLORS } from "./palette";
import { Core, Eased, HitBox, Label, Pulse, usePick } from "./parts";
import Rig from "./Rig";
import Scene from "./Scene";

const MAX_APPS = 16;
const MAX_LABELS = 6;

function App({ app, requests, busiest, index, total, selected, onPick }) {
  const [hovered, handlers] = usePick(onPick);
  const position = useMemo(() => {
    const angle = (index / total) * Math.PI * 2 + 0.4;
    const radius = total > 8 && index % 2 ? 4.4 : 3.2;
    return [Math.cos(angle) * radius, 0, Math.sin(angle) * radius];
  }, [index, total]);
  const color = CLUSTER_COLORS[index % CLUSTER_COLORS.length];
  const size = 0.75 + (busiest ? requests / busiest : 0) * 0.55;
  const on = selected || hovered;
  return (
    <group>
      <Line points={[position, [0, 0, 0]]} color={on ? C.rose500 : C.slate300} lineWidth={on ? 3 : 1.5} />
      {requests > 0 && <Pulse from={position} offset={index / total} />}
      <group position={position} {...handlers}>
        <Eased position={[0, on ? 0.3 : 0, 0]} scale={size * (on ? 1.2 : 1)} spin={selected ? 1.2 : 0}>
          <HitBox args={[1, 1.2, 1]} position={[0, 0.2, 0]} />
          <RoundedBox args={[0.8, 0.6, 0.7]} radius={0.06}>
            <meshStandardMaterial color="#ffffff" roughness={0.5} />
          </RoundedBox>
          <RoundedBox args={[0.92, 0.18, 0.85]} radius={0.06} position={[0, 0.36, 0]}>
            <meshStandardMaterial color={color} roughness={0.4} />
          </RoundedBox>
          <RoundedBox args={[0.22, 0.36, 0.04]} radius={0.02} position={[0.16, -0.1, 0.35]}>
            <meshStandardMaterial color={color} roughness={0.4} />
          </RoundedBox>
        </Eased>
        {(on || total <= MAX_LABELS) && (
          <Label
            position={[0, 1.05, 0]}
            strong={on}
            text={on ? `${app.app_name}: ${requests.toLocaleString()} requests` : app.app_name}
          />
        )}
      </group>
    </group>
  );
}

/** AiREC with the registered apps around it. Busier apps are bigger. `requests` maps app names to counts. */
export default function AppsOrbit({ apps, requests, selectedId, onSelect, className }) {
  const shown = apps.slice(0, MAX_APPS);
  const busiest = Math.max(...shown.map((app) => requests[app.app_name] || 0), 0);
  return (
    <Scene label="Your registered apps around AiREC" fit={[11, 8.6]} from={[0, 0.5, 1]} className={className}>
      <Rig speed={0.07} tilt={0.05}>
        <Core />
        {shown.map((app, i) => (
          <App
            key={app.id}
            app={app}
            requests={requests[app.app_name] || 0}
            busiest={busiest}
            index={i}
            total={shown.length}
            selected={app.id === selectedId}
            onPick={() => onSelect(app.id)}
          />
        ))}
      </Rig>
    </Scene>
  );
}
