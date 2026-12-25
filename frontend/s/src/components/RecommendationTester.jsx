"use client";

import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { backend } from "@/api";
import ConstraintFields from "@/components/ConstraintFields";
import RecommendationList from "@/components/RecommendationList";
import SearchableSelect from "@/components/SearchableSelect";
import { Button, ErrorNote, Pill } from "@/components/ui";

/** What each model type can be asked with, and where its options come from. */
const INPUTS = {
  content: { path: "target-values", item: true },
  collaborative: { path: "users", user: true },
  parameter_driven: { path: "context-options", item: true, filters: true },
  hybrid: { path: "context-options", item: true, filters: true },
};

export default function RecommendationTester({ project }) {
  const inputs = INPUTS[project.model_type];
  const [options, setOptions] = useState(null);
  const [item, setItem] = useState("");
  const [userId, setUserId] = useState("");
  const [filters, setFilters] = useState({});
  const [results, setResults] = useState(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    backend(`/project/${project.id}/${INPUTS[project.model_type].path}`)
      .then((data) => active && setOptions(data))
      .catch((err) => active && setError(err.message));
    return () => {
      active = false;
    };
  }, [project.id, project.model_type]);

  const run = async (e) => {
    e.preventDefault();
    const params = new URLSearchParams({ n: "10" });
    if (item) params.set("item_title", item);
    if (userId) params.set("user_id", userId);
    for (const [key, value] of Object.entries(filters)) {
      if (String(value).trim()) params.set(key, value);
    }
    if (params.size === 1) {
      return setError(inputs.filters ? "Pick an item or at least one filter." : "Make a selection first.");
    }

    setRunning(true);
    setError("");
    setResults(null);
    try {
      const data = await backend(`/project/${project.id}/recommendations?${params}`);
      setResults(data.recommendations);
    } catch (err) {
      setError(err.message);
    } finally {
      setRunning(false);
    }
  };

  const target = (options?.target_column || "item").replace(/_/g, " ");

  return (
    <form onSubmit={run} className="space-y-6 font-third">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="text-xl font-bold text-slate-900 font-main">{project.project_name}</h3>
        <Pill className="bg-cyan-100 text-cyan-800">{project.model_type.replace("_", "-")}</Pill>
      </div>

      {!options && !error && <p className="text-sm text-slate-500">Loading options…</p>}

      {options && inputs.item && (
        <div>
          <p className="text-sm font-bold text-slate-700 mb-2">Similar to this {target}</p>
          <SearchableSelect
            label={`Similar to this ${target}`}
            value={item}
            onChange={setItem}
            options={options.target_values || []}
            placeholder={inputs.filters ? "Any (use the filters only)" : `Select a ${target}…`}
          />
        </div>
      )}

      {options && inputs.user && (
        <div>
          <p className="text-sm font-bold text-slate-700 mb-2">Recommend for user</p>
          <SearchableSelect
            label="Recommend for user"
            value={userId}
            onChange={setUserId}
            options={options.map((u) => u.id)}
            placeholder="Select a user…"
          />
        </div>
      )}

      {inputs.filters && options?.feature_columns?.length > 0 && (
        <div>
          <p className="text-sm font-bold text-slate-700 mb-2">Match on these values</p>
          <ConstraintFields columns={options.feature_columns} value={filters} onChange={setFilters} />
        </div>
      )}

      {error && <ErrorNote>{error}</ErrorNote>}

      {options && (
        <Button type="submit" loading={running} Icon={Play} className="w-full">
          {running ? "Finding matches…" : "Get recommendations"}
        </Button>
      )}

      {results && <RecommendationList map items={results} />}
    </form>
  );
}
