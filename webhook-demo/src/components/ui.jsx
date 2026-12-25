import { Loader2 } from "lucide-react";

export const Panel = ({ title, aside, className = "", children }) => (
  <section className={`min-w-0 bg-white rounded-3xl p-5 sm:p-7 ${className}`}>
    <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
      <h2 className="font-main text-2xl font-bold text-neutral-950">{title}</h2>
      {aside}
    </div>
    {children}
  </section>
);

const CONTROL =
  "w-full px-4 py-3 border border-slate-300 rounded-2xl bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-600";

export const Field = ({ label, hint, ...props }) => (
  <label className="block">
    <span className="block text-sm font-bold text-slate-800 mb-1.5">{label}</span>
    <input {...props} className={CONTROL} />
    {hint && <span className="block text-xs text-slate-600 mt-1.5">{hint}</span>}
  </label>
);

const LOOKS = {
  primary:
    "bg-gradient-to-br from-rose-800 via-neutral-900 to-cyan-900 hover:from-rose-700 hover:to-cyan-700 text-white",
  secondary: "bg-white border border-slate-300 hover:border-cyan-600 text-slate-800",
};

export const Button = ({ look = "primary", Icon, loading, className = "", children, ...props }) => {
  const Glyph = loading ? Loader2 : Icon;
  return (
    <button
      type="button"
      {...props}
      disabled={loading || props.disabled}
      className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold transition-all enabled:active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${LOOKS[look]} ${className}`}
    >
      {Glyph && <Glyph className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />}
      {children}
    </button>
  );
};

export const Problem = ({ children }) => (
  <p role="alert" className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-900 break-words">
    {children}
  </p>
);

export const Select = ({ label, children, ...props }) => (
  <label className="block min-w-0">
    <span className="block text-sm font-bold text-slate-800 mb-1.5 truncate">{label}</span>
    <select {...props} className={`${CONTROL} cursor-pointer`}>
      {children}
    </select>
  </label>
);
