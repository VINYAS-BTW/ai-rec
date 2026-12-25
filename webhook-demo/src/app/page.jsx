"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { RefreshCw } from "lucide-react";
import AskStep from "@/components/AskStep";
import Inbox from "@/components/Inbox";
import KindStep from "@/components/KindStep";
import RegisterStep from "@/components/RegisterStep";
import ResultsStep from "@/components/ResultsStep";
import Steps from "@/components/Steps";
import { airec, errorText } from "@/lib/airec";
import { deliveryKind, itemId, itemName, matchingCall } from "@/lib/delivery";
import { kindOf, SHOP_COLORS } from "@/lib/kinds";
import useConnection from "@/lib/useConnection";
import useInbox from "@/lib/useInbox";
import { useInputs, useModels } from "@/lib/useModels";

const Stage = dynamic(() => import("@/scene/Stage"), { ssr: false });

const WEBHOOK_WAIT_MS = 6000;
const FLIGHT_MS = 1200;
const MAX_CALLS = 50;
const ON_TURNTABLE = 10;
const COLORS = Object.values(SHOP_COLORS);
const EMPTY_QUERY = { choice: "", filters: {}, n: 8 };
const NO_INPUTS = { items: [], users: [], filters: [] };

const STATIONS = { app: "plaza", kind: "gallery", ask: "picker", results: "shelf", webhooks: "plaza" };
const HINTS = {
  register: "Click the shop to change its colour. Drag to look around.",
  app: "Drag to look around.",
  kind: "Click a stand to choose it.",
  item: "Click an item on the turntable. Drag to spin it.",
  person: "Click a person on the turntable. Drag to spin it.",
  needs: "Click a pillar to raise it, or an item to find similar ones. Drag to spin.",
  results: "Click a product to pick it up.",
  webhooks: "Click a parcel to open it.",
  busy: "Your request is on its way to AiREC.",
};

let nextFlight = 0;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export default function CustomerApp() {
  const [connection, setConnection] = useConnection();
  const { mode, deliveries, connected } = useInbox();
  const [health, setHealth] = useState(null);
  const [step, setStep] = useState("app");
  const [draft, setDraft] = useState({ name: "My shop", color: COLORS[0] });
  const [kindId, setKindId] = useState(null);
  const [pickedModelId, setPickedModelId] = useState(null);
  const [query, setQuery] = useState(EMPTY_QUERY);
  const [offset, setOffset] = useState(0);
  const [calls, setCalls] = useState([]); // newest first
  const [askError, setAskError] = useState("");
  const [busy, setBusy] = useState(false);
  const [flights, setFlights] = useState([]);
  const [active, setActive] = useState(null);
  const [feedback, setFeedback] = useState({}); // by position in the latest results
  const [parcelId, setParcelId] = useState(null);
  const [waitedFor, setWaitedFor] = useState(null); // start time of a call whose webhook is overdue

  const apiKey = connection?.apiKey;
  const trained = deliveries.filter((d) => deliveryKind(d) === "model_ready").length;
  const { models, error: modelsError, reload } = useModels(apiKey, trained);
  const model = models.find((m) => m.id === pickedModelId) || models.find((m) => m.model_type === kindId);
  const { inputs, error: inputsError } = useInputs(apiKey, model?.id);
  const availableKinds = useMemo(() => new Set(models.map((m) => m.model_type)), [models]);

  const shop = connection ? { name: connection.appName, color: connection.color || COLORS[0] } : draft;
  const people = kindId === "collaborative";
  const latest = calls[0];
  const webhook = latest && deliveries.find((d) => matchingCall(d, [latest]));
  const results = latest?.body.recommendations || [];

  const allChoices = (people ? inputs?.users : inputs?.items) || NO_INPUTS.items;
  const turntable = useMemo(() => {
    const shown = allChoices.slice(offset, offset + ON_TURNTABLE);
    if (!query.choice || shown.includes(query.choice)) return shown;
    return allChoices.includes(query.choice) ? [query.choice, ...shown.slice(1)] : shown;
  }, [allChoices, offset, query.choice]);

  const checkHealth = useCallback(() => airec("health").then(setHealth), []);
  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  useEffect(() => {
    if (!latest || webhook) return;
    const timer = setTimeout(() => setWaitedFor(latest.startedAt), WEBHOOK_WAIT_MS);
    return () => clearTimeout(timer);
  }, [latest, webhook]);

  const fly = (kind) => setFlights((prev) => [...prev, { id: nextFlight++, kind }]);
  const land = useCallback((id) => setFlights((prev) => prev.filter((f) => f.id !== id)), []);

  const connect = ({ apiKey: key, webhookUrl }) => {
    setConnection({ ...draft, appName: draft.name.trim(), apiKey: key, webhookUrl });
    checkHealth();
  };
  const disconnect = () => {
    setConnection(null);
    setKindId(null);
    setCalls([]);
    setQuery(EMPTY_QUERY);
  };

  const startModel = (kind, id) => {
    setKindId(kind);
    setPickedModelId(id);
    setQuery(EMPTY_QUERY);
    setOffset(0);
    setAskError("");
  };
  const setFilter = (name, value) => setQuery((q) => ({ ...q, filters: { ...q.filters, [name]: value } }));

  const send = async () => {
    const choice = query.choice.trim();
    const filters = Object.fromEntries(Object.entries(query.filters).filter(([, value]) => value !== undefined));
    const json = {
      project_id: model.id,
      ...(choice && { [people ? "user_id" : "item_title"]: choice }),
      ...(Object.keys(filters).length > 0 && { filters }),
      n: query.n,
    };
    const flight = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : FLIGHT_MS;
    setAskError("");
    setBusy(true);
    fly("request");
    const [reply] = await Promise.all([airec("recommend", { apiKey, json }), wait(flight)]);
    fly(reply.ok ? "response" : "failed");
    await wait(flight);
    setBusy(false);
    checkHealth();
    if (!reply.ok) return setAskError(errorText(reply));
    setCalls((prev) => [{ ...reply, json }, ...prev].slice(0, MAX_CALLS));
    setFeedback({});
    setActive(null);
    setStep("results");
  };

  const sendFeedback = async (index, type, fields) => {
    const item = results[index];
    const { project_id, user_id } = latest.json;
    const reply = await airec(`events/${type}`, {
      apiKey,
      json: { project_id, user_id, item_id: itemId(item), item_title: itemName(item), ...fields },
    });
    fly("event");
    setFeedback((prev) => {
      const before = prev[index] || { count: 0 };
      if (!reply.ok) return { ...prev, [index]: { ...before, error: errorText(reply) } };
      const change = { click: { clicked: true, skipped: false }, skip: { skipped: true }, rating: { rating: fields?.rating_value } };
      return { ...prev, [index]: { ...before, ...change[type], error: "", count: before.count + 1 } };
    });
  };

  const setMode = (next) =>
    fetch("/api/inbox", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: next }),
    });
  const clear = () => {
    setParcelId(null);
    fetch("/api/inbox", { method: "DELETE" });
  };
  const openParcel = (id) => {
    setParcelId(id);
    if (id) setStep("webhooks");
  };

  const open = {
    app: !busy,
    kind: Boolean(connection) && !busy,
    ask: Boolean(connection && model) && !busy,
    results: Boolean(latest) && !busy,
    webhooks: !busy,
  };
  const current = open[step] || busy ? step : "app";

  const askHint = people ? "person" : inputs?.filters.length ? "needs" : "item";
  const hint = busy ? "busy" : current === "ask" ? askHint : current === "app" && !connection ? "register" : current;

  const panels = {
    app: () => (
      <RegisterStep
        connection={connection}
        shop={shop}
        onShop={setDraft}
        onConnected={connect}
        onDisconnect={disconnect}
        onNext={() => setStep("kind")}
      />
    ),
    kind: () => (
      <KindStep
        models={models}
        error={modelsError}
        kindId={kindId}
        onKind={(id) => startModel(id, null)}
        modelId={model?.id}
        onModel={(id) => startModel(kindId, id)}
        onReload={reload}
        onNext={() => setStep("ask")}
      />
    ),
    ask: () => (
      <AskStep
        key={model.id}
        kind={kindOf(kindId)}
        inputs={inputs}
        inputsError={inputsError}
        query={query}
        onQuery={setQuery}
        onShuffle={() => setOffset((o) => (o + ON_TURNTABLE < allChoices.length ? o + ON_TURNTABLE : 0))}
        busy={busy}
        error={askError}
        onSend={send}
      />
    ),
    results: () => (
      <ResultsStep
        call={latest}
        active={active}
        onActive={setActive}
        feedback={feedback}
        onFeedback={sendFeedback}
        webhook={{
          delivery: webhook,
          late: waitedFor === latest.startedAt,
          connected,
          onOpen: () => openParcel(webhook.id),
        }}
        onAskAgain={() => setStep("ask")}
        onOtherKind={() => setStep("kind")}
      />
    ),
    webhooks: () => (
      <Inbox
        mode={mode}
        deliveries={deliveries}
        calls={calls}
        selectedId={parcelId}
        onSelect={openParcel}
        onMode={setMode}
        onClear={clear}
      />
    ),
  };

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_520px] min-h-screen text-white">
      <div className="relative lg:sticky lg:top-0 lg:h-screen lg:flex lg:flex-col lg:justify-between">
        <header className="relative z-10 pointer-events-none px-5 sm:px-8 pt-6 lg:pt-8">
          <h1 className="font-main text-3xl sm:text-5xl font-extrabold tracking-tight text-balance">
            Add recommendations to your app
          </h1>
        </header>
        <Stage
          station={busy ? "plaza" : STATIONS[current]}
          label="A 3D view of the current step. Everything in it can also be done in the panel."
          className="h-[360px] sm:h-[460px] lg:!absolute lg:inset-0 lg:h-full"
          plaza={{
            shop,
            open: Boolean(connection),
            mode,
            busy,
            flights,
            onLanded: land,
            deliveries,
            selectedId: parcelId,
            onSelect: openParcel,
            onShop: connection
              ? undefined
              : () => setDraft((d) => ({ ...d, color: COLORS[(COLORS.indexOf(d.color) + 1) % COLORS.length] })),
          }}
          gallery={{ availableKinds, kindId, onKind: (id) => startModel(id, null) }}
          picker={{
            choices: turntable,
            people,
            chosen: query.choice,
            onChoose: (choice) => setQuery((q) => ({ ...q, choice })),
            filters: inputs?.filters || NO_INPUTS.filters,
            values: query.filters,
            onFilter: setFilter,
          }}
          shelf={{ items: results, active, onActive: setActive, feedback }}
        />
        <p className="relative z-10 pointer-events-none font-sec text-sm text-cyan-100 px-5 sm:px-8 pb-5 lg:pb-8 text-center lg:text-left">
          {HINTS[hint]}
        </p>
      </div>

      <main className="px-3 sm:px-8 lg:pl-0 pb-10 lg:py-8 space-y-4 min-w-0">
        <Steps
          step={current}
          open={open}
          counts={{ results: results.length, webhooks: deliveries.length }}
          onStep={setStep}
        />
        {health && !health.ok && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-rose-900 px-5 py-4 text-sm">
            <span>
              {errorText(health)} Start AiREC, or set AIREC_WEBHOOK_URL in this app&apos;s .env.local file.
            </span>
            <button type="button" onClick={checkHealth} className="inline-flex items-center gap-2 font-bold cursor-pointer">
              <RefreshCw className="w-4 h-4" /> Check again
            </button>
          </div>
        )}
        {panels[current]()}
      </main>
    </div>
  );
}
