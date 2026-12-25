"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Check, Circle, RefreshCw } from "lucide-react";
import Connect from "@/components/Connect";
import Inbox from "@/components/Inbox";
import Request from "@/components/Request";
import { airec, errorText } from "@/lib/airec";
import { matchingCall } from "@/lib/delivery";
import useConnection from "@/lib/useConnection";
import useInbox from "@/lib/useInbox";

const World = dynamic(() => import("@/scene/World"), { ssr: false });

const WEBHOOK_WAIT_MS = 5000;
const MAX_CALLS = 50;

let nextFlight = 0;

export default function CustomerApp() {
  const [connection, setConnection] = useConnection();
  const { mode, deliveries, connected } = useInbox();
  const [health, setHealth] = useState(null);
  const [calls, setCalls] = useState([]); // newest first
  const [busy, setBusy] = useState(false);
  const [flights, setFlights] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [waitedFor, setWaitedFor] = useState(null); // start time of a call whose webhook is overdue

  const latest = calls[0];
  const arrived = latest?.ok && deliveries.some((d) => matchingCall(d, [latest]));

  const checkHealth = useCallback(() => airec("health").then(setHealth), []);
  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  useEffect(() => {
    if (!latest?.ok || arrived) return;
    const timer = setTimeout(() => setWaitedFor(latest.startedAt), WEBHOOK_WAIT_MS);
    return () => clearTimeout(timer);
  }, [latest, arrived]);

  const fly = (kind) => setFlights((prev) => [...prev, { id: nextFlight++, kind }]);
  const land = useCallback((id) => setFlights((prev) => prev.filter((f) => f.id !== id)), []);

  const connect = (next) => {
    setConnection(next);
    setCalls([]);
    setFeedbackSent(false);
  };

  const send = async (json) => {
    setBusy(true);
    fly("request");
    const reply = await airec("recommend", { apiKey: connection.apiKey, json });
    fly(reply.ok ? "response" : "failed");
    setCalls((prev) => [{ ...reply, json }, ...prev].slice(0, MAX_CALLS));
    setBusy(false);
    checkHealth();
  };

  const feedback = async (type, fields) => {
    fly("event");
    const { project_id, user_id } = latest.json;
    const reply = await airec(`events/${type}`, {
      apiKey: connection.apiKey,
      json: { project_id, user_id, ...fields },
    });
    if (reply.ok) setFeedbackSent(true);
    return reply;
  };

  const setMode = (next) =>
    fetch("/api/inbox", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: next }),
    });
  const clear = () => {
    setSelectedId(null);
    fetch("/api/inbox", { method: "DELETE" });
  };

  const checks = [
    ["AiREC is running", health?.ok],
    ["App connected", Boolean(connection)],
    ["API answered", Boolean(latest?.ok)],
    ["Webhook matches the API", Boolean(arrived)],
    ["Feedback accepted", feedbackSent],
  ];

  return (
    <div className="min-h-screen text-white">
      <header className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 pt-8">
        <h1 className="font-main text-4xl sm:text-6xl font-extrabold tracking-tight text-balance">
          AiREC from the customer&apos;s side
        </h1>
        <p className="font-sec text-lg text-cyan-100 mt-3 max-w-2xl">
          This page acts as a customer&apos;s app. It calls the real API and receives the real webhooks.
        </p>
      </header>

      <World
        mode={mode}
        busy={busy}
        flights={flights}
        onLanded={land}
        deliveries={deliveries}
        selectedId={selectedId}
        onSelect={setSelectedId}
        className="h-[380px] sm:h-[500px]"
      />

      <main className="max-w-7xl mx-auto px-3 sm:px-8 pb-12 space-y-5">
        <ul aria-label="Test progress" className="flex flex-wrap gap-x-7 gap-y-2 px-2 pb-1">
          {checks.map(([label, done]) => (
            <li
              key={label}
              className={`flex items-center gap-2 text-sm font-bold ${done ? "text-white" : "text-cyan-200"}`}
            >
              {done ? (
                <span className="w-5 h-5 rounded-full bg-rose-600 flex items-center justify-center">
                  <Check className="w-3.5 h-3.5" strokeWidth={3} />
                </span>
              ) : (
                <Circle className="w-5 h-5" />
              )}
              {label}
              <span className="sr-only">{done ? "(done)" : "(not yet)"}</span>
            </li>
          ))}
        </ul>

        {health && !health.ok && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-rose-900 px-5 py-4 text-sm"
          >
            <span>
              {errorText(health)} Start the webhooks service, or set AIREC_WEBHOOK_URL in this app&apos;s .env.local
              file.
            </span>
            <button
              type="button"
              onClick={checkHealth}
              className="inline-flex items-center gap-2 font-bold cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" /> Check again
            </button>
          </div>
        )}
        {!arrived && latest?.ok && waitedFor === latest.startedAt && (
          <p role="alert" className="rounded-2xl bg-rose-900 px-5 py-4 text-sm">
            {connected
              ? "The API answered, but no webhook arrived. If AiREC runs in Docker, choose Use another app and tick AiREC runs in Docker."
              : "This page lost the connection to its own server, so it cannot show new webhooks."}
          </p>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.15fr] gap-5 items-start">
          <div className="space-y-5 min-w-0">
            <Connect connection={connection} onChange={connect} />
            <Inbox
              mode={mode}
              deliveries={deliveries}
              calls={calls}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onMode={setMode}
              onClear={clear}
            />
          </div>
          <Request enabled={Boolean(connection)} busy={busy} call={latest} onSend={send} onFeedback={feedback} />
        </div>
      </main>
    </div>
  );
}
