"use client";

import { useEffect, useMemo, useRef } from "react";
import { Line, RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { MathUtils, QuadraticBezierCurve3, Vector3 } from "three";
import { deliveryKind } from "@/lib/delivery";
import { C } from "./palette";
import { Label, usePick } from "./parts";
import Rig from "./Rig";

const SHOP_X = -4;
const AIREC_X = 4;
const FLIGHT_SECONDS = 1.1;
const FRESH_MS = 4000;
const MAX_PARCELS = 24;
const CLOSED_SCALE = 0.8;

const curve = (from, over, to) =>
  new QuadraticBezierCurve3(new Vector3(...from), new Vector3(...over), new Vector3(...to));
const API_PATH = curve([-3, 1.3, -0.3], [0, 4.6, -0.6], [3, 1.2, -0.3]);
const WEBHOOK_START = [3, 0.8, 0.8];

const SHOP_LIGHT = { ok: C.cyan500, error: C.rose500, slow: C.amber500 };
const FLIGHT_COLOR = { request: C.cream, response: C.cyan300, failed: C.ink, event: C.rose300 };
const PARCEL_COLOR = { recommendations: C.rose500, model_ready: C.cyan500, other: C.amber500 };

/** The customer's app. It springs open once it is registered. */
function Shop({ name, color, open, mode, onPick }) {
  const ref = useRef(null);
  const speed = useRef(0);
  const reduced = useReducedMotion();
  const [hovered, handlers] = usePick(onPick);
  useFrame((_, delta) => {
    const { scale } = ref.current;
    const goal = (open ? 1 : CLOSED_SCALE) + (hovered ? 0.06 : 0);
    if (reduced) return scale.setScalar(goal);
    const step = Math.min(delta, 0.03);
    speed.current += ((goal - scale.x) * 160 - speed.current * 9) * step;
    scale.setScalar(scale.x + speed.current * step);
  });
  const light = open ? SHOP_LIGHT[mode] : C.slate400;
  return (
    <group ref={ref} position={[SHOP_X, 0, 0]} scale={open ? 1 : CLOSED_SCALE} {...handlers}>
      <RoundedBox args={[2, 1.7, 1.6]} radius={0.08} position={[0, 0.85, 0]}>
        <meshStandardMaterial color={C.cream} roughness={0.6} />
      </RoundedBox>
      <RoundedBox args={[0.55, 1, 0.08]} radius={0.03} position={[0.5, 0.5, 0.82]}>
        <meshStandardMaterial color={C.cyan900} roughness={0.4} />
      </RoundedBox>
      <RoundedBox args={[0.85, 0.6, 0.08]} radius={0.03} position={[-0.42, 0.72, 0.82]}>
        <meshStandardMaterial
          color={open ? C.cyan300 : C.slate400}
          emissive={C.cyan500}
          emissiveIntensity={open ? 0.35 : 0}
          roughness={0.2}
        />
      </RoundedBox>
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} position={[-0.96 + i * 0.32, 1.36, 1.02]} rotation={[0.55, 0, 0]}>
          <boxGeometry args={[0.32, 0.06, 0.66]} />
          <meshStandardMaterial color={i % 2 ? C.cream : color} roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 1.95, 0]}>
        <sphereGeometry args={[0.16, 24, 24]} />
        <meshStandardMaterial color={light} emissive={light} emissiveIntensity={open ? 0.9 : 0} />
      </mesh>
      <Label position={[0, 2.55, 0]} text={name || "Your app"} strong={hovered} />
    </group>
  );
}

/** The AiREC logo. Its layers spread while it works on a call. */
function Airec({ busy }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  useFrame(({ clock }, delta) => {
    const wave = busy && !reduced ? Math.sin(clock.elapsedTime * 12) * 0.12 : 0;
    ref.current.children.forEach((layer, i) => {
      layer.position.y = MathUtils.damp(layer.position.y, 0.4 + i * (busy ? 0.72 : 0.55) + wave * (i - 1), 10, delta);
    });
  });
  return (
    <group position={[AIREC_X, 0, 0]}>
      <group ref={ref}>
        {[C.cyan500, C.ink, C.rose500].map((color, i) => (
          <RoundedBox
            key={color}
            args={[1.7, 0.3, 1.7]}
            radius={0.12}
            rotation={[0, Math.PI / 4, 0]}
            position={[0, 0.4 + i * 0.55, 0]}
          >
            <meshStandardMaterial color={color} roughness={0.3} />
          </RoundedBox>
        ))}
      </group>
      <Label position={[0, 2.55, 0]} text="AiREC" />
    </group>
  );
}

/** A call, reply or feedback event on its way between the two buildings. */
function Flight({ flight, onLanded }) {
  const ref = useRef(null);
  const progress = useRef(0);
  const reduced = useReducedMotion();
  const outbound = flight.kind === "request" || flight.kind === "event";
  useFrame((_, delta) => {
    if (progress.current >= 1) return;
    progress.current = reduced ? 1 : Math.min(progress.current + delta / FLIGHT_SECONDS, 1);
    const t = MathUtils.smoothstep(progress.current, 0, 1);
    API_PATH.getPoint(outbound ? t : 1 - t, ref.current.position);
    ref.current.rotation.set(t * 4, t * 6, 0);
    if (progress.current === 1) onLanded(flight.id);
  });
  return (
    <mesh ref={ref} position={outbound ? [-3, 1.3, -0.3] : [3, 1.2, -0.3]}>
      {flight.kind === "event" ? <octahedronGeometry args={[0.24]} /> : <boxGeometry args={[0.52, 0.34, 0.08]} />}
      <meshStandardMaterial color={FLIGHT_COLOR[flight.kind]} roughness={0.35} />
    </mesh>
  );
}

const slotFor = (i) => [-2.1 + (i % 4) * 0.66, 0.29 + Math.floor(i / 8) * 0.56, 1.9 + (Math.floor(i / 4) % 2) * 0.66];

/** One webhook. A new one flies in from AiREC; then it sits on the pile until someone opens it. */
function Parcel({ delivery, index, selected, onSelect }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const [hovered, handlers] = usePick(() => onSelect(delivery.id));
  const progress = useRef(null);
  const slot = useMemo(() => slotFor(index), [index]);
  const path = useMemo(() => curve(WEBHOOK_START, [1.5, 3, 2.4], slot), [slot]);
  const kind = deliveryKind(delivery);
  const refused = delivery.answer !== 200;

  useFrame((_, delta) => {
    progress.current ??= reduced || Date.now() - delivery.receivedAt > FRESH_MS ? 1 : 0;
    const group = ref.current;
    if (progress.current < 1) {
      progress.current = Math.min(progress.current + delta / FLIGHT_SECONDS, 1);
      const t = MathUtils.smoothstep(progress.current, 0, 1);
      path.getPoint(t, group.position);
      group.rotation.y = (1 - t) * 5;
      return;
    }
    const lift = selected ? 0.55 : hovered ? 0.15 : 0;
    group.position.set(slot[0], MathUtils.damp(group.position.y || slot[1], slot[1] + lift, 10, delta), slot[2]);
    group.rotation.y = selected && !reduced ? group.rotation.y + delta : MathUtils.damp(group.rotation.y, 0, 8, delta);
  });

  return (
    <group ref={ref} position={WEBHOOK_START} {...handlers}>
      <RoundedBox args={[0.54, 0.54, 0.54]} radius={0.05}>
        <meshStandardMaterial color={refused ? C.ink : PARCEL_COLOR[kind]} roughness={0.45} />
      </RoundedBox>
      <mesh>
        <boxGeometry args={[0.12, 0.555, 0.555]} />
        <meshStandardMaterial color={refused ? C.rose500 : C.cream} roughness={0.6} />
      </mesh>
      {(selected || hovered) && <Label position={[0, 0.6, 0]} strong text={selected ? "Opened" : "Open"} />}
    </group>
  );
}

/** A cable that grows from the shop to AiREC once the app is registered. */
function Wire({ points, color, open }) {
  const ref = useRef(null);
  const drawn = useRef(open ? 1 : 0);
  const reduced = useReducedMotion();
  const count = points.length - 1;
  useEffect(() => {
    if (!open) drawn.current = 0;
  }, [open]);
  useFrame((_, delta) => {
    if (open) drawn.current = reduced ? 1 : Math.min(drawn.current + delta * 0.9, 1);
    ref.current.geometry.instanceCount = Math.floor(drawn.current * count);
  });
  return <Line ref={ref} points={points} color={color} lineWidth={2} dashed dashSize={0.18} gapSize={0.14} />;
}

/** The customer's app and AiREC, with every real call and webhook moving between them. */
export default function Plaza({ shop, open, mode, busy, flights, onLanded, deliveries, selectedId, onSelect, onShop }) {
  // Oldest first, so a parcel keeps its place when a new one arrives.
  const parcels = useMemo(() => deliveries.slice(0, MAX_PARCELS).reverse(), [deliveries]);
  const apiLine = useMemo(() => API_PATH.getPoints(48), []);
  const webhookLine = useMemo(() => curve(WEBHOOK_START, [1.5, 3, 2.4], slotFor(1)).getPoints(48), []);
  return (
    <Rig sway={0.12} speed={0.1} tilt={0}>
      <group position={[0, -0.35, 0]}>
        <mesh position={[0, -0.16, 0.5]} scale={[1.45, 1, 0.68]}>
          <cylinderGeometry args={[4.3, 4.3, 0.3, 96]} />
          <meshStandardMaterial color={C.cyan700} roughness={0.8} />
        </mesh>
        <Wire points={apiLine} color={C.cyan300} open={open} />
        <Wire points={webhookLine} color={C.rose300} open={open} />
        {open && <Label position={[0, 3.15, -0.45]} text="API" />}
        {open && <Label position={[1.3, 2.05, 1.9]} text="Webhook" />}
        <Shop {...shop} open={open} mode={mode} onPick={onShop} />
        <Airec busy={busy} />
        {flights.map((flight) => (
          <Flight key={flight.id} flight={flight} onLanded={onLanded} />
        ))}
        {parcels.map((delivery, i) => (
          <Parcel
            key={delivery.id}
            delivery={delivery}
            index={i}
            selected={delivery.id === selectedId}
            onSelect={onSelect}
          />
        ))}
      </group>
    </Rig>
  );
}
