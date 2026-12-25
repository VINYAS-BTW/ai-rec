"use client";

import { ArrowRight, RefreshCw } from "lucide-react";
import { KINDS } from "@/lib/kinds";
import { Button, Panel, Problem, Select } from "./ui";

export default function KindStep({ models, error, kindId, onKind, modelId, onModel, onReload, onNext }) {
  const ofKind = (id) => models.filter((m) => m.model_type === id);
  const choices = kindId ? ofKind(kindId) : [];
  return (
    <Panel title="What do you want to recommend?">
      {error && (
        <div className="mb-4 space-y-3">
          <Problem>{error}</Problem>
          <Button look="secondary" Icon={RefreshCw} onClick={onReload}>
            Try again
          </Button>
        </div>
      )}
      <div role="group" aria-label="Kind of recommendation" className="space-y-2">
        {KINDS.map(({ id, title, text, data }) => {
          const available = ofKind(id).length > 0;
          const selected = id === kindId;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={selected}
              disabled={!available}
              onClick={() => onKind(id)}
              className={`w-full text-left rounded-2xl border-2 px-4 py-3 transition-colors ${
                selected
                  ? "border-rose-500 bg-rose-50"
                  : available
                    ? "border-slate-200 hover:border-cyan-500 cursor-pointer"
                    : "border-slate-100 bg-slate-50 cursor-not-allowed"
              }`}
            >
              <span className={`block font-main text-lg font-bold ${available ? "text-slate-950" : "text-slate-600"}`}>
                {title}
              </span>
              <span className="block text-sm text-slate-600">
                {available ? text : `No trained model yet. To add one, upload ${data} in AiREC's Recommender Studio.`}
              </span>
            </button>
          );
        })}
      </div>
      {choices.length > 0 && (
        <div className="mt-5 space-y-5">
          <Select label="Model" value={modelId} onChange={(e) => onModel(Number(e.target.value))}>
            {choices.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} (#{m.id})
              </option>
            ))}
          </Select>
          <Button Icon={ArrowRight} onClick={onNext}>
            Continue
          </Button>
        </div>
      )}
    </Panel>
  );
}
