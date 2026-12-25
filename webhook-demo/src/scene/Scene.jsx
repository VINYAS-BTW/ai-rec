"use client";

import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { Canvas, useThree } from "@react-three/fiber";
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
const CENTER = new Vector3();

/** Moves the camera back until a box of `fit` = [width, height] fills the frame, whatever its shape. */
function FitCamera({ fit, from }) {
  const get = useThree((state) => state.get);
  const size = useThree((state) => state.size);
  const [width, height] = fit;
  const [x, y, z] = from;
  useLayoutEffect(() => {
    const { camera } = get();
    const slope = Math.tan(MathUtils.degToRad(FOV / 2));
    const distance = Math.max(height / 2 / slope, width / 2 / (slope * (size.width / size.height)));
    camera.position.set(x, y, z).setLength(distance);
    camera.lookAt(CENTER);
  }, [get, size, width, height, x, y, z]);
  return null;
}

/**
 * A transparent, lit canvas that fills its box. It stops rendering while it is off screen,
 * and shows `fallback` in browsers without WebGL. `from` is the direction the camera looks from.
 */
export default function Scene({ label, fit, from = [0, 0, 1], className = "", fallback = null, children }) {
  const boxRef = useRef(null);
  const [visible, setVisible] = useState(false);
  const supported = useSyncExternalStore(never, hasWebGL, () => false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "100px" });
    observer.observe(boxRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={boxRef} role="group" aria-label={label} className={`relative touch-pan-y ${className}`}>
      {supported ? (
        <Canvas dpr={[1, 1.75]} camera={{ fov: FOV }} frameloop={visible ? "always" : "never"}>
          <FitCamera fit={fit} from={from} />
          <ambientLight intensity={1.6} />
          <directionalLight position={[4, 8, 6]} intensity={2.2} />
          <pointLight position={[-8, 2, 4]} intensity={60} color={C.rose300} />
          <pointLight position={[8, -3, 4]} intensity={60} color={C.cyan300} />
          {children}
        </Canvas>
      ) : (
        fallback
      )}
    </div>
  );
}
