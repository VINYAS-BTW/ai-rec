"use client";

import SearchableSelect from "@/components/SearchableSelect";
import { Input } from "@/components/ui";

/** Starting value for a constraint: middle of a numeric range, or the first category. */
function defaultValue({ column_type, numeric_range, values }) {
  if (column_type === "numeric" && numeric_range) {
    return String(Number(((numeric_range.min + numeric_range.max) / 2).toFixed(6)));
  }
  return values?.[0] ?? "";
}

/**
 * Pick feature columns and set a value for each.
 * `value` holds only the chosen columns: { column: value }.
 */
export default function ConstraintFields({ columns, value, onChange }) {
  const toggle = (column) => {
    const next = { ...value };
    if (column.name in next) delete next[column.name];
    else next[column.name] = defaultValue(column);
    onChange(next);
  };

  return (
    <div className="space-y-4 font-third">
      <div className="flex flex-wrap gap-2">
        {columns.map((column) => {
          const on = column.name in value;
          return (
            <button
              key={column.name}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(column)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
                on
                  ? "bg-cyan-50 border-cyan-300 text-cyan-900"
                  : "bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300"
              }`}
            >
              {column.name}
            </button>
          );
        })}
      </div>

      {columns
        .filter((column) => column.name in value)
        .map((column) => {
          const range = column.column_type === "numeric" ? column.numeric_range : null;
          const set = (v) => onChange({ ...value, [column.name]: v });
          return (
            <div key={column.name}>
              <p className="text-xs font-bold text-slate-600 mb-1">
                {column.name}
                {range && (
                  <span className="text-slate-500 font-normal ml-1">
                    ({range.min} – {range.max})
                  </span>
                )}
              </p>
              {range ? (
                <Input
                  type="number"
                  step="any"
                  aria-label={column.name}
                  min={range.min}
                  max={range.max}
                  value={value[column.name]}
                  onChange={(e) => set(e.target.value)}
                />
              ) : (
                <SearchableSelect
                  label={column.name}
                  value={value[column.name]}
                  onChange={set}
                  options={column.values || []}
                />
              )}
            </div>
          );
        })}
    </div>
  );
}
