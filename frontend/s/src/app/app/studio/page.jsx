"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Clock, Layers, MousePointerClick, RotateCw, Sparkles, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { backend } from "@/api";
import CreateProjectForm from "@/components/CreateProjectForm";
import RecommendationTester from "@/components/RecommendationTester";
import { Card, EmptyState, ErrorNote, PageShell, Pill, StatCard, StatusBadge } from "@/components/ui";
import { ModelYard, PipelineScene } from "@/scenes";

const POLL_MS = 3000;
const ON_STAGE = 12;
const isTraining = (p) => p.status === "processing" || p.status === "pending";

const IconButton = ({ label, Icon, onClick, className }) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    onClick={onClick}
    className={`p-2 rounded-xl text-slate-500 cursor-pointer ${className}`}
  >
    <Icon className="w-4 h-4" />
  </button>
);

function TestPanel({ project }) {
  if (!project) {
    return (
      <EmptyState Icon={MousePointerClick} title="Select a project to try it">
        Click a model above, choose one from your projects list, or create a new one.
      </EmptyState>
    );
  }
  if (isTraining(project)) {
    return (
      <div className="text-center font-third">
        <div className="h-[300px] sm:h-[360px]">
          <PipelineScene loop className="h-full" label="Your rows are being grouped into similar items" />
        </div>
        <p role="status" className="font-main text-xl font-bold text-slate-900">
          Training {project.project_name}…
        </p>
        <p className="text-sm text-slate-600 mt-1">This page updates when the model is ready.</p>
      </div>
    );
  }
  if (project.status === "error") {
    return (
      <ErrorNote>
        Training failed for {project.project_name}. Check that the mapped columns are right, then retrain or create the
        project again.
      </ErrorNote>
    );
  }
  return <RecommendationTester key={project.id} project={project} />;
}

function Studio() {
  const projectToOpen = useSearchParams().get("project");
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState(projectToOpen && Number(projectToOpen));

  const testRef = useRef(null);

  const selected = projects.find((p) => p.id === selectedId);
  const ready = projects.filter((p) => p.status === "ready").length;
  const training = projects.filter(isTraining).length;

  const refresh = useCallback(async () => {
    try {
      setProjects(await backend("/projects/"));
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Keep the list fresh while anything is training.
  useEffect(() => {
    if (!training) return;
    const timer = setInterval(refresh, POLL_MS);
    return () => clearInterval(timer);
  }, [training, refresh]);

  const openProject = (id) => {
    setSelectedId(id);
    testRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };

  const onCreated = (project) => {
    setProjects((prev) => [project, ...prev.filter((p) => p.id !== project.id)]);
    setSelectedId(project.id);
    toast.success(`Training started for ${project.project_name}.`);
  };

  const retrain = async (project) => {
    try {
      await backend(`/project/${project.id}/retrain`, { method: "POST" });
      setProjects((prev) => prev.map((p) => (p.id === project.id ? { ...p, status: "processing" } : p)));
      setSelectedId(project.id);
      toast.info(`Retraining ${project.project_name}.`);
      await refresh();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const remove = async (project) => {
    if (!window.confirm(`Delete "${project.project_name}"? This cannot be undone.`)) return;
    try {
      await backend(`/project/${project.id}`, { method: "DELETE" });
      setSelectedId((id) => (id === project.id ? null : id));
      await refresh();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <PageShell
      title="Train and test models"
      description="Upload a CSV, choose what to recommend, and try the results. Works with any dataset that has a header row."
    >
      {error && <ErrorNote>{error}</ErrorNote>}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Projects" value={loading ? "—" : projects.length} Icon={Layers} />
        <StatCard label="Ready to recommend" value={loading ? "—" : ready} Icon={CheckCircle2} />
        <StatCard label="Training now" value={loading ? "—" : training} Icon={Clock} />
      </div>

      {projects.length > 0 && (
        <ModelYard
          label="Your newest projects. The shape shows the model type."
          items={projects.slice(0, ON_STAGE).map((p) => ({
            id: p.id,
            type: p.model_type,
            label: p.project_name,
            training: isTraining(p),
            failed: p.status === "error",
          }))}
          selectedId={selectedId}
          onSelect={openProject}
          className="h-[260px] sm:h-[360px]"
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 flex flex-col gap-8 min-w-0">
          <Card className="p-6 lg:p-8">
            <h2 className="text-2xl font-bold text-slate-900 font-main mb-6">Create a project</h2>
            <CreateProjectForm onCreated={onCreated} />
          </Card>
          <div ref={testRef} className={`scroll-mt-20 ${selected ? "order-first" : ""}`}>
            <Card className="p-6 lg:p-8">
              <h2 className="text-2xl font-bold text-slate-900 font-main mb-6">Test your model</h2>
              <TestPanel project={selected} />
            </Card>
          </div>
        </div>

        <Card className="p-6 lg:sticky lg:top-6">
          <h2 className="text-2xl font-bold text-slate-900 font-main mb-6">My projects</h2>
          {loading ? (
            <p className="text-sm text-slate-500 font-third text-center py-8">Loading projects…</p>
          ) : projects.length === 0 ? (
            <EmptyState Icon={Sparkles} title="No projects yet" />
          ) : (
            <ul className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
              {projects.map((p) => (
                <li
                  key={p.id}
                  className={`p-4 border rounded-2xl transition-colors ${
                    p.id === selectedId ? "bg-cyan-50 border-cyan-400" : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <button
                    type="button"
                    aria-pressed={p.id === selectedId}
                    onClick={() => setSelectedId(p.id)}
                    className="w-full text-left font-third cursor-pointer"
                  >
                    <span className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs text-slate-500">#{p.id}</span>
                      <StatusBadge status={p.status} />
                    </span>
                    <span className="block font-bold text-slate-900 break-words">{p.project_name}</span>
                  </button>
                  <div className="flex items-center justify-between mt-2">
                    {p.model_type ? <Pill>{p.model_type.replace("_", "-")}</Pill> : <span />}
                    <div className="flex">
                      {!isTraining(p) && (
                        <IconButton
                          label="Retrain on the same data"
                          Icon={RotateCw}
                          onClick={() => retrain(p)}
                          className="hover:text-cyan-700"
                        />
                      )}
                      <IconButton
                        label="Delete project"
                        Icon={Trash2}
                        onClick={() => remove(p)}
                        className="hover:text-red-600"
                      />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </PageShell>
  );
}

export default function StudioPage() {
  return (
    <Suspense>
      <Studio />
    </Suspense>
  );
}
