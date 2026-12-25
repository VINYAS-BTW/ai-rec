"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Package, Play, RefreshCw, Sparkles, Truck } from "lucide-react";
import { toast } from "react-toastify";
import { backend } from "@/api";
import ConstraintFields from "@/components/ConstraintFields";
import RecommendationList from "@/components/RecommendationList";
import SearchableSelect from "@/components/SearchableSelect";
import { Button, Card, ErrorNote, Field, Input, PageShell, StatusBadge } from "@/components/ui";
import { DOMAIN_GROUPS } from "@/domains";
import { SupplyMap } from "@/scenes";

const ALL_DOMAINS = Object.values(DOMAIN_GROUPS).flatMap((g) => g.domains);
const POLL_MS = 2500;
const ICONS = { logistics: Truck, supply: Package };
const FILE_KINDS = ["content", "interactions"];
const isDone = (job) => job.status === "ready" || job.status === "error";

const Segmented = ({ options, value, onChange, label }) => (
  <div role="group" aria-label={label} className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-2xl">
    {options.map(({ id, label: text, Icon }) => (
      <button
        key={id}
        type="button"
        aria-pressed={value === id}
        onClick={() => onChange(id)}
        className={`flex-1 min-w-[120px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold font-third cursor-pointer ${
          value === id ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
        }`}
      >
        {Icon && <Icon className="w-4 h-4" />}
        {text}
      </button>
    ))}
  </div>
);

function RecommendForm({ domain, onTrain }) {
  const [options, setOptions] = useState(null);
  const [missing, setMissing] = useState("");
  const [constraints, setConstraints] = useState({});
  const [item, setItem] = useState("");
  const [count, setCount] = useState(10);
  const [results, setResults] = useState(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setOptions(null);
    setMissing("");
    setError("");
    try {
      setOptions(await backend(`/agent/v1/context-options?domain_slug=${domain.id}`));
    } catch (err) {
      if (err.status === 404) setMissing(`There is no trained ${domain.label.toLowerCase()} model yet.`);
      else setError(err.message);
    }
  }, [domain]);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (e) => {
    e.preventDefault();
    const context = Object.fromEntries(Object.entries(constraints).filter(([, v]) => String(v).trim()));
    if (!item && !Object.keys(context).length) return setError("Pick at least one constraint or an item.");
    setRunning(true);
    setError("");
    setResults(null);
    try {
      const data = await backend("/agent/v1/recommend", {
        method: "POST",
        json: { target_domain: domain.id, context, item_title: item || undefined, n: Number(count) || 10 },
      });
      setResults(data.results?.[0]?.recommendations || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setRunning(false);
    }
  };

  if (missing) {
    return (
      <div className="text-center py-8 space-y-4 font-third text-sm text-slate-600">
        <p>{missing}</p>
        <Button onClick={onTrain} Icon={Sparkles}>
          Train one
        </Button>
      </div>
    );
  }
  if (!options) {
    return error ? (
      <div className="space-y-4">
        <ErrorNote>{error}</ErrorNote>
        <Button variant="secondary" Icon={RefreshCw} onClick={load}>
          Try again
        </Button>
      </div>
    ) : (
      <p className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500 font-third">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading options…
      </p>
    );
  }
  return (
    <form onSubmit={run} className="space-y-6 font-third">
      <div>
        <p className="text-sm font-bold text-slate-700 mb-2">Constraints</p>
        <ConstraintFields
          columns={options.feature_columns.filter((c) => c.name !== "mean_rating")}
          value={constraints}
          onChange={setConstraints}
        />
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <p className="text-sm font-bold text-slate-700 mb-2">Similar to (optional)</p>
          <SearchableSelect label="Similar to" value={item} onChange={setItem} options={options.target_values || []} />
        </div>
        <Field label="Number of results">
          <Input type="number" min={1} max={50} value={count} onChange={(e) => setCount(e.target.value)} />
        </Field>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      <div className="flex items-center gap-4">
        <Button type="submit" loading={running} Icon={Sparkles}>
          Get recommendations
        </Button>
        <span className="text-xs text-slate-500">Using project #{options.project_id}</span>
      </div>
      {results && <RecommendationList map items={results} />}
    </form>
  );
}

/**
 * Logistics trains its three models together (content + interactions CSV each);
 * supply chain trains the one selected domain from a single content CSV.
 */
function TrainForm({ group, domain, onStarted }) {
  const together = group === "logistics";
  const { domains } = DOMAIN_GROUPS[group];
  const [name, setName] = useState("");
  const [files, setFiles] = useState({});
  const [formKey, setFormKey] = useState(0);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const start = async (kind, path, fields) => {
    const form = new FormData();
    if (name.trim()) form.append(together ? "project_name_prefix" : "project_name", name.trim());
    for (const [key, value] of Object.entries(fields)) form.append(key, value);
    setBusy(kind);
    setError("");
    try {
      const data = await backend(path, { method: "POST", form });
      const created = data.created || [{ id: data.id, domain_slug: domain.id, status: data.status }];
      setFiles({});
      setFormKey((k) => k + 1);
      onStarted(created);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
    }
  };

  const trainBundled = () =>
    together
      ? start("bundled", "/agent/v1/train-logistics-all", {})
      : start("bundled", "/agent/v1/train-preset", { preset: domain.id });

  const trainUpload = (e) => {
    e.preventDefault();
    if (together) start("upload", "/agent/v1/train-logistics-upload", files);
    else start("upload", "/agent/v1/train-upload", { domain: domain.id, ...files });
  };

  const uploads = together
    ? domains.flatMap((d) =>
        FILE_KINDS.map((kind) => ({ key: `${d.label.toLowerCase()}_${kind}_file`, label: `${d.label} ${kind}` })),
      )
    : [{ key: "content_file", label: `${domain.label} content` }];
  const what = together ? "all three logistics models" : `the ${domain.label.toLowerCase()} model`;

  return (
    <div className="space-y-6">
      <Field label={together ? "Project name prefix (optional)" : "Project name (optional)"}>
        <Input value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <div className="grid md:grid-cols-2 gap-4 items-start">
        <div className="p-5 rounded-2xl border border-slate-200 space-y-4 font-third">
          <h3 className="font-bold text-slate-900">Sample data</h3>
          <p className="text-sm text-slate-600">Train {what} on the bundled example datasets.</p>
          <Button loading={busy === "bundled"} disabled={Boolean(busy)} Icon={Sparkles} onClick={trainBundled}>
            Train on sample data
          </Button>
        </div>
        <form
          key={formKey}
          onSubmit={trainUpload}
          className="p-5 rounded-2xl border border-dashed border-slate-300 space-y-4 font-third min-w-0"
        >
          <h3 className="font-bold text-slate-900">Your data</h3>
          <p className="text-sm text-slate-600">
            Train {what} on CSVs with the same columns as the files in backend/agent_datasets.
          </p>
          {uploads.map(({ key, label }) => (
            <Field key={key} label={label}>
              <Input
                type="file"
                accept=".csv"
                required
                onChange={(e) => setFiles((prev) => ({ ...prev, [key]: e.target.files[0] }))}
              />
            </Field>
          ))}
          <Button type="submit" variant="secondary" loading={busy === "upload"} disabled={Boolean(busy)} Icon={Play}>
            Train on uploads
          </Button>
        </form>
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
    </div>
  );
}

export default function DomainAgents() {
  const [group, setGroup] = useState("logistics");
  const [mode, setMode] = useState("recommend");
  const [domainIds, setDomainIds] = useState({
    logistics: "logistics_carriers",
    supply: "supply_chain_suppliers",
  });
  const [jobs, setJobs] = useState([]);

  const { domains } = DOMAIN_GROUPS[group];
  const domain = domains.find((d) => d.id === domainIds[group]);

  useEffect(() => {
    if (jobs.every(isDone)) return;
    let active = true;
    const timer = setTimeout(async () => {
      const updated = await Promise.all(
        jobs.map(async (job) => {
          if (isDone(job)) return job;
          try {
            return { ...job, status: (await backend(`/project/${job.id}/status`)).status };
          } catch (err) {
            return err.status === 404 ? { ...job, status: "error" } : { ...job }; // otherwise ask again
          }
        }),
      );
      if (!active) return;
      setJobs(updated);
      if (updated.every(isDone)) {
        const failed = updated.filter((j) => j.status === "error").length;
        if (failed) toast.error(`Training failed for ${failed} of ${updated.length} projects.`);
        else toast.success("Training finished.");
      }
    }, POLL_MS);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [jobs]);

  const start = (created) => {
    setJobs((prev) => [...prev.filter((j) => !isDone(j)), ...created]);
    toast.success("Training started.");
  };

  const chooseDomain = (id) => {
    const nextGroup = Object.keys(DOMAIN_GROUPS).find((key) => DOMAIN_GROUPS[key].domains.some((d) => d.id === id));
    setGroup(nextGroup);
    setDomainIds((prev) => ({ ...prev, [nextGroup]: id }));
  };

  return (
    <PageShell
      narrow
      title="Logistics & supply chain"
      description="Prebuilt models for common logistics and supply chain choices. Train them on the sample data or your own, then ask for recommendations that fit your constraints."
    >
      <SupplyMap
        domains={ALL_DOMAINS}
        selectedId={domain.id}
        onSelect={chooseDomain}
        className="h-[280px] sm:h-[420px]"
      />

      <Segmented
        label="Industry"
        value={group}
        onChange={setGroup}
        options={Object.entries(DOMAIN_GROUPS).map(([id, { label }]) => ({ id, label, Icon: ICONS[id] }))}
      />

      <Card className="p-6 space-y-6">
        <Segmented
          label="Action"
          value={mode}
          onChange={setMode}
          options={[
            { id: "recommend", label: "Get recommendations" },
            { id: "train", label: "Train models" },
          ]}
        />
        {(mode === "recommend" || group === "supply") && (
          <Segmented
            label="Domain"
            value={domain.id}
            onChange={chooseDomain}
            options={domains}
          />
        )}
        {mode === "recommend" ? (
          <RecommendForm key={domain.id} domain={domain} onTrain={() => setMode("train")} />
        ) : (
          <TrainForm key={group} group={group} domain={domain} onStarted={start} />
        )}
        {jobs.length > 0 && (
          <ul className="space-y-2 pt-4 border-t border-slate-200 font-third text-sm text-slate-600">
            {jobs.map((job) => (
              <li key={job.id} className="flex items-center justify-between">
                <span>
                  Project #{job.id} · {job.domain_slug}
                </span>
                <StatusBadge status={job.status} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </PageShell>
  );
}
