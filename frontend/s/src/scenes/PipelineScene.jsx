"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { Color, MathUtils, Object3D } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { C, CLUSTER_COLORS } from "./palette";
import { inBall, seeded } from "./random";
import Rig from "./Rig";
import Scene from "./Scene";

const COLUMNS = 10;
const ROWS = 20;
const COUNT = COLUMNS * ROWS;
const TOP = 5;

/** Where every cell sits in each of the three stages: { position, scale, color }. */
function buildStages() {
  const random = seeded(19);
  const centers = CLUSTER_COLORS.map((_, i) => {
    const angle = (i / CLUSTER_COLORS.length) * Math.PI * 2;
    return [Math.cos(angle) * 2.3, Math.sin(angle) * 1.7, Math.sin(angle * 2) * 1.1];
  });

  const table = [];
  const clusters = [];
  const ranking = [];
  for (let i = 0; i < COUNT; i++) {
    const column = i % COLUMNS;
    const row = Math.floor(i / COLUMNS);
    const header = row === 0;
    table.push({
      position: [(column - (COLUMNS - 1) / 2) * 0.62, ((ROWS - 1) / 2 - row) * 0.25, 0],
      scale: [0.56, 0.18, 0.08],
      color: new Color(header ? C.rose700 : column === 0 ? C.cyan900 : C.slate300),
    });

    const cluster = i % CLUSTER_COLORS.length;
    const offset = inBall(random, 0.85);
    const size = 0.12 + random() * 0.1;
    clusters.push({
      position: centers[cluster].map((c, axis) => c + offset[axis]),
      scale: [size, size, size],
      color: new Color(CLUSTER_COLORS[cluster]),
    });

    const [x, y, z] = inBall(random, 1);
    const length = Math.hypot(x, y, z) || 1;
    ranking.push(
      i < TOP
        ? {
            position: [-(0.55 * i) / 2, (2 - i) * 0.72, 0.6],
            scale: [4 - i * 0.55, 0.46, 0.3],
            color: new Color(i === 0 ? C.rose500 : i < 3 ? C.rose900 : C.cyan900),
          }
        : {
            position: [(x / length) * 4.4, (y / length) * 3.2, (z / length) * 2 - 1.8],
            scale: [0.07, 0.07, 0.07],
            color: new Color(C.slate400),
          },
    );
  }
  return [table, clusters, ranking];
}

/** Stage positions run 0 (table), 1 (clusters), 2 (ranked list); values between them blend. */
function Cells({ stageRef, loop }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const geometry = useMemo(() => new RoundedBoxGeometry(1, 1, 1, 3, 0.18), []);
  const stages = useMemo(() => buildStages(), []);
  const state = useRef({ at: 0, time: 0 });
  const scratch = useMemo(() => ({ object: new Object3D(), color: new Color() }), []);

  useEffect(() => () => geometry.dispose(), [geometry]);
  useLayoutEffect(() => {
    // Creates the colour buffer before the first render, so the material is compiled with it.
    for (let i = 0; i < COUNT; i++) ref.current.setColorAt(i, stages[0][i].color);
  }, [stages]);

  useFrame((_, delta) => {
    const s = state.current;
    s.time += Math.min(delta, 0.1);
    // While looping, rest at each end and pass through the clusters.
    const target = loop ? MathUtils.clamp(1 - Math.cos(s.time * 0.7) * 1.4, 0, 2) : stageRef.current;
    s.at = reduced && !loop ? Math.round(target) : MathUtils.damp(s.at, target, loop ? 12 : 6, delta);

    const from = Math.min(Math.floor(s.at), 1);
    const blend = s.at - from;
    const { object, color } = scratch;
    for (let i = 0; i < COUNT; i++) {
      const a = stages[from][i];
      const b = stages[from + 1][i];
      const delay = ((i * 37) % COUNT) / COUNT; // cells leave one after another
      const t = MathUtils.smootherstep(blend * 1.5 - delay * 0.5, 0, 1);
      object.position.set(
        MathUtils.lerp(a.position[0], b.position[0], t),
        MathUtils.lerp(a.position[1], b.position[1], t),
        MathUtils.lerp(a.position[2], b.position[2], t) + Math.sin(t * Math.PI) * 1.2,
      );
      object.rotation.set(0, Math.sin(t * Math.PI) * 1.5, 0);
      object.scale.set(
        MathUtils.lerp(a.scale[0], b.scale[0], t),
        MathUtils.lerp(a.scale[1], b.scale[1], t),
        MathUtils.lerp(a.scale[2], b.scale[2], t),
      );
      object.updateMatrix();
      ref.current.setMatrixAt(i, object.matrix);
      ref.current.setColorAt(i, color.lerpColors(a.color, b.color, t));
    }
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[geometry, undefined, COUNT]} frustumCulled={false}>
      <meshStandardMaterial roughness={0.4} metalness={0.05} />
    </instancedMesh>
  );
}

/**
 * What AiREC does, as one moving picture: a CSV table becomes clusters of similar items,
 * then a ranked list. `stageRef.current` (0 to 2) sets the stage; `loop` runs through them.
 */
export default function PipelineScene({ stageRef, loop = false, className, label }) {
  return (
    <Scene label={label} fit={[8, 6.6]} className={className}>
      <Rig sway={0.35} speed={0.12} tilt={0.12}>
        <Cells stageRef={stageRef} loop={loop} />
      </Rig>
    </Scene>
  );
}
