"use client";

import { useEffect, useRef } from "react";
import { Trash2 } from "lucide-react";
import { deliveryKind, KIND_LABELS, matchingCall } from "@/lib/delivery";
import { Button, Panel } from "./ui";

const MODES = [
  { id: "ok", label: "Accept", text: "Your app answers 200." },
  { id: "error", label: "Fail", text: "Your app answers 500. AiREC logs it and does not send a result again." },
  { id: "slow", label: "Too slow", text: "Your app takes 12 seconds. AiREC stops waiting after 10." },
];
const ANSWERS = {
  200: "You answered 200",
  400: "Not valid JSON, answered 400",
  500: "You answered 500",
  slow: "You answered too late",
};

function Details({ delivery, calls }) {
  const call = matchingCall(delivery, calls);
  const isResult = deliveryKind(delivery) === "recommendations";
  return (
    <div className="px-4 pb-4 space-y-3">
      {isResult && (
        <p className={`text-sm font-bold ${call ? "text-cyan-800" : "text-slate-600"}`}>
          {call
            ? `Matches the API response, and arrived ${Math.max(delivery.receivedAt - call.startedAt, 0)} ms after you sent the request.`
            : "No request on this page has the same results. It may be from before you reloaded."}
        </p>
      )}
      <pre className="max-h-72 overflow-auto rounded-2xl bg-neutral-950 text-cyan-100 text-xs leading-relaxed p-4">
        {delivery.valid ? JSON.stringify(delivery.body, null, 2) : delivery.body}
      </pre>
    </div>
  );
}

export default function Inbox({ mode, deliveries, calls, selectedId, onSelect, onMode, onClear }) {
  const selectedRef = useRef(null);
  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);

  return (
    <Panel
      title="Webhooks received"
      aside={
        deliveries.length > 0 && (
          <Button look="secondary" Icon={Trash2} onClick={onClear} className="!px-4 !py-2">
            Clear
          </Button>
        )
      }
    >
      <div role="group" aria-label="How your app answers" className="flex gap-1 p-1 rounded-2xl bg-slate-100">
        {MODES.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={mode === id}
            onClick={() => onMode(id)}
            className={`flex-1 px-3 py-2 rounded-xl text-sm font-bold cursor-pointer ${
              mode === id ? "bg-neutral-900 text-white" : "text-slate-700 hover:text-slate-950"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <p className="text-sm text-slate-600 mt-2 mb-5">{MODES.find((m) => m.id === mode).text}</p>

      {deliveries.length === 0 ? (
        <p className="rounded-2xl bg-slate-50 px-5 py-8 text-center text-sm text-slate-600">
          Nothing yet. Send a request, or train a model in AiREC, and the webhook lands here.
        </p>
      ) : (
        <ul className="space-y-2 max-h-[640px] overflow-y-auto" aria-label="Webhooks">
          {deliveries.map((delivery) => {
            const open = delivery.id === selectedId;
            return (
              <li
                key={delivery.id}
                ref={open ? selectedRef : null}
                className={`rounded-2xl border ${open ? "border-rose-400 bg-rose-50" : "border-slate-200"}`}
              >
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => onSelect(open ? null : delivery.id)}
                  className="w-full px-4 py-3 text-left cursor-pointer"
                >
                  <span className="flex justify-between gap-3 text-sm font-bold text-slate-900">
                    {KIND_LABELS[deliveryKind(delivery)]}
                    <span className="font-normal text-slate-600">
                      {new Date(delivery.receivedAt).toLocaleTimeString()}
                    </span>
                  </span>
                  <span className="block text-xs text-slate-600 mt-0.5">
                    {ANSWERS[delivery.answer]}, {delivery.size.toLocaleString()} bytes
                  </span>
                </button>
                {open && <Details delivery={delivery} calls={calls} />}
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
