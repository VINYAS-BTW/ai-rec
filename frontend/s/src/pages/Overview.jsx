import {
  Activity,
  ArrowRight,
  BarChart3,
  Boxes,
  CheckCircle2,
  Layers,
  Sparkles,
  Webhook,
  Zap,
} from "lucide-react";
import ServiceHealth from "../components/ServiceHealth";
import { Button, Card, EmptyState, ErrorNote, PageShell, StatCard, StatusBadge } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import useWorkspaceSummary from "../hooks/useWorkspaceSummary";

const RECENT = 5;

const QUICK_ACTIONS = [
  { tab: "recommender", title: "Create project", text: "Train a new recommender model", Icon: Zap },
  { tab: "domain_agents", title: "Logistics & supply", text: "Carriers, lanes, warehouses and more", Icon: Boxes },
  { tab: "webhooks", title: "Register app", text: "Get an API key and a webhook", Icon: Webhook },
  { tab: "analytics", title: "View analytics", text: "Requests by application", Icon: BarChart3 },
];

export default function Overview({ onNavigate, onOpenProject }) {
  const { user } = useAuth();
  const { projects, apps, totalRequests, loading, error } = useWorkspaceSummary();
  const ready = projects.filter((p) => p.status === "ready").length;
  const show = (value) => (loading ? "—" : value.toLocaleString());

  return (
    <PageShell
      eyebrow="Workspace"
      title={user?.name ? `Welcome, ${user.name}` : "Welcome"}
      description="Your projects, connected apps and service status."
    >
      {error && <ErrorNote>{error}</ErrorNote>}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Projects" value={show(projects.length)} Icon={Layers} />
        <StatCard label="Ready to recommend" value={show(ready)} Icon={CheckCircle2} delay={0.05} />
        <StatCard label="Registered apps" value={show(apps.length)} Icon={Webhook} delay={0.1} />
        <StatCard label="API requests" value={show(totalRequests)} hint="All time" Icon={Activity} delay={0.15} />
      </div>

      <ServiceHealth />

      <div className="grid lg:grid-cols-[1.5fr_1fr] gap-6 items-start">
        <Card className="p-6">
          <h2 className="text-lg font-bold text-slate-900 font-third mb-4">Recent projects</h2>
          {loading ? (
            <p className="text-sm text-slate-500 font-third py-8 text-center">Loading projects…</p>
          ) : projects.length === 0 ? (
            <EmptyState Icon={Sparkles} title="No projects yet">
              <Button className="mt-4" Icon={Zap} onClick={() => onNavigate("recommender")}>
                Create your first project
              </Button>
            </EmptyState>
          ) : (
            <div className="space-y-3">
              {projects.slice(0, RECENT).map((project) => (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => onOpenProject(project.id)}
                  className="group w-full flex items-center justify-between gap-4 p-4 text-left border border-slate-200 rounded-2xl hover:border-slate-300 hover:bg-slate-50 transition-colors cursor-pointer font-third"
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-slate-900 truncate">{project.project_name}</span>
                    <span className="block text-xs text-slate-500">#{project.id}</span>
                  </span>
                  <span className="flex items-center gap-3">
                    <StatusBadge status={project.status} />
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-rose-500" />
                  </span>
                </button>
              ))}
              {projects.length > RECENT && (
                <Button variant="secondary" className="w-full" onClick={() => onNavigate("recommender")}>
                  View all {projects.length} projects
                </Button>
              )}
            </div>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="text-lg font-bold text-slate-900 font-third mb-4">Quick actions</h2>
          <div className="space-y-3">
            {QUICK_ACTIONS.map(({ tab, title, text, Icon }) => (
              <button
                key={tab}
                type="button"
                onClick={() => onNavigate(tab)}
                className="w-full flex items-center gap-4 p-4 text-left border border-slate-200 rounded-2xl hover:border-cyan-300 hover:bg-cyan-50/40 transition-colors cursor-pointer font-third"
              >
                <span className="p-3 bg-gradient-to-br from-rose-600 to-cyan-600 rounded-2xl">
                  <Icon className="w-5 h-5 text-white" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-slate-900">{title}</span>
                  <span className="block text-xs text-slate-500">{text}</span>
                </span>
              </button>
            ))}
          </div>
        </Card>
      </div>
    </PageShell>
  );
}
