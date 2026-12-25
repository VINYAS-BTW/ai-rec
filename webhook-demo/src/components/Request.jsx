"use client";

import { useState } from "react";
import { Eye, MousePointerClick, Send, SkipForward, Star } from "lucide-react";
import { errorText } from "@/lib/airec";
import { itemId, itemName } from "@/lib/delivery";
import { Button, Field, Panel, Problem } from "./ui";

const FEEDBACK = [
  { type: "click", label: "Click", done: "Clicked", Icon: MousePointerClick },
  { type: "dwell", label: "View for 5 seconds", done: "Viewed", Icon: Eye, fields: { dwell_time_ms: 5000 } },
  { type: "skip", label: "Skip", done: "Skipped", Icon: SkipForward },
];

function Item({ item, rank, onFeedback }) {
  const [sent, setSent] = useState("");
  const [error, setError] = useState("");

  const send = async (type, done, fields) => {
    setError("");
    const reply = await onFeedback(type, { item_id: itemId(item), item_title: itemName(item), ...fields });
    if (reply.ok) setSent(done);
    else setError(errorText(reply));
  };

  return (
    <li className="py-3 border-t border-slate-200 first:border-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="w-6 text-sm font-bold text-slate-500">{rank}</span>
        <span className="flex-1 min-w-[140px] font-bold text-slate-900 break-words">{itemName(item)}</span>
        <span className="flex items-center gap-1">
          {FEEDBACK.map(({ type, label, done, Icon, fields }) => (
            <button
              key={type}
              type="button"
              title={label}
              aria-label={`${label}: ${itemName(item)}`}
              onClick={() => send(type, done, fields)}
              className="p-2 rounded-xl text-slate-600 hover:bg-cyan-50 hover:text-cyan-800 cursor-pointer"
            >
              <Icon className="w-4 h-4" />
            </button>
          ))}
          <select
            aria-label={`Rate ${itemName(item)}`}
            value=""
            onChange={(e) => send("rating", `Rated ${e.target.value}`, { rating_value: Number(e.target.value) })}
            className="py-1.5 px-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 bg-white cursor-pointer"
          >
            <option value="" disabled>
              Rate
            </option>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n} of 5
              </option>
            ))}
          </select>
        </span>
      </div>
      {sent && (
        <p role="status" className="ml-9 mt-1 flex items-center gap-1.5 text-xs text-cyan-800">
          <Star className="w-3 h-3" /> {sent}. AiREC accepted the event.
        </p>
      )}
      {error && <p className="ml-9 mt-1 text-xs text-rose-800">{error}</p>}
    </li>
  );
}

export default function Request({ enabled, busy, call, onSend, onFeedback }) {
  const [form, setForm] = useState({ project_id: "", item_title: "", user_id: "" });
  const bind = (key) => ({ value: form[key], onChange: (e) => setForm((f) => ({ ...f, [key]: e.target.value })) });
  const items = call?.ok ? call.body.recommendations : [];

  const submit = (e) => {
    e.preventDefault();
    onSend({
      project_id: Number(form.project_id),
      ...(form.item_title.trim() && { item_title: form.item_title.trim() }),
      ...(form.user_id.trim() && { user_id: form.user_id.trim() }),
    });
  };

  return (
    <Panel title="Ask for recommendations">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Field label="Project ID" type="number" min={1} required {...bind("project_id")} placeholder="12" />
          <Field label="Item" {...bind("item_title")} placeholder="Carrier_0001" />
          <Field label="User ID" {...bind("user_id")} placeholder="U0001" />
        </div>
        <p className="text-sm text-slate-600">
          The project ID is the # number in Recommender Studio. Give an item, or a user for a collaborative model.
        </p>
        <Button type="submit" Icon={Send} loading={busy} disabled={!enabled}>
          {enabled ? "Send request" : "Connect first"}
        </Button>
      </form>
      {call && (
        <div className="mt-6">
          {call.ok ? (
            <>
              <p className="text-sm text-slate-600">
                {items.length} results from a {call.body.model_type?.replace("_", "-")} model in{" "}
                {call.finishedAt - call.startedAt} ms. Send feedback as a shopper would:
              </p>
              <ol className="mt-2" aria-label="Recommendations">
                {items.map((item, i) => (
                  <Item key={`${call.startedAt}-${i}`} item={item} rank={i + 1} onFeedback={onFeedback} />
                ))}
              </ol>
            </>
          ) : (
            <Problem>{errorText(call)}</Problem>
          )}
        </div>
      )}
    </Panel>
  );
}
