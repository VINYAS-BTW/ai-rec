const EMPTY_LABELS = new Set(["", "nan", "none", "null"]);
const labelOf = (r) => String(r.value ?? r.title ?? r.item_title ?? r.item_id ?? r.id ?? "").trim();

/** Ranked results. Models return either { value, score } or { title, item_id }. */
export default function RecommendationList({ items = [] }) {
  const rows = items
    .map((r) => ({ label: labelOf(r), score: r.score == null ? null : Number(r.score) }))
    .filter((r) => !EMPTY_LABELS.has(r.label.toLowerCase()));

  if (!rows.length) {
    return (
      <p className="text-sm text-slate-600 font-third text-center py-6">
        No recommendations for this input. Try different values or fewer filters.
      </p>
    );
  }
  return (
    <ol className="space-y-2 font-third" aria-label="Recommendations">
      {rows.map(({ label, score }, i) => (
        <li key={i} className="flex items-center gap-4 px-4 py-3 bg-white border border-slate-200 rounded-2xl">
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
}
