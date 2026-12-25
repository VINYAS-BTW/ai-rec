import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

const MAX_SHOWN = 200;

/** Dropdown for long option lists: type to filter, click to choose. */
export default function SearchableSelect({ value, onChange, options, placeholder = "Any", label }) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const containerRef = useRef(null);

  const matches = useMemo(() => {
    const f = filter.trim().toLowerCase();
    return f ? options.filter((o) => String(o).toLowerCase().includes(f)) : options;
  }, [options, filter]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e) => !containerRef.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const choose = (option) => {
    onChange(option);
    setOpen(false);
    setFilter("");
  };

  return (
    <div ref={containerRef} className="relative font-third text-sm">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="w-full px-4 py-3 border border-slate-200 rounded-2xl shadow-sm bg-white text-left hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-cyan-400 flex items-center justify-between"
      >
        <span className={`truncate ${value ? "" : "text-slate-500"}`}>{value || placeholder}</span>
        <ChevronDown
          className={`w-5 h-5 text-slate-400 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="absolute z-20 mt-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
          <input
            type="text"
            autoFocus
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Type to filter…"
            className="w-full px-3 py-2 border-b border-slate-200 focus:outline-none"
          />
          <div className="max-h-48 overflow-y-auto">
            <button
              type="button"
              onClick={() => choose("")}
              className="w-full px-3 py-2 text-left text-slate-500 hover:bg-slate-100"
            >
              {placeholder}
            </button>
            {matches.slice(0, MAX_SHOWN).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => choose(option)}
                className={`w-full px-3 py-2 text-left hover:bg-cyan-50 ${value === option ? "bg-cyan-50 text-cyan-800" : ""}`}
              >
                {option}
              </button>
            ))}
            {matches.length > MAX_SHOWN && (
              <p className="px-3 py-2 text-xs text-slate-500">
                {matches.length - MAX_SHOWN} more. Type to narrow the list.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
