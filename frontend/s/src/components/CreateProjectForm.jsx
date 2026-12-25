"use client";

import { useState } from "react";
import Papa from "papaparse";
import { Zap } from "lucide-react";
import { backend } from "@/api";
import { Button, ErrorNote, Field, Input, Select } from "@/components/ui";

const EMPTY_FILE = { file: null, headers: [], schema: {} };

const MODES = {
  single: {
    label: "One file: recommend one column based on the others (easiest)",
    files: {
      content: {
        title: "Your data",
        text: "Any CSV with a header row. All other columns are used to find similar rows.",
        fields: [{ key: "target_column", label: "Recommend values from this column", required: true }],
      },
    },
  },
  multi: {
    label: "Items and user ratings (upload one or both)",
    files: {
      content: {
        title: "Items",
        text: "A catalog CSV with one row per item.",
        fields: [
          { key: "item_id", label: "Item ID", required: true },
          { key: "item_title", label: "Item title or name", required: true },
          { key: "target_column", label: "What to recommend (defaults to the title)" },
          { key: "feature_cols", label: "Feature columns (defaults to all others)", multiple: true },
        ],
      },
      interaction: {
        title: "Ratings",
        text: "One row per user rating. Item IDs must match the items file.",
        fields: [
          { key: "user_id", label: "User ID", requiredAlone: true },
          { key: "item_id", label: "Item ID", required: true },
          { key: "rating", label: "Rating", required: true },
        ],
      },
    },
  },
};

const readHeaders = (file) =>
  new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      preview: 1,
      complete: ({ meta }) => resolve((meta.fields || []).filter(Boolean)),
      error: reject,
    });
  });

function FileMapper({ config, value, onChange, alone }) {
  const choose = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return onChange(EMPTY_FILE);
    onChange({ file, headers: await readHeaders(file).catch(() => []), schema: {} });
  };
  const setField = (key, v) => onChange({ ...value, schema: { ...value.schema, [key]: v } });

  return (
    <div className="p-5 border-2 border-dashed border-slate-300 rounded-2xl space-y-4 min-w-0">
      <Field label={config.title} hint={config.text}>
        <Input type="file" accept=".csv" onChange={choose} />
      </Field>
      {value.file &&
        config.fields.map(({ key, label, required, requiredAlone, multiple }) => (
          <Field key={key} label={label} hint={multiple && "Hold Ctrl or Cmd to choose more than one"}>
            <Select
              multiple={multiple}
              required={required || (requiredAlone && alone)}
              value={value.schema[key] ?? (multiple ? [] : "")}
              onChange={(e) =>
                setField(key, multiple ? Array.from(e.target.selectedOptions, (o) => o.value) : e.target.value)
              }
            >
              {!multiple && <option value="">Select a column…</option>}
              {value.headers.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </Select>
          </Field>
        ))}
    </div>
  );
}

export default function CreateProjectForm({ onCreated }) {
  const [name, setName] = useState("");
  const [mode, setMode] = useState("single");
  const [files, setFiles] = useState({ content: EMPTY_FILE, interaction: EMPTY_FILE });
  const [formKey, setFormKey] = useState(0); // remounts the file inputs, which React cannot clear
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const reset = (nextMode) => {
    setMode(nextMode);
    setFiles({ content: EMPTY_FILE, interaction: EMPTY_FILE });
    setError("");
    setFormKey((k) => k + 1);
  };

  const submit = async (e) => {
    e.preventDefault();
    const chosen = Object.entries(files).filter(([, f]) => f.file);
    if (!chosen.length) return setError("Choose a CSV file first.");

    const form = new FormData();
    form.append("project_name", name.trim());
    for (const [kind, { file, schema }] of chosen) {
      form.append(`${kind}_file`, file);
      form.append(`${kind}_schema_json`, JSON.stringify(schema));
    }

    setUploading(true);
    setError("");
    try {
      const project = await backend("/create-project/", { method: "POST", form });
      setName("");
      reset(mode);
      onCreated(project);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const kinds = Object.entries(MODES[mode].files);
  return (
    <form onSubmit={submit} className="space-y-6">
      <Field label="Project name">
        <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Movie recommender" />
      </Field>
      <Field label="How do you want to build recommendations?">
        <Select value={mode} onChange={(e) => reset(e.target.value)}>
          {Object.entries(MODES).map(([id, { label }]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </Select>
      </Field>
      <div key={formKey} className={`grid gap-6 ${kinds.length > 1 ? "md:grid-cols-2" : ""}`}>
        {kinds.map(([kind, config]) => (
          <FileMapper
            key={kind}
            config={config}
            value={files[kind]}
            alone={!files.content.file}
            onChange={(value) => setFiles((prev) => ({ ...prev, [kind]: value }))}
          />
        ))}
      </div>
      {error && <ErrorNote>{error}</ErrorNote>}
      <Button type="submit" loading={uploading} Icon={Zap} className="w-full">
        {uploading ? "Uploading…" : "Create project and train"}
      </Button>
    </form>
  );
}
