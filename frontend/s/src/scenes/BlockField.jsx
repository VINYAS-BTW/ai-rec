"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { Color, MathUtils, Object3D, Plane, Vector3 } from "three";
import { C } from "./palette";
import Scene from "./Scene";

const COLUMNS = 44;
const ROWS = 22;
const COUNT = COLUMNS * ROWS;
const SPACING = 0.62;
const REACH = 2.6; // how far the pointer lifts blocks
const RIPPLE_SPEED = 7;
const LEFT = new Color(C.rose700);
const MIDDLE = new Color("#3f3f46");
const RIGHT = new Color(C.cyan700);
const LIT = [new Color(C.rose300), new Color(C.cyan500)];
const FLOOR = new Plane(new Vector3(0, 1, 0), 0);

function Blocks() {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const canvas = useThree((state) => state.gl.domElement);
  const scratch = useMemo(() => ({ object: new Object3D(), point: new Vector3(), ripple: new Vector3(), color: new Color() }), []);
  const state = useRef({ heights: new Float32Array(COUNT), inside: false, clicked: false, age: Infinity });

  useEffect(() => {
    const { current: s } = state;
    const set = (key, value) => () => {
      s[key] = value;
    };
    const listeners = [
      ["pointermove", set("inside", true)],
      ["pointerleave", set("inside", false)],
      ["pointerdown", set("clicked", true)],
    ];
    for (const [name, listener] of listeners) canvas.addEventListener(name, listener);
    return () => {
      for (const [name, listener] of listeners) canvas.removeEventListener(name, listener);
    };
  }, [canvas]);

  useFrame(({ clock, raycaster, camera, pointer }, delta) => {
    const { current: s } = state;
    const { object, point, ripple, color } = scratch;
    raycaster.setFromCamera(pointer, camera);
    const hit = s.inside && raycaster.ray.intersectPlane(FLOOR, point);
    if (s.clicked) {
      s.clicked = false;
      s.age = 0;
      ripple.copy(point);
    }
    s.age += delta;
    const time = reduced ? 0 : clock.elapsedTime;
    for (let i = 0; i < COUNT; i++) {
      const x = ((i % COLUMNS) - (COLUMNS - 1) / 2) * SPACING;
      const z = (Math.floor(i / COLUMNS) - (ROWS - 1) / 2) * SPACING;
      let height = 0.35 + (Math.sin(x * 0.7 + time) + Math.cos(z * 0.9 + time * 0.8)) * 0.12;
      if (hit) height += Math.max(1 - Math.hypot(x - point.x, z - point.z) / REACH, 0) ** 2 * 2.4;
      if (s.age < 2.5 && !reduced) {
        const ring = Math.hypot(x - ripple.x, z - ripple.z) - s.age * RIPPLE_SPEED;
        height += Math.exp(-ring * ring * 1.5) * 1.2 * (1 - s.age / 2.5);
      }
      s.heights[i] = MathUtils.damp(s.heights[i], height, 10, delta);
      object.position.set(x, s.heights[i] / 2, z);
      object.scale.set(0.5, Math.max(s.heights[i], 0.02), 0.5);
      object.updateMatrix();
      ref.current.setMatrixAt(i, object.matrix);
      // Raised blocks light up.
      const t = (i % COLUMNS) / (COLUMNS - 1);
      if (t < 0.5) color.lerpColors(LEFT, MIDDLE, t * 2);
      else color.lerpColors(MIDDLE, RIGHT, t * 2 - 1);
      color.lerp(LIT[t < 0.5 ? 0 : 1], MathUtils.clamp((s.heights[i] - 0.6) / 1.6, 0, 1));
      ref.current.setColorAt(i, color);
    }
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, COUNT]} frustumCulled={false}>
      <boxGeometry />
      <meshStandardMaterial roughness={0.5} />
    </instancedMesh>
  );
}

/** A field of blocks that rises under the pointer and ripples when clicked. A backdrop. */
export default function BlockField({ className }) {
  return (
    <Scene label="A field of blocks that follows your pointer" fit={[9, 6]} from={[0, 0.8, 1]} className={className}>
      <Blocks />
    </Scene>
  );
}
