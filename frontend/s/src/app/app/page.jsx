"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Activity, ArrowRight, BarChart3, Boxes, CheckCircle2, Layers, Sparkles, Webhook, Zap } from "lucide-react";
import ServiceHealth from "@/components/ServiceHealth";
import { Button, Card, EmptyState, ErrorNote, PageShell, StatCard, StatusBadge } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import useServiceHealth from "@/hooks/useServiceHealth";
import useWorkspaceSummary from "@/hooks/useWorkspaceSummary";
import { WorkspaceMap } from "@/scenes";

const RECENT = 5;

const QUICK_ACTIONS = [
  { href: "/app/studio", title: "Create project", text: "Train a new recommender model", Icon: Zap },
  { href: "/app/domains", title: "Logistics & supply", text: "Carriers, lanes, warehouses and more", Icon: Boxes },
  { href: "/app/webhooks", title: "Register app", text: "Get an API key and a webhook", Icon: Webhook },
  { href: "/app/analytics", title: "View analytics", text: "Requests by application", Icon: BarChart3 },
];

export default function Overview() {
  const router = useRouter();
  const services = useServiceHealth();
  const { user } = useAuth();
  const { projects, apps, totalRequests, loading, error } = useWorkspaceSummary();
  const ready = projects.filter((p) => p.status === "ready").length;
  const show = (value) => (loading ? "—" : value);
  const openProject = (id) => router.push(`/app/studio?project=${id}`);

  return (
    <PageShell
      title={user?.name ? `Welcome, ${user.name}` : "Welcome"}
      description="Your projects, connected apps and service status."
    >
      {error && <ErrorNote>{error}</ErrorNote>}

      <section className="relative rounded-3xl border border-slate-200 bg-white overflow-hidden shadow-sm">
        <div className="h-[340px] sm:h-[460px]">
          <WorkspaceMap
            services={services}
            projects={projects}
            onOpenProject={openProject}
            className="h-full"
            fallback={
              <div className="p-6">
                <ServiceHealth services={services} />
              </div>
            }
          />
        </div>
        <p className="absolute left-5 bottom-4 right-5 text-sm text-slate-600 font-third pointer-events-none">
          Your services and projects, live. Drag to turn the map
          {projects.length > 0 && ", or click a project to open it"}.
        </p>
      </section>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Projects" value={show(projects.length)} Icon={Layers} />
        <StatCard label="Ready to recommend" value={show(ready)} Icon={CheckCircle2} />
        <StatCard label="Registered apps" value={show(apps.length)} Icon={Webhook} />
        <StatCard label="API requests" value={show(totalRequests)} hint="All time" Icon={Activity} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-6 items-start">
        <Card className="p-6">
          <h2 className="text-lg font-bold text-slate-900 font-third mb-4">Recent projects</h2>
          {loading ? (
            <p className="text-sm text-slate-500 font-third py-8 text-center">Loading projects…</p>
          ) : projects.length === 0 ? (
            <EmptyState Icon={Sparkles} title="No projects yet">
              <Button className="mt-4" Icon={Zap} onClick={() => router.push("/app/studio")}>
                Create your first project
              </Button>
            </EmptyState>
          ) : (
            <div className="space-y-3">
              {projects.slice(0, RECENT).map((project) => (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => openProject(project.id)}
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
                <Button variant="secondary" className="w-full" onClick={() => router.push("/app/studio")}>
                  View all {projects.length} projects
                </Button>
              )}
            </div>
          )}
        </Card>

        <Card className="p-6">
          <h2 className="text-lg font-bold text-slate-900 font-third mb-4">Quick actions</h2>
          <div className="space-y-3">
            {QUICK_ACTIONS.map(({ href, title, text, Icon }) => (
              <Link
                key={href}
                href={href}
                className="group flex items-center gap-4 p-4 text-left border border-slate-200 rounded-2xl hover:border-cyan-300 hover:bg-cyan-50/40 transition-colors font-third"
              >
                <span className="p-3 bg-gradient-to-br from-rose-700 to-cyan-800 rounded-2xl transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110">
                  <Icon className="w-5 h-5 text-white" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-slate-900">{title}</span>
                  <span className="block text-xs text-slate-500">{text}</span>
                </span>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </PageShell>
  );
}
