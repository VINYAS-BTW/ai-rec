"use client";

import { useMemo, useState } from "react";
import { ResultsMap } from "@/scenes";
const EMPTY_LABELS = new Set(["", "nan", "none", "null"]);
const labelOf = (r) => String(r.value ?? r.title ?? r.item_title ?? r.item_id ?? r.id ?? "").trim();

/** Ranked results. Models return either { value, score } or { title, item_id }. `map` adds the 3D view. */
export default function RecommendationList({ items = [], map = false }) {
  const [active, setActive] = useState(null);
  const rows = useMemo(
    () =>
      items
        .map((r) => ({ label: labelOf(r), score: r.score == null ? null : Number(r.score) }))
        .filter((r) => !EMPTY_LABELS.has(r.label.toLowerCase())),
    [items],
  );

  if (!rows.length) {
    return (
      <p className="text-sm text-slate-600 font-third text-center py-6">
        No recommendations for this input. Try different values or fewer filters.
      </p>
    );
  }
  const list = (
    <ol className="space-y-2 font-third" aria-label="Recommendations">
      {rows.map(({ label, score }, i) => (
        <li
          key={i}
          onPointerEnter={() => setActive(i)}
          onPointerLeave={() => setActive(null)}
          className={`flex items-center gap-4 px-4 py-3 border rounded-2xl transition-colors ${
            i === active ? "bg-rose-50 border-rose-300" : "bg-white border-slate-200"
          }`}
        >
          <span className="w-8 h-8 bg-slate-900 rounded-xl flex items-center justify-center text-white font-bold text-xs shrink-0">
            {i + 1}
          </span>
          <span className="flex-1 min-w-0 text-sm font-semibold text-slate-900 break-words">{label}</span>
          {Number.isFinite(score) && (
            <span className="text-xs text-slate-500 whitespace-nowrap">score {score.toFixed(3)}</span>
          )}
        </li>
      ))}
    </ol>
  );
  if (!map) return list;
  return (
    <div className="space-y-4">
      <div className="h-[320px] sm:h-[380px] rounded-3xl overflow-hidden bg-gradient-to-br from-rose-50 via-white to-cyan-50">
        <ResultsMap rows={rows} active={active} onActive={setActive} className="h-full" />
      </div>
      <p className="text-sm text-slate-600 font-third">
        Better matches sit closer to the centre. Point at a result to find it in the list.
      </p>
      {list}
    </div>
  );
}
