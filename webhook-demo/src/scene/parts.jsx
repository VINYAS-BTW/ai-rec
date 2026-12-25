"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { MathUtils, Vector3 } from "three";
import { hash } from "@/lib/hash";
import { C } from "./palette";
import { useActive } from "./Station";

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

/** Text pinned to a point in the scene. It stays inside the canvas and clear of other labels, and hides off stage. */
export function Label({ position, text, strong = false }) {
  const anchorRef = useRef(null);
  const label = useRef({ element: null, width: 0, height: 0 });
  const box = useThree((state) => state.gl.domElement.parentElement);
  const active = useActive();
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
    if (!active) {
      element.style.visibility = "hidden";
      return;
    }
    anchorRef.current.getWorldPosition(point).project(camera);
    const x = ((point.x + 1) / 2) * size.width;
    const y = ((1 - point.y) / 2) * size.height;
    const [left, top] = placeLabel(box, gl.info.render.frame, { x, y, width, height });
    element.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
    element.style.visibility = "visible";
  });

  return <group ref={anchorRef} position={position} />;
}

/** Hover state and event handlers that make a group clickable. Dragging the scene does not count as a click. */
export function usePick(onPick) {
  const [hovered, setHovered] = useState(false);
  const setCursor = (cursor) => {
    document.body.style.cursor = cursor;
  };
  const handlers = onPick && {
    onClick: (e) => {
      e.stopPropagation();
      if (e.delta < 6) onPick();
    },
    onPointerOver: (e) => {
      e.stopPropagation();
      setHovered(true);
      setCursor("pointer");
    },
    onPointerOut: () => {
      setHovered(false);
      setCursor("");
    },
  };
  return [Boolean(onPick) && hovered, handlers];
}

/** An unseen box that catches clicks between the parts of an object. */
export const HitBox = ({ args }) => (
  <mesh visible={false}>
    <boxGeometry args={args} />
  </mesh>
);

/** Moves its children to `position` smoothly, optionally spinning, scaling or tipping them over. */
export function Eased({ position, scale = 1, spin = 0, tip = 0, children, ...props }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const [x, y, z] = position;
  useFrame((_, delta) => {
    const { current: group } = ref;
    const ease = (from, to) => (reduced ? to : MathUtils.damp(from, to, 9, delta));
    group.position.set(ease(group.position.x, x), ease(group.position.y, y), ease(group.position.z, z));
    group.scale.setScalar(ease(group.scale.x, scale));
    group.rotation.z = ease(group.rotation.z, tip);
    group.rotation.y = spin && !reduced ? group.rotation.y + spin * delta : ease(group.rotation.y, 0);
  });
  return (
    <group ref={ref} scale={0.01} {...props}>
      {children}
    </group>
  );
}

const SHAPES = [
  <boxGeometry key="box" args={[0.8, 0.8, 0.8]} />,
  <cylinderGeometry key="can" args={[0.38, 0.38, 0.9, 32]} />,
  <sphereGeometry key="ball" args={[0.48, 32, 32]} />,
  <torusGeometry key="ring" args={[0.32, 0.16, 20, 40]} />,
  <coneGeometry key="cone" args={[0.46, 0.9, 32]} />,
  <dodecahedronGeometry key="gem" args={[0.5]} />,
];
const PRODUCT_COLORS = [C.rose500, C.cyan500, C.amber500, C.cream, C.rose700, C.cyan300];

/** An item from the catalogue. The same name always looks the same. */
export function Product({ name, muted = false }) {
  const seed = hash(name);
  const color = muted ? C.slate400 : PRODUCT_COLORS[Math.floor(seed / SHAPES.length) % PRODUCT_COLORS.length];
  return (
    <mesh>
      {SHAPES[seed % SHAPES.length]}
      <meshStandardMaterial color={color} roughness={0.35} />
    </mesh>
  );
}

/** One of the customer's users. */
export function Person({ name, muted = false }) {
  const color = muted ? C.slate400 : PRODUCT_COLORS[hash(name) % PRODUCT_COLORS.length];
  return (
    <group>
      <mesh position={[0, -0.15, 0]}>
        <capsuleGeometry args={[0.26, 0.35, 8, 24]} />
        <meshStandardMaterial color={color} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.48, 0]}>
        <sphereGeometry args={[0.22, 24, 24]} />
        <meshStandardMaterial color={C.cream} roughness={0.5} />
      </mesh>
    </group>
  );
}

export function Star({ size = 0.13, ...props }) {
  return (
    <mesh {...props}>
      <octahedronGeometry args={[size]} />
      <meshStandardMaterial color={C.amber500} emissive={C.amber500} emissiveIntensity={0.5} roughness={0.3} />
    </mesh>
  );
}
