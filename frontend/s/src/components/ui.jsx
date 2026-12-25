"use client";

import { useEffect, useRef } from "react";
import { animate, useReducedMotion } from "framer-motion";
import { AlertCircle, ChevronDown, Loader2 } from "lucide-react";
import Tilt from "./Tilt";

export const Card = ({ children, className = "" }) => (
  <div className={`bg-white rounded-3xl border border-slate-200 shadow-sm ${className}`}>{children}</div>
);

/** Title and description every app page opens with; `scene` sits beside them on wide screens. */
export const PageShell = ({ title, description, narrow = false, scene, children }) => (
  <div className="px-5 py-8 lg:px-10 lg:py-10">
    <div className={`${narrow ? "max-w-4xl" : "max-w-6xl xl:max-w-7xl"} mx-auto space-y-8`}>
      <header className="flex items-center justify-between gap-6">
        <div className="space-y-3 min-w-0">
          <h1
            className={`text-4xl ${narrow ? "" : "lg:text-6xl"} font-bold text-neutral-900 font-main tracking-tight text-balance break-words`}
          >
            {title}
          </h1>
          <p className="text-base text-slate-600 max-w-2xl font-third leading-relaxed">{description}</p>
        </div>
        {scene}
      </header>
      {children}
    </div>
  </div>
);

/** Counts up to a number; anything else is shown as it is. */
function Value({ value }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const target = typeof value === "number" ? value : null;
  const last = useRef(0);
  useEffect(() => {
    if (target === null) return;
    const controls = animate(last.current, target, {
      duration: reduced ? 0 : 0.8,
      ease: "easeOut",
      onUpdate: (v) => {
        last.current = v;
        if (ref.current) ref.current.textContent = Math.round(v).toLocaleString();
      },
    });
    return () => controls.stop();
  }, [target, reduced]);
  return target === null ? <span>{value}</span> : <span ref={ref}>{target.toLocaleString()}</span>;
}

export const StatCard = ({ label, value, hint, Icon }) => (
  <Tilt
    max={9}
    className="group relative bg-white rounded-3xl border border-slate-200 shadow-sm hover:shadow-lg transition-shadow overflow-hidden p-6"
  >
    <div className="flex items-center justify-between gap-2 mb-3">
      <p className="text-sm font-semibold text-slate-600 font-third">{label}</p>
      {Icon && (
        <Icon className="w-5 h-5 shrink-0 text-rose-600 transition-transform duration-300 group-hover:scale-125 group-hover:-rotate-12" />
      )}
    </div>
    <p className="text-3xl font-bold text-slate-900 font-main truncate" title={String(value)}>
      <Value key={typeof value} value={value} />
    </p>
    {hint && <p className="text-xs text-slate-600 mt-2 font-third">{hint}</p>}
    <span className="absolute bottom-0 inset-x-0 h-1 bg-gradient-to-r from-rose-600 to-cyan-600 scale-x-0 group-hover:scale-x-100 transition-transform duration-500 origin-left" />
  </Tilt>
);

const STATUS_STYLES = {
  ready: "bg-emerald-100 text-emerald-700",
  processing: "bg-blue-100 text-blue-700",
  pending: "bg-amber-100 text-amber-700",
  error: "bg-red-100 text-red-700",
};

export const Pill = ({ children, className = "bg-slate-100 text-slate-600" }) => (
  <span
    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold font-third whitespace-nowrap ${className}`}
  >
    {children}
  </span>
);

/** Project status as the ML backend reports it. */
export const StatusBadge = ({ status }) => (
  <Pill className={STATUS_STYLES[status]}>
    {status === "processing" && <Loader2 className="w-3 h-3 animate-spin" />}
    {status}
  </Pill>
);

export const Field = ({ label, hint, children }) => (
  <label className="block">
    <span className="block text-sm font-bold text-slate-700 mb-2 font-third">{label}</span>
    {children}
    {hint && <span className="block text-xs text-slate-500 mt-1.5 font-third">{hint}</span>}
  </label>
);

const CONTROL =
  "w-full px-4 py-3 border border-slate-200 rounded-2xl shadow-sm bg-white text-sm font-third focus:outline-none focus:ring-2 focus:ring-cyan-400 disabled:opacity-60";

export const Input = ({ className = "", ...props }) => <input {...props} className={`${CONTROL} ${className}`} />;

export const Select = ({ className = "", multiple = false, children, ...props }) => (
  <span className="relative block">
    <select
      {...props}
      multiple={multiple}
      className={`${CONTROL} ${multiple ? "h-32" : "appearance-none pr-10"} ${className}`}
    >
      {children}
    </select>
    {!multiple && (
      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none" />
    )}
  </span>
);

const BUTTON_VARIANTS = {
  primary:
    "bg-gradient-to-br from-rose-800 via-neutral-900 to-cyan-900 hover:from-rose-700 hover:to-cyan-700 text-white",
  secondary: "bg-white border border-slate-300 hover:border-cyan-400 text-slate-700",
};

export const Button = ({ children, variant = "primary", Icon, loading = false, className = "", ...props }) => {
  const Glyph = loading ? Loader2 : Icon;
  return (
    <button
      type="button"
      {...props}
      disabled={loading || props.disabled}
      className={`inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold font-third transition-all enabled:active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${BUTTON_VARIANTS[variant]} ${className}`}
    >
      {Glyph && <Glyph className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />}
      {children}
    </button>
  );
};

export const ErrorNote = ({ children }) => (
  <div
    role="alert"
    className="flex items-start gap-3 rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800 font-third"
  >
    <AlertCircle className="w-5 h-5 shrink-0" />
    <span className="min-w-0 break-words">{children}</span>
  </div>
);

export const EmptyState = ({ Icon, title, children }) => (
  <div className="text-center px-6 py-12 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 font-third">
    {Icon && <Icon className="w-10 h-10 text-slate-400 mx-auto mb-3" />}
    <p className="text-slate-700 font-semibold">{title}</p>
    {children && <div className="text-sm text-slate-500 mt-1">{children}</div>}
  </div>
);
