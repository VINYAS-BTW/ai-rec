"use client";

import { useEffect, useRef, useState } from "react";
import { Activity, Check, Clock, Copy, Globe, Key, Plus, Server } from "lucide-react";
import { toast } from "react-toastify";
import { API_WEBHOOK, webhooks } from "@/api";
import { Button, Card, EmptyState, ErrorNote, Field, Input, PageShell, StatCard } from "@/components/ui";
import useWorkspaceSummary from "@/hooks/useWorkspaceSummary";
import { AppsOrbit } from "@/scenes";

function ApiKey({ value }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy. Select the key and copy it manually.");
    }
  };
  return (
    <div className="flex items-center gap-2 p-3 bg-cyan-50 border border-cyan-200 rounded-xl">
      <Key className="w-4 h-4 text-rose-600 shrink-0" />
      <code className="flex-1 min-w-0 text-xs font-mono text-cyan-900 break-all">{value}</code>
      <button type="button" onClick={copy} aria-label="Copy API key" className="p-1.5 cursor-pointer text-cyan-700">
        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
      </button>
    </div>
  );
}

function RegisterApp({ onRegistered }) {
  const [appName, setAppName] = useState("");
  const [url, setUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await webhooks("/apps/register", { method: "POST", json: { app_name: appName, webhook_url: url } });
      toast.success(`${appName} registered. Its API key is in the list below.`);
      setAppName("");
      setUrl("");
      onRegistered();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-6 lg:p-8">
      <h2 className="text-2xl font-bold text-slate-900 font-main">Register an application</h2>
      <p className="text-sm text-slate-600 font-third mt-1 mb-6">
        You get an API key for <code className="text-xs">POST {API_WEBHOOK}/api/recommend</code>. Each result is also
        sent to your webhook URL.
      </p>
      <form onSubmit={submit} className="space-y-5">
        <div className="grid md:grid-cols-2 gap-5">
          <Field label="Application name">
            <Input required value={appName} onChange={(e) => setAppName(e.target.value)} placeholder="My shop" />
          </Field>
          <Field label="Webhook URL">
            <Input
              required
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com/webhook"
            />
          </Field>
        </div>
        {error && <ErrorNote>{error}</ErrorNote>}
        <Button type="submit" loading={saving} Icon={Plus}>
          Register application
        </Button>
      </form>
    </Card>
  );
}

export default function Webhooks() {
  const { apps, usage, totalRequests, loading, error, reload } = useWorkspaceSummary();
  const [selectedId, setSelectedId] = useState(null);
  const selectedRef = useRef(null);
  const requests = Object.fromEntries(usage.map((u) => [u.app_name, Number(u.usage_count) || 0]));

  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [selectedId]);

  return (
    <PageShell
      title="Application integrations"
      description="Connect your applications to the recommend API and manage their keys and webhooks."
    >
      {error && <ErrorNote>{error}</ErrorNote>}

      <div className="grid grid-cols-2 gap-4">
        <StatCard label="Registered apps" value={loading ? "—" : apps.length} Icon={Server} />
        <StatCard
          label="API requests"
          value={loading ? "—" : totalRequests.toLocaleString()}
          hint="All time"
          Icon={Activity}
        />
      </div>

      {apps.length > 0 && (
        <AppsOrbit
          apps={apps}
          requests={requests}
          selectedId={selectedId}
          onSelect={setSelectedId}
          className="h-[320px] sm:h-[440px]"
        />
      )}

      <RegisterApp onRegistered={reload} />

      <Card className="p-6 lg:p-8">
        <h2 className="text-2xl font-bold text-slate-900 font-main mb-6">Registered applications</h2>
        {loading ? (
          <p className="text-sm text-slate-500 font-third py-8 text-center">Loading applications…</p>
        ) : apps.length === 0 ? (
          <EmptyState Icon={Globe} title="No applications yet">
            Register your first one above.
          </EmptyState>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {apps.map((app) => (
              <div
                key={app.id}
                ref={app.id === selectedId ? selectedRef : null}
                className={`min-w-0 p-5 border rounded-2xl space-y-4 font-third transition-colors ${
                  app.id === selectedId ? "border-rose-500 bg-rose-50" : "border-slate-200"
                }`}
              >
                <div>
                  <h3 className="text-lg font-bold text-slate-900 font-main break-words">{app.app_name}</h3>
                  <p className="flex items-center gap-2 text-sm text-slate-600 mt-1">
                    <Globe className="w-4 h-4 text-cyan-600 shrink-0" />
                    <span className="break-all">{app.webhook_url}</span>
                  </p>
                </div>
                <ApiKey value={app.api_key} />
                <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-500">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    {app.created_at ? new Date(app.created_at).toLocaleString() : "Unknown date"}
                  </span>
                  <span>{(requests[app.app_name] || 0).toLocaleString()} requests</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </PageShell>
  );
}
