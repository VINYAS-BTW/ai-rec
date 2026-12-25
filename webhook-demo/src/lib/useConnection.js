"use client";

import { useSyncExternalStore } from "react";

const KEY = "airec-demo:connection";
const CHANGED = "airec-demo:changed";

function subscribe(onChange) {
  window.addEventListener(CHANGED, onChange);
  return () => window.removeEventListener(CHANGED, onChange);
}

/** The registered app { appName, apiKey, webhookUrl }, kept in this browser. */
export default function useConnection() {
  const saved = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(KEY),
    () => null,
  );
  const save = (connection) => {
    if (connection) localStorage.setItem(KEY, JSON.stringify(connection));
    else localStorage.removeItem(KEY);
    window.dispatchEvent(new Event(CHANGED));
  };
  return [saved ? JSON.parse(saved) : null, save];
}
