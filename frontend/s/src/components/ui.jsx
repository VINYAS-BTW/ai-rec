import { motion } from "framer-motion";
import { AlertCircle, ChevronDown, Loader2 } from "lucide-react";

export const Card = ({ children, className = "" }) => (
  <div className={`bg-white rounded-3xl border border-slate-200 shadow-sm ${className}`}>{children}</div>
);

/** Page background plus the eyebrow, title and description every app page opens with. */
export const PageShell = ({ eyebrow, title, description, narrow = false, children }) => (
  <div className="px-6 py-8 lg:px-10 lg:py-10">
    <div className={`${narrow ? "max-w-4xl" : "max-w-6xl xl:max-w-7xl"} mx-auto space-y-8`}>
      <header className="space-y-3">
        <p className="text-xs font-semibold tracking-[0.3em] uppercase text-slate-500 font-third flex items-center gap-2">
          <span className="w-8 h-[2px] bg-gradient-to-r from-rose-400 to-transparent" />
          {eyebrow}
        </p>
        <h1
          className={`text-3xl ${narrow ? "lg:text-4xl" : "lg:text-6xl"} font-bold text-neutral-900 font-main tracking-tight`}
        >
          {title}
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl font-third leading-relaxed">{description}</p>
      </header>
      {children}
    </div>
  </div>
);

export const StatCard = ({ label, value, hint, Icon, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 12 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay, duration: 0.3 }}
    className="group relative bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden p-6"
  >
    <div className="flex items-center justify-between mb-3">
      <p className="text-sm font-semibold text-slate-600 font-third">{label}</p>
      {Icon && <Icon className="w-4 h-4 text-rose-500" />}
    </div>
    <p className="text-3xl font-bold text-slate-900 font-main truncate" title={String(value)}>
      {value}
    </p>
    {hint && (
      <p className="text-xs text-slate-500 mt-2 font-third flex items-center gap-1.5">
        <span className="w-1 h-1 rounded-full bg-cyan-400 shrink-0" />
        {hint}
      </p>
    )}
    <span className="absolute bottom-0 inset-x-0 h-px bg-gradient-to-r from-rose-400 via-cyan-100 to-rose-400 scale-x-0 group-hover:scale-x-100 transition-transform duration-500 origin-left" />
  </motion.div>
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

export const Input = ({ className = "", ...props }) => (
  <input {...props} className={`${CONTROL} ${className}`} />
);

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
      className={`inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold font-third transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${BUTTON_VARIANTS[variant]} ${className}`}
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
