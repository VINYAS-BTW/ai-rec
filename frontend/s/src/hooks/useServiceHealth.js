import { useEffect, useState } from "react";
import { API_AUTH, API_BACKEND, API_WEBHOOK } from "../api";

const REFRESH_MS = 30_000;
const kafkaOk = (s) => Boolean(s.enabled && !s.circuit_breaker_open && !s.last_error);

const SERVICES = [
  { key: "ml", label: "ML backend", url: API_BACKEND, probe: "/health" },
  { key: "webhooks", label: "Webhooks", url: API_WEBHOOK, probe: "/health" },
  { key: "auth", label: "Auth", url: API_AUTH, probe: "/" },
  { key: "kafka", label: "Kafka", url: API_BACKEND, probe: "/kafka/status", isOk: kafkaOk },
];

async function probe({ url, probe: path, isOk }) {
  const started = performance.now();
  try {
    const res = await fetch(url + path, { signal: AbortSignal.timeout(5000) });
    const latency = `${Math.round(performance.now() - started)}ms`;
    const ok = res.ok && (!isOk || isOk(await res.json()));
    return { status: ok ? "ok" : "degraded", latency };
  } catch {
    return { status: "offline", latency: null };
  }
}

/** Polls every service; returns [{ key, label, url, status, latency }]. */
export default function useServiceHealth() {
  const [services, setServices] = useState(() =>
    SERVICES.map((s) => ({ ...s, status: "checking", latency: null })),
  );

  useEffect(() => {
    let active = true;
    const check = async () => {
      const results = await Promise.all(SERVICES.map(probe));
      if (active) setServices(SERVICES.map((s, i) => ({ ...s, ...results[i] })));
    };
    check();
    const timer = setInterval(check, REFRESH_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  return services;
}
