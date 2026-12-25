"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import { useReducedMotion } from "framer-motion";
import { MathUtils, Vector3 } from "three";
import { C } from "./palette";

let webgl;
function hasWebGL() {
  if (webgl === undefined) {
    const context = document.createElement("canvas").getContext("webgl2");
    webgl = Boolean(context);
    context?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return webgl;
}
const never = () => () => {};

const FOV = 42;
const SLOPE = Math.tan(MathUtils.degToRad(FOV / 2));
const GLIDE = 3.5;

/**
 * Glides to `view` = { fit: [width, height], from: direction }, far enough back for a box of that size
 * to fill the frame whatever its shape. The camera also leans a little towards the pointer.
 */
function StageCamera({ view }) {
  const reduced = useReducedMotion();
  const placed = useRef(false);
  const targetRef = useRef(null);
  useFrame(({ camera, size, pointer }, delta) => {
    const [width, height] = view.fit;
    const distance = Math.max(height / 2 / SLOPE, width / 2 / (SLOPE * (size.width / size.height)));
    const target = (targetRef.current ??= new Vector3()).set(...view.from).setLength(distance);
    if (!reduced) {
      target.x += pointer.x * 0.7;
      target.y += pointer.y * 0.4;
    }
    if (reduced || !placed.current) camera.position.copy(target);
    else {
      camera.position.x = MathUtils.damp(camera.position.x, target.x, GLIDE, delta);
      camera.position.y = MathUtils.damp(camera.position.y, target.y, GLIDE, delta);
      camera.position.z = MathUtils.damp(camera.position.z, target.z, GLIDE, delta);
    }
    placed.current = true;
    camera.lookAt(0, 0, 0);
  });
  return null;
}

/** A transparent, lit canvas that fills its box. It stops rendering while it is off screen. */
export default function Scene({ label, view, className = "", children }) {
  const boxRef = useRef(null);
  const reduced = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const supported = useSyncExternalStore(never, hasWebGL, () => false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "100px" });
    observer.observe(boxRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={boxRef} role="group" aria-label={label} className={`relative touch-pan-y ${className}`}>
      {supported && (
        <Canvas dpr={[1, 1.75]} camera={{ fov: FOV }} frameloop={visible ? "always" : "never"}>
          <StageCamera view={view} />
          <ambientLight intensity={1.6} />
          <directionalLight position={[4, 8, 6]} intensity={2.2} />
          <pointLight position={[-8, 2, 4]} intensity={60} color={C.rose300} />
          <pointLight position={[8, -3, 4]} intensity={60} color={C.cyan300} />
          <Sparkles count={70} scale={[18, 11, 10]} size={3.5} speed={reduced ? 0 : 0.35} color={C.cyan300} />
          <Sparkles count={30} scale={[18, 11, 10]} size={5} speed={reduced ? 0 : 0.25} color={C.rose300} />
          {children}
        </Canvas>
      )}
    </div>
  );
}
