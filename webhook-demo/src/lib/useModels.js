"use client";

import { useEffect, useState } from "react";
import { airec, errorText } from "./airec";
import { sortFilters } from "./filters";

const outdated = (reply) => reply.status === 404 && typeof reply.body === "string";
const explain = (reply) =>
  outdated(reply)
    ? "This AiREC is an older version that cannot list its models. Rebuild it with: docker compose up -d --build webhooks back2"
    : errorText(reply);

/** The trained models this app may use. `version` reloads them when it changes. */
export function useModels(apiKey, version) {
  const [state, setState] = useState({ models: [], error: "" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!apiKey) return;
    let current = true;
    airec("models", { apiKey }).then((reply) => {
      if (current) setState(reply.ok ? { models: reply.body, error: "" } : { models: [], error: explain(reply) });
    });
    return () => {
      current = false;
    };
  }, [apiKey, version, attempt]);
  return { ...state, reload: () => setAttempt((n) => n + 1) };
}

/** What a request to one model can contain: { items, users, filters }. Null while loading. */
export function useInputs(apiKey, modelId) {
  const [state, setState] = useState({ modelId: null });
  useEffect(() => {
    if (!apiKey || !modelId) return;
    let current = true;
    airec(`models/${modelId}`, { apiKey }).then((reply) => {
      if (!current) return;
      setState({
        modelId,
        inputs: reply.ok ? { ...reply.body, filters: sortFilters(reply.body.filters) } : null,
        error: reply.ok ? "" : errorText(reply),
      });
    });
    return () => {
      current = false;
    };
  }, [apiKey, modelId]);
  const loaded = state.modelId === modelId;
  return { inputs: loaded ? state.inputs : null, error: loaded ? state.error : "" };
}
