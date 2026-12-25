"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { MathUtils } from "three";
import { useActive } from "./Station";

const MAX_TILT = 0.6;

/**
 * Turns its children slowly and lets people drag to turn them. Vertical swipes still scroll the page.
 * `sway` swings back and forth instead of spinning, so a scene keeps facing the viewer.
 */
export default function Rig({ speed = 0.08, sway = 0, tilt = 0.2, children }) {
  const groupRef = useRef(null);
  const canvas = useThree((state) => state.gl.domElement);
  const reduced = useReducedMotion();
  const active = useActive();
  const motion = useRef({ turn: 0, tilt, dragging: false, time: 0 });

  useEffect(() => {
    if (!active) return;
    const m = motion.current;
    let last = null;
    const down = (e) => {
      last = [e.clientX, e.clientY];
      m.dragging = true;
    };
    const move = (e) => {
      if (!last) return;
      m.turn += (e.clientX - last[0]) * 0.008;
      m.tilt = MathUtils.clamp(m.tilt + (e.clientY - last[1]) * 0.005, -MAX_TILT, MAX_TILT);
      last = [e.clientX, e.clientY];
    };
    const up = () => {
      last = null;
      m.dragging = false;
    };
    canvas.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      canvas.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [canvas, active]);

  useFrame((_, delta) => {
    const m = motion.current;
    if (!m.dragging && !reduced) {
      m.time += delta;
      if (!sway) m.turn += delta * speed;
    }
    const swing = sway ? Math.sin(m.time * speed * 4) * sway : 0;
    const { rotation } = groupRef.current;
    rotation.y = MathUtils.damp(rotation.y, m.turn + swing, 8, delta);
    rotation.x = MathUtils.damp(rotation.x, m.tilt, 8, delta);
  });

  return <group ref={groupRef}>{children}</group>;
}
