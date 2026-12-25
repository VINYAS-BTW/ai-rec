"use client";

import { useMemo, useRef, useState } from "react";
import { Line, RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { MathUtils } from "three";
import { C } from "./palette";
import { Ball, Core, Label, Pulse } from "./parts";
import Rig from "./Rig";
import Scene from "./Scene";

const SERVICE = {
  ok: { color: C.cyan500, text: "" },
  degraded: { color: C.amber500, text: " · degraded" },
  offline: { color: C.rose500, text: " · offline" },
  checking: { color: C.slate400, text: " · checking" },
};
const PROJECT_COLORS = { ready: C.rose700, processing: C.cyan700, pending: C.amber500, error: C.slate400 };
const MAX_PROJECTS = 24;

function Service({ service, index, total }) {
  const position = useMemo(() => {
    const angle = (index / total) * Math.PI * 2 + 0.6;
    return [Math.cos(angle) * 2.7, 0, Math.sin(angle) * 2.7];
  }, [index, total]);
  const { color, text } = SERVICE[service.status];
  return (
    <group>
      <Line points={[position, [0, 0, 0]]} color={color} lineWidth={1.5} transparent opacity={0.5} />
      {service.status === "ok" && <Pulse from={position} offset={index / total} />}
      <group position={position}>
        <RoundedBox args={[0.55, 0.55, 0.55]} radius={0.14}>
          <meshStandardMaterial color={color} roughness={0.35} />
        </RoundedBox>
      </group>
      <Label position={[position[0], 0.62, position[2]]} text={service.label + text} />
    </group>
  );
}

function Project({ project, index, total, onOpen }) {
  const [hovered, setHovered] = useState(false);
  const position = useMemo(() => {
    const angle = (index / total) * Math.PI * 2;
    return [Math.cos(angle) * 4.6, Math.sin(angle * 3) * 0.55, Math.sin(angle) * 4.6];
  }, [index, total]);
  const training = project.status === "processing" || project.status === "pending";
  const groupRef = useRef(null);
  useFrame(({ clock }) => {
    const target = training ? 1 + Math.sin(clock.elapsedTime * 5) * 0.2 : 1;
    groupRef.current.scale.setScalar(MathUtils.lerp(groupRef.current.scale.x, target, 0.2));
  });
  return (
    <group position={position}>
      <group ref={groupRef}>
        <Ball
          position={[0, 0, 0]}
          radius={hovered ? 0.42 : 0.3}
          color={PROJECT_COLORS[project.status] || C.slate400}
          onPick={() => {
            document.body.style.cursor = "";
            onOpen(project.id);
          }}
          onHover={setHovered}
        />
      </group>
      {(hovered || total <= 8) && (
        <Label
          position={[0, 0.65, 0]}
          strong={hovered}
          text={hovered ? `Open ${project.project_name}` : project.project_name}
        />
      )}
    </group>
  );
}

/** AiREC in the middle, its services around it, and the user's projects on the outer ring. */
export default function WorkspaceMap({ services, projects, onOpenProject, className, fallback }) {
  const shown = projects.slice(0, MAX_PROJECTS);
  return (
    <Scene
      label="Map of your services and projects"
      fit={[10.6, 8.8]}
      from={[0, 0.38, 1]}
      className={className}
      fallback={fallback}
    >
      <Rig speed={0.06} tilt={0.08}>
        <Core />
        {services.map((service, i) => (
          <Service key={service.key} service={service} index={i} total={services.length} />
        ))}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[4.6, 0.008, 8, 128]} />
          <meshBasicMaterial color={C.slate300} />
        </mesh>
        {shown.map((project, i) => (
          <Project key={project.id} project={project} index={i} total={shown.length} onOpen={onOpenProject} />
        ))}
      </Rig>
    </Scene>
  );
}
