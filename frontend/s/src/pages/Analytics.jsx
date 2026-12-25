import { Activity, BarChart3, TrendingUp, Trophy, Webhook } from "lucide-react";
import { Card, EmptyState, ErrorNote, PageShell, StatCard } from "../components/ui";
import useWorkspaceSummary from "../hooks/useWorkspaceSummary";

export default function Analytics() {
  const { apps, usage, totalRequests, loading, error } = useWorkspaceSummary();
  const ranked = usage
    .map((u) => ({ name: u.app_name, count: Number(u.usage_count) || 0 }))
    .sort((a, b) => b.count - a.count);
  const average = apps.length ? Math.round(totalRequests / apps.length) : 0;
  const show = (value) => (loading ? "—" : value.toLocaleString());

  return (
    <PageShell
      eyebrow="Analytics"
      title="Usage analytics"
      description="Recommendation requests made through the public API, by registered application."
    >
      {error && <ErrorNote>{error}</ErrorNote>}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total requests" value={show(totalRequests)} hint="All time" Icon={Activity} />
        <StatCard label="Registered apps" value={show(apps.length)} hint={`${show(ranked.length)} with requests`} Icon={Webhook} delay={0.05} />
        <StatCard label="Average per app" value={show(average)} Icon={TrendingUp} delay={0.1} />
        <StatCard
          label="Busiest app"
          value={loading ? "—" : ranked[0]?.name || "None yet"}
          hint={ranked[0] && `${ranked[0].count.toLocaleString()} requests`}
          Icon={Trophy}
          delay={0.15}
        />
      </div>

      <Card className="p-6 lg:p-8 font-third">
        <h2 className="text-lg font-bold text-slate-900 mb-6">Requests by application</h2>
        {loading ? (
          <p className="text-sm text-slate-500 py-8 text-center">Loading usage…</p>
        ) : ranked.length === 0 ? (
          <EmptyState Icon={BarChart3} title="No requests yet">
            Register an app and call the recommend API to see its usage here.
          </EmptyState>
        ) : (
          <ol className="space-y-5">
            {ranked.map(({ name, count }) => {
              const share = totalRequests ? (count / totalRequests) * 100 : 0;
              return (
                <li key={name}>
                  <div className="flex justify-between gap-4 text-sm mb-2">
                    <span className="font-bold text-slate-900 truncate">{name}</span>
                    <span className="text-slate-600 whitespace-nowrap">
                      {count.toLocaleString()} <span className="text-slate-500">({Math.round(share)}%)</span>
                    </span>
                  </div>
                  <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-teal-600 rounded-full" style={{ width: `${share}%` }} />
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </Card>
    </PageShell>
  );
}
