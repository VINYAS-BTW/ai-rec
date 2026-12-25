import useServiceHealth from "../hooks/useServiceHealth";
import { Card, Pill } from "./ui";

const STYLES = {
  ok: { text: "Operational", pill: "bg-emerald-100 text-emerald-700" },
  degraded: { text: "Degraded", pill: "bg-amber-100 text-amber-700" },
  offline: { text: "Offline", pill: "bg-red-100 text-red-700" },
  checking: { text: "Checking…" },
};

export default function ServiceHealth() {
  const services = useServiceHealth();
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {services.map(({ key, label, url, status, latency }) => (
        <Card key={key} className="p-5 font-third">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-slate-900">{label}</span>
            <Pill className={STYLES[status].pill}>{STYLES[status].text}</Pill>
          </div>
          <div className="flex justify-between gap-2 text-xs text-slate-500">
            <span className="truncate">{url}</span>
            {latency && <span className="font-semibold text-slate-700">{latency}</span>}
          </div>
        </Card>
      ))}
    </div>
  );
}
