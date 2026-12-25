"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  Cpu,
  Flag,
  FlaskConical,
  Layers,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Server,
  Settings2,
  Trophy,
  Zap,
} from "lucide-react";
import { toast } from "react-toastify";
import { backend } from "@/api";
import ServiceHealth from "@/components/ServiceHealth";
import {
  Button,
  Card,
  EmptyState,
  ErrorNote,
  Field,
  Input,
  PageShell,
  Pill,
  StatCard,
  StatusBadge,
} from "@/components/ui";
import useServiceHealth from "@/hooks/useServiceHealth";
import { EventHelix, SplitFlow, VersionPodium, WorkspaceMap } from "@/scenes";

const SectionTitle = ({ children }) => <h2 className="text-lg font-bold text-slate-900 font-third">{children}</h2>;
const Loading = () => <p className="text-sm text-slate-500 font-third py-8 text-center">Loading…</p>;

/** Loads `path` from the ML backend; optionally again every `everyMs`. */
function useBackend(path, everyMs) {
  const [state, setState] = useState({ data: null, error: "" });

  const reload = useCallback(async () => {
    try {
      const data = await backend(path);
      setState({ data, error: "" });
    } catch (err) {
      setState((prev) => ({ ...prev, error: err.message }));
    }
  }, [path]);

  useEffect(() => {
    reload();
    if (!everyMs) return;
    const timer = setInterval(reload, everyMs);
    return () => clearInterval(timer);
  }, [reload, everyMs]);

  return { ...state, reload };
}

/** Runs a change, shows any failure, then refreshes. */
async function runAction(action, reload) {
  try {
    await action();
  } catch (err) {
    toast.error(err.message);
  }
  await reload();
}

const breakdown = (counts = {}) =>
  Object.entries(counts)
    .map(([status, count]) => `${count} ${status}`)
    .join(", ");

function HealthTab() {
  const services = useServiceHealth();
  const { data, error } = useBackend("/system/metrics", 30_000);
  const { data: projects } = useBackend("/projects/");
  const router = useRouter();
  const kafka = data?.kafka;
  return (
    <div className="space-y-6">
      <WorkspaceMap
        services={services}
        projects={projects || []}
        onOpenProject={(id) => router.push(`/app/studio?project=${id}`)}
        className="h-[320px] sm:h-[420px]"
      />
      <ServiceHealth services={services} />
      {error && <ErrorNote>{error}</ErrorNote>}
      {data && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Projects" value={data.projects.total} hint={breakdown(data.projects.by_status)} />
          <StatCard label="Champions" value={data.model_registry.champions} hint="Models serving traffic" />
          <StatCard label="Challengers" value={data.model_registry.challengers} hint="Models waiting for promotion" />
          <StatCard label="Experiments" value={data.experiments.total} hint={breakdown(data.experiments.by_status)} />
        </div>
      )}
      {kafka && (
        <Card className="p-6 font-third">
          <SectionTitle>Event producer (Kafka)</SectionTitle>
          <dl className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mt-4">
            {[
              ["Enabled", kafka.enabled ? "Yes" : "No"],
              ["Connected", kafka.producer_initialized ? "Yes" : "No"],
              ["Events sent", kafka.total_success],
              ["Events failed", kafka.total_failures],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-slate-500">{label}</dt>
                <dd className="font-bold text-slate-900">{value}</dd>
              </div>
            ))}
          </dl>
          {kafka.last_error && (
            <p className="text-xs text-red-700 mt-4 font-mono break-words">Last error: {kafka.last_error}</p>
          )}
        </Card>
      )}
    </div>
  );
}

const ROLE_STYLES = {
  champion: "bg-emerald-100 text-emerald-700",
  challenger: "bg-blue-100 text-blue-700",
};

function RegistryEntries({ project }) {
  const base = `/project/${project.id}/model-registry`;
  const { data, error, reload } = useBackend(base);
  const [selectedId, setSelectedId] = useState(null);
  const change = (entry, action) =>
    runAction(() => backend(`${base}/${entry.id}/${action}`, { method: "POST" }), reload);

  return (
    <Card className="p-6 space-y-4">
      <SectionTitle>Versions of {project.project_name}</SectionTitle>
      {error && <ErrorNote>{error}</ErrorNote>}
      {!data && !error && <Loading />}
      {data?.entries.length === 0 && <EmptyState Icon={Layers} title="No versions yet" />}
      {data?.entries.length > 0 && (
        <VersionPodium
          entries={data.entries.map((entry) => ({
            id: entry.id,
            version: entry.version,
            role: entry.role,
            note: entry.role === "champion" ? "live" : entry.retired_at ? "retired" : "",
          }))}
          selectedId={selectedId}
          onSelect={setSelectedId}
          className="h-[280px]"
        />
      )}
      {data?.entries.map((entry) => (
        <div
          key={entry.id}
          className={`flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border font-third transition-colors ${
            entry.id === selectedId ? "border-rose-500 bg-rose-50" : "border-slate-200 bg-slate-50"
          }`}
        >
          <div>
            <p className="flex items-center gap-2 text-sm font-bold text-slate-900">
              v{entry.version}
              <Pill className={ROLE_STYLES[entry.role]}>{entry.role}</Pill>
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {entry.model_type?.replace("_", "-")} · {new Date(entry.created_at).toLocaleString()}
            </p>
          </div>
          {entry.retired_at ? (
            <span className="text-xs text-slate-500">Retired</span>
          ) : (
            entry.role !== "champion" && (
              <div className="flex gap-2">
                <Button className="!px-4 !py-2" onClick={() => change(entry, "promote")}>
                  Promote
                </Button>
                <Button variant="secondary" className="!px-4 !py-2" onClick={() => change(entry, "retire")}>
                  Retire
                </Button>
              </div>
            )
          )}
        </div>
      ))}
    </Card>
  );
}

function RegistryTab() {
  const { data: projects, error } = useBackend("/projects/");
  const [selected, setSelected] = useState(null);
  return (
    <div className="grid lg:grid-cols-2 gap-6 items-start">
      <Card className="p-6 space-y-4">
        <SectionTitle>Projects</SectionTitle>
        {error && <ErrorNote>{error}</ErrorNote>}
        {!projects && !error && <Loading />}
        {projects?.length === 0 && <EmptyState Icon={Layers} title="No projects yet" />}
        {projects?.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={selected?.id === p.id}
            onClick={() => setSelected(p)}
            className={`w-full text-left flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border font-third cursor-pointer ${
              selected?.id === p.id ? "border-cyan-400 bg-cyan-50" : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <span className="min-w-0">
              <span className="block text-sm font-bold text-slate-900 truncate">{p.project_name}</span>
              <span className="block text-xs text-slate-500">
                #{p.id} · {p.model_type?.replace("_", "-")}
              </span>
            </span>
            <StatusBadge status={p.status} />
          </button>
        ))}
      </Card>
      {selected ? (
        <RegistryEntries key={selected.id} project={selected} />
      ) : (
        <EmptyState Icon={Trophy} title="Select a project">
          See its model versions, and promote or retire them.
        </EmptyState>
      )}
    </div>
  );
}

const EXPERIMENT_STYLES = {
  draft: "bg-amber-100 text-amber-700",
  running: "bg-emerald-100 text-emerald-700",
  concluded: "bg-purple-100 text-purple-700",
};
const NEW_EXPERIMENT = { name: "", goal_metric: "click_rate", control: "Control", variant: "Variant A", weight: 50 };
const percent = (value) => `${(value * 100).toFixed(1)}%`;

function CreateExperiment({ onCreated }) {
  const [form, setForm] = useState(NEW_EXPERIMENT);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const bind = (key) => ({ value: form[key], onChange: (e) => setForm((f) => ({ ...f, [key]: e.target.value })) });

  const submit = async (e) => {
    e.preventDefault();
    const weight = Number(form.weight);
    setSaving(true);
    setError("");
    try {
      await backend("/experiments", {
        method: "POST",
        json: {
          name: form.name,
          goal_metric: form.goal_metric,
          variants: [
            { id: "control", label: form.control, weight },
            { id: "variant_a", label: form.variant, weight: 100 - weight },
          ],
        },
      });
      onCreated();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <Card className="p-6">
      <form onSubmit={submit} className="space-y-5">
        <SectionTitle>New experiment</SectionTitle>
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Name">
            <Input required {...bind("name")} />
          </Field>
          <Field label="Goal metric">
            <Input {...bind("goal_metric")} />
          </Field>
          <Field label="Control name">
            <Input required {...bind("control")} />
          </Field>
          <Field label="Variant name">
            <Input required {...bind("variant")} />
          </Field>
          <Field
            label="Share of users who see the control (%)"
            hint={`The variant gets the other ${100 - Number(form.weight)}%`}
          >
            <Input required type="number" min={1} max={99} {...bind("weight")} />
          </Field>
        </div>
        {error && <ErrorNote>{error}</ErrorNote>}
        <Button type="submit" loading={saving}>
          Create experiment
        </Button>
      </form>
    </Card>
  );
}

function ExperimentDetail({ experiment, onChanged }) {
  const base = `/experiments/${experiment.id}`;
  const { data, error, reload } = useBackend(`${base}/results`);
  const labels = Object.fromEntries(experiment.variants.map((v) => [v.id, v.label]));
  const [winner, setWinner] = useState("");

  const change = (path, json) =>
    runAction(
      () => backend(`${base}/${path}`, { method: "POST", json }),
      () => Promise.all([reload(), onChanged()]),
    );

  return (
    <Card className="p-6 space-y-4 font-third">
      <SectionTitle>{experiment.name}</SectionTitle>
      <SplitFlow variants={experiment.variants} moving={experiment.status === "running"} className="h-[240px]" />
      {error && <ErrorNote>{error}</ErrorNote>}
      {!data && !error && <Loading />}
      {data?.variants.map((v) => (
        <div key={v.variant} className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
          <p className="flex items-center justify-between text-sm font-bold text-slate-900 mb-2">
            {labels[v.variant] || v.variant}
            {data.winner_variant === v.variant && <Pill className={EXPERIMENT_STYLES.concluded}>Winner</Pill>}
          </p>
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {[
              ["Assigned", v.assignments],
              ["Click rate", percent(v.ctr)],
              ["Conversion rate", percent(v.cvr)],
              [
                "Lift",
                v.lift_vs_control == null ? "—" : `${v.lift_vs_control >= 0 ? "+" : ""}${percent(v.lift_vs_control)}`,
              ],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-slate-500">{label}</dt>
                <dd className="font-bold text-slate-900">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
      {experiment.status === "draft" && (
        <Button Icon={Play} onClick={() => change("start")}>
          Start experiment
        </Button>
      )}
      {experiment.status === "running" && (
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm">
            <span className="block font-bold text-slate-700 mb-2">Winner</span>
            <select
              value={winner}
              onChange={(e) => setWinner(e.target.value)}
              className="px-4 py-2.5 border border-slate-200 rounded-2xl bg-white"
            >
              <option value="">No clear winner</option>
              {experiment.variants.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>
          <Button Icon={Flag} onClick={() => change("conclude", { winner_variant: winner || null })}>
            End experiment
          </Button>
        </div>
      )}
    </Card>
  );
}

function ExperimentsTab() {
  const { data: experiments, error, reload } = useBackend("/experiments");
  const [selectedId, setSelectedId] = useState(null);
  const [creating, setCreating] = useState(false);
  const selected = experiments?.find((e) => e.id === selectedId);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center gap-4">
        <SectionTitle>A/B experiments</SectionTitle>
        <Button
          variant={creating ? "secondary" : "primary"}
          Icon={creating ? null : Plus}
          onClick={() => setCreating(!creating)}
        >
          {creating ? "Cancel" : "New experiment"}
        </Button>
      </div>
      {creating && (
        <CreateExperiment
          onCreated={() => {
            setCreating(false);
            reload();
          }}
        />
      )}
      {error && <ErrorNote>{error}</ErrorNote>}
      {!experiments && !error && <Loading />}
      {experiments?.length === 0 && !creating && (
        <EmptyState Icon={FlaskConical} title="No experiments yet">
          Create one to compare two variants.
        </EmptyState>
      )}
      {experiments?.length > 0 && (
        <div className="grid lg:grid-cols-2 gap-6 items-start">
          <Card className="p-6 space-y-3">
            {experiments.map((e) => (
              <button
                key={e.id}
                type="button"
                aria-pressed={e.id === selectedId}
                onClick={() => setSelectedId(e.id)}
                className={`w-full text-left flex items-center justify-between gap-3 p-4 rounded-2xl border font-third cursor-pointer ${
                  e.id === selectedId ? "border-cyan-400 bg-cyan-50" : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-slate-900 truncate">{e.name}</span>
                  <span className="block text-xs text-slate-500">{e.goal_metric}</span>
                </span>
                <Pill className={EXPERIMENT_STYLES[e.status]}>{e.status}</Pill>
              </button>
            ))}
          </Card>
          {selected ? (
            <ExperimentDetail key={selected.id} experiment={selected} onChanged={reload} />
          ) : (
            <EmptyState Icon={FlaskConical} title="Select an experiment">
              See its results, and start or end it.
            </EmptyState>
          )}
        </div>
      )}
    </div>
  );
}

const EVENT_STYLES = {
  recommendation_served: { Icon: Zap, className: "bg-blue-100 text-blue-700" },
  training_completed: { Icon: Cpu, className: "bg-emerald-100 text-emerald-700" },
};

function EventsTab() {
  const { data, error, reload } = useBackend("/kafka/events?limit=50", 10_000);
  const [selectedId, setSelectedId] = useState(null);
  const listRef = useRef(null);
  useEffect(() => {
    const list = listRef.current;
    const row = list?.querySelector("[data-selected]");
    if (row) list.scrollTo({ top: row.offsetTop - list.offsetTop, behavior: "smooth" });
  }, [selectedId]);
  return (
    <Card className="p-6 space-y-4">
      <div className="flex items-center justify-between gap-4">
        <SectionTitle>Recent events</SectionTitle>
        <Button variant="secondary" className="!px-4 !py-2" Icon={RefreshCw} onClick={reload}>
          Refresh
        </Button>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      {!data && !error && <Loading />}
      {data?.events.length === 0 && (
        <EmptyState Icon={Radio} title="No events since the ML backend started">
          Train a model or request a recommendation to see one.
        </EmptyState>
      )}
      {data?.events.length > 0 && (
        <EventHelix events={data.events} selectedId={selectedId} onSelect={setSelectedId} className="h-[220px]" />
      )}
      {data?.events.length > 0 && (
        <ul ref={listRef} className="space-y-2 max-h-[560px] overflow-y-auto pr-1 font-third">
          {data.events.map((ev) => {
            const { Icon, className } = EVENT_STYLES[ev.event_type] || { Icon: Activity };
            return (
              <li
                key={ev.event_id}
                data-selected={ev.event_id === selectedId || undefined}
                className={`flex flex-wrap items-center gap-x-4 gap-y-1 p-3 rounded-2xl border text-xs text-slate-500 ${
                  ev.event_id === selectedId ? "border-rose-500 bg-rose-50" : "border-slate-200 bg-slate-50"
                }`}
              >
                <Pill className={className}>
                  <Icon className="w-3 h-3" />
                  {ev.event_type.replaceAll("_", " ")}
                </Pill>
                {ev.project_id && <span>Project #{ev.project_id}</span>}
                {ev.item_title && <span className="truncate max-w-[240px]">{ev.item_title}</span>}
                <span className="ml-auto">{new Date(ev.occurred_at).toLocaleString()}</span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

const milliseconds = (value) => (value == null ? "—" : `${Math.round(value)} ms`);

function ServingCard({ project }) {
  const path = `/project/${project.id}/serving-controls`;
  const { data: controls, error, reload } = useBackend(path);
  const { data: metrics } = useBackend(`/project/${project.id}/serving-metrics`);
  const [draft, setDraft] = useState({}); // changes not saved yet
  const current = { ...controls, ...draft };

  const save = async (change) => {
    setDraft((d) => ({ ...d, ...change }));
    await runAction(() => backend(path, { method: "PUT", json: change }), reload);
    setDraft({});
  };
  const slider = (key) => ({
    type: "range",
    value: current[key],
    onChange: (e) => setDraft((d) => ({ ...d, [key]: Number(e.target.value) })),
    onPointerUp: () => key in draft && save({ [key]: draft[key] }),
    onKeyUp: () => key in draft && save({ [key]: draft[key] }),
    className: "w-full accent-cyan-700",
  });

  return (
    <Card className="p-6 font-third space-y-5">
      <div>
        <h3 className="font-bold text-slate-900">{project.project_name}</h3>
        <p className="text-xs text-slate-500">
          #{project.id} · {project.model_type?.replace("_", "-")}
        </p>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      {controls && (
        <div className="grid md:grid-cols-3 gap-6 text-sm">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={current.shadow_enabled}
              onChange={(e) => save({ shadow_enabled: e.target.checked })}
              className="mt-0.5 w-5 h-5 accent-cyan-700"
            />
            <span>
              <span className="block font-bold text-slate-700">Shadow testing</span>
              <span className="block text-xs text-slate-500">
                Also run the challenger, without returning its results
              </span>
            </span>
          </label>
          <label>
            <span className="block font-bold text-slate-700 mb-2">Requests shadowed: {current.shadow_percentage}%</span>
            <input min={0} max={100} {...slider("shadow_percentage")} />
          </label>
          <label>
            <span className="block font-bold text-slate-700 mb-2">
              Slow request warning: {current.latency_warn_ms} ms
            </span>
            <input min={100} max={5000} step={100} {...slider("latency_warn_ms")} />
          </label>
        </div>
      )}
      {metrics && (
        <p className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-500">
          <span>
            Champion {metrics.champion_version ? `v${metrics.champion_version}` : "none"}:{" "}
            {milliseconds(metrics.champion_latency_ms)}
          </span>
          <span>
            Challenger {metrics.challenger_version ? `v${metrics.challenger_version}` : "none"}:{" "}
            {milliseconds(metrics.challenger_latency_ms)}
          </span>
          <span>
            {metrics.shadow_request_count} shadow requests, {metrics.shadow_error_count} failed
          </span>
        </p>
      )}
    </Card>
  );
}

function ServingTab() {
  const { data: projects, error } = useBackend("/projects/");
  const ready = projects?.filter((p) => p.status === "ready");
  return (
    <div className="space-y-4">
      {error && <ErrorNote>{error}</ErrorNote>}
      {!projects && !error && <Loading />}
      {ready?.length === 0 && (
        <EmptyState Icon={Settings2} title="No ready projects">
          Train a model to control how it is served.
        </EmptyState>
      )}
      {ready?.map((p) => (
        <ServingCard key={p.id} project={p} />
      ))}
    </div>
  );
}

const TABS = [
  { id: "health", label: "System health", Icon: Server, Panel: HealthTab },
  { id: "registry", label: "Model registry", Icon: Layers, Panel: RegistryTab },
  { id: "experiments", label: "Experiments", Icon: FlaskConical, Panel: ExperimentsTab },
  { id: "events", label: "Events", Icon: Radio, Panel: EventsTab },
  { id: "serving", label: "Serving controls", Icon: Settings2, Panel: ServingTab },
];

export default function OperationsHub() {
  const [activeId, setActiveId] = useState("health");
  const { Panel } = TABS.find((t) => t.id === activeId);
  return (
    <PageShell
      title="Operations Hub"
      description="Service health, model versions, experiments, events and serving controls."
    >
      <div className="flex overflow-x-auto gap-2 scrollbar-hide">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === activeId}
            onClick={() => setActiveId(id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-third text-sm font-semibold whitespace-nowrap cursor-pointer ${
              id === activeId
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-600 border border-slate-200 hover:border-slate-300"
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>
      <Panel />
    </PageShell>
  );
}
