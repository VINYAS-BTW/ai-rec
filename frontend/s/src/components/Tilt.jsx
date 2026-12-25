"use client";

import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";

const SPRING = { stiffness: 220, damping: 22 };

/** A panel that leans towards the mouse. */
export default function Tilt({ max = 5, className = "", children }) {
  const reduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useSpring(x, SPRING);
  const rotateY = useSpring(y, SPRING);

  const lean = (e) => {
    if (reduced || e.pointerType !== "mouse") return;
    const box = e.currentTarget.getBoundingClientRect();
    x.set(-((e.clientY - box.top) / box.height - 0.5) * 2 * max);
    y.set(((e.clientX - box.left) / box.width - 0.5) * 2 * max);
  };
  const rest = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      onPointerMove={lean}
      onPointerLeave={rest}
      style={{ rotateX, rotateY, transformPerspective: 1000 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
