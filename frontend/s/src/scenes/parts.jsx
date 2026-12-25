"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils, Vector3 } from "three";

const LABEL =
  "absolute left-0 top-0 max-w-[220px] truncate pointer-events-none select-none rounded-full px-2.5 py-1 font-third text-xs font-bold shadow-sm";
const LABEL_LOOK = { plain: "bg-white/90 text-slate-800", strong: "bg-neutral-900 text-white" };

/** Boxes taken by labels in the current frame, per canvas, so that later labels can move out of the way. */
const taken = new WeakMap();

function placeLabel(box, frame, { x, y, width, height }) {
  let state = taken.get(box);
  if (state?.frame !== frame) taken.set(box, (state = { frame, rects: [] }));
  const left = MathUtils.clamp(x - width / 2, 4, Math.max(box.clientWidth - width - 4, 4));
  let top = y - height / 2;
  for (let tries = 0; tries < 6; tries++) {
    const hit = state.rects.find(
      (r) => left < r.left + r.width && left + width > r.left && top < r.top + r.height && top + height > r.top,
    );
    if (!hit) break;
    top = hit.top - height - 2;
  }
  state.rects.push({ left, top, width, height });
  return [left, top];
}

/** Text pinned to a point in the scene. It stays inside the canvas and clear of other labels. */
export function Label({ position, text, strong = false }) {
  const anchorRef = useRef(null);
  const label = useRef({ element: null, width: 0, height: 0 });
  const box = useThree((state) => state.gl.domElement.parentElement);
  const point = useMemo(() => new Vector3(), []);

  useLayoutEffect(() => {
    const element = document.createElement("span");
    element.style.visibility = "hidden"; // until it has a position
    box.append(element);
    label.current.element = element;
    return () => element.remove();
  }, [box]);

  useLayoutEffect(() => {
    const { element } = label.current;
    element.textContent = text;
    element.className = `${LABEL} ${strong ? `z-10 ${LABEL_LOOK.strong}` : LABEL_LOOK.plain}`;
    label.current.width = element.offsetWidth;
    label.current.height = element.offsetHeight;
  }, [box, text, strong]);

  useFrame(({ camera, size, gl }) => {
    const { element, width, height } = label.current;
    anchorRef.current.getWorldPosition(point).project(camera);
    const x = ((point.x + 1) / 2) * size.width;
    const y = ((1 - point.y) / 2) * size.height;
    const [left, top] = placeLabel(box, gl.info.render.frame, { x, y, width, height });
    element.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
    element.style.visibility = "visible";
  });

  return <group ref={anchorRef} position={position} />;
}

/** A sphere that eases to its size and can be hovered and clicked. */
export function Ball({ position, radius, color, onPick, onHover, segments = 24, roughness = 0.35 }) {
  const ref = useRef(null);
  useFrame((_, delta) => {
    ref.current.scale.setScalar(MathUtils.damp(ref.current.scale.x, radius, 9, delta));
  });
  const interactive = onPick || onHover;
  return (
    <mesh
      ref={ref}
      position={position}
      scale={0.001}
      onClick={
        onPick &&
        ((e) => {
          e.stopPropagation();
          if (e.delta < 6) onPick(); // a longer move was a drag
        })
      }
      onPointerOver={
        interactive &&
        ((e) => {
          e.stopPropagation();
          document.body.style.cursor = "pointer";
          onHover?.(true);
        })
      }
      onPointerOut={
        interactive &&
        (() => {
          document.body.style.cursor = "";
          onHover?.(false);
        })
      }
    >
      <sphereGeometry args={[1, segments, segments]} />
      <meshStandardMaterial color={color} roughness={roughness} metalness={0.05} />
    </mesh>
  );
}
