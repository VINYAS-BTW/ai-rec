"use client";

import { createContext, use, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { MathUtils } from "three";

const ActiveContext = createContext(true);

/** Whether the station around this component is the one on stage. */
export const useActive = () => use(ActiveContext);

const BELOW = -11;

/** One set on the stage. It rises into view when `active`, and sinks out of view when not. */
export default function Station({ active, children }) {
  const ref = useRef(null);
  const shown = useRef(active ? 1 : 0);
  const reduced = useReducedMotion();
  useFrame((_, delta) => {
    const goal = active ? 1 : 0;
    shown.current = reduced ? goal : MathUtils.damp(shown.current, goal, active ? 4.5 : 7, delta);
    const { current: group } = ref;
    group.visible = shown.current > 0.02;
    group.position.y = (1 - shown.current) * BELOW;
    group.rotation.y = (1 - shown.current) * 1.2;
  });
  return (
    <ActiveContext value={active}>
      <group ref={ref} visible={active} position={[0, active ? 0 : BELOW, 0]}>
        {children}
      </group>
    </ActiveContext>
  );
}
