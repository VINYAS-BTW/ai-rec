import crypto from "node:crypto";

const MAX_DELIVERIES = 50;

/** Lives on globalThis because each route is bundled separately, and hot reloads replace modules. */
const store = (globalThis.__airecInbox ??= { mode: "ok", deliveries: [], listeners: new Set() });

/** How the receiver answers AiREC: normally, with an error, or too late. */
export const MODES = ["ok", "error", "slow"];

export const snapshot = () => ({ mode: store.mode, deliveries: store.deliveries });

function publish() {
  for (const listener of store.listeners) listener(snapshot());
}

export function subscribe(listener) {
  store.listeners.add(listener);
  return () => store.listeners.delete(listener);
}

export function setMode(mode) {
  store.mode = mode;
  publish();
}

export function clearDeliveries() {
  store.deliveries = [];
  publish();
}

export function addDelivery({ body, valid, size, answer }) {
  const delivery = { id: crypto.randomUUID(), receivedAt: Date.now(), body, valid, size, answer };
  store.deliveries = [delivery, ...store.deliveries].slice(0, MAX_DELIVERIES);
  publish();
}
