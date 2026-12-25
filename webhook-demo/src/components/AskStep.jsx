"use client";

import { useId, useState } from "react";
import { Loader2, Send, Shuffle, X } from "lucide-react";
import { roundFor } from "@/lib/filters";
import { Button, Field, Panel, Problem, Select } from "./ui";

const FIRST_FILTERS = 6; // the ones that also stand on the stage

function FilterControl({ filter, value, onChange }) {
  const set = value !== undefined;
  if (filter.type === "choice") {
    return (
      <Select label={filter.name} value={value ?? ""} onChange={(e) => onChange(e.target.value || undefined)}>
        <option value="">Any</option>
        {filter.values.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </Select>
    );
  }
  return (
    <div>
      <div className="flex items-center justify-between h-6 mb-1.5 text-sm">
        <span className="font-bold text-slate-800 truncate">{filter.name}</span>
        <span className="flex items-center gap-1 text-slate-600">
          {set ? value : "Any"}
          {set && (
            <button
              type="button"
              aria-label={`Clear ${filter.name}`}
              onClick={() => onChange(undefined)}
              className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </span>
      </div>
      <input
        type="range"
        aria-label={filter.name}
        aria-valuetext={set ? String(value) : "Any"}
        min={filter.min}
        max={filter.max}
        step={(filter.max - filter.min) / 100}
        value={value ?? (filter.min + filter.max) / 2}
        onChange={(e) => onChange(roundFor(filter, Number(e.target.value)))}
        className={`w-full h-10 cursor-pointer accent-rose-600 ${set ? "" : "opacity-40"}`}
      />
    </div>
  );
}

export default function AskStep({ kind, inputs, inputsError, query, onQuery, onShuffle, busy, error, onSend }) {
  const listId = useId();
  const [showAll, setShowAll] = useState(false);

  if (inputsError || !inputs) {
    return (
      <Panel title={kind.title}>
        {inputsError ? (
          <Problem>{inputsError}</Problem>
        ) : (
          <p role="status" className="flex items-center gap-2 text-sm text-slate-600">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading the model&apos;s options…
          </p>
        )}
      </Panel>
    );
  }

  const byPerson = kind.id === "collaborative";
  const { filters } = inputs;
  const choices = byPerson ? inputs.users : inputs.items;
  const shown = showAll ? filters : filters.slice(0, FIRST_FILTERS);
  const setFilter = (name, value) => onQuery({ ...query, filters: { ...query.filters, [name]: value } });
  const wanted = Object.values(query.filters).filter((v) => v !== undefined).length;
  const ready = Boolean(query.choice.trim()) || wanted > 0;

  const submit = (e) => {
    e.preventDefault();
    if (ready) onSend();
  };

  return (
    <Panel title={kind.title}>
      <form onSubmit={submit} className="space-y-5">
        <div className="flex items-end gap-2">
          <div className="flex-1 min-w-0">
            <Field
              label={byPerson ? "Person" : filters.length ? "Similar to (optional)" : "Item they are looking at"}
              list={listId}
              value={query.choice}
              onChange={(e) => onQuery({ ...query, choice: e.target.value })}
              placeholder={choices[0]}
              autoComplete="off"
            />
          </div>
          <Button look="secondary" Icon={Shuffle} onClick={onShuffle} aria-label="Show others on the turntable" />
        </div>
        <datalist id={listId}>
          {choices.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>

        {filters.length > 0 && (
          <fieldset>
            <legend className="font-main text-lg font-bold text-slate-950 mb-3">What matters to you?</legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-4">
              {shown.map((filter) => (
                <FilterControl
                  key={filter.name}
                  filter={filter}
                  value={query.filters[filter.name]}
                  onChange={(value) => setFilter(filter.name, value)}
                />
              ))}
            </div>
            {filters.length > FIRST_FILTERS && (
              <button
                type="button"
                aria-expanded={showAll}
                onClick={() => setShowAll(!showAll)}
                className="mt-3 text-sm font-bold text-cyan-800 underline underline-offset-4 cursor-pointer"
              >
                {showAll ? "Show fewer" : `Show ${filters.length - FIRST_FILTERS} more`}
              </button>
            )}
          </fieldset>
        )}

        <label className="block">
          <span className="block text-sm font-bold text-slate-800 mb-1.5">Results: {query.n}</span>
          <input
            type="range"
            min={3}
            max={12}
            value={query.n}
            onChange={(e) => onQuery({ ...query, n: Number(e.target.value) })}
            className="w-full accent-rose-600 cursor-pointer"
          />
        </label>

        {error && <Problem>{error}</Problem>}
        <Button type="submit" Icon={Send} loading={busy} disabled={!ready}>
          {ready ? "Get recommendations" : byPerson ? "Pick a person" : filters.length ? "Pick a value or an item" : "Pick an item"}
        </Button>
      </form>
    </Panel>
  );
}
