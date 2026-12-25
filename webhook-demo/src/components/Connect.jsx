"use client";

import { useState, useSyncExternalStore } from "react";
import { KeyRound, Plug } from "lucide-react";
import { airec, errorText } from "@/lib/airec";
import { Button, Field, Panel, Problem } from "./ui";

const never = () => () => {};
const useOwnWebhookUrl = () =>
  useSyncExternalStore(
    never,
    () => `${window.location.origin}/api/webhook`,
    () => "",
  );

function ConnectForm({ onConnected }) {
  const ownUrl = useOwnWebhookUrl();
  const [hasKey, setHasKey] = useState(false);
  const [appName, setAppName] = useState("Customer test app");
  const [url, setUrl] = useState(null); // null until edited
  const [apiKey, setApiKey] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [inDocker, setInDocker] = useState(false);
  // From inside a container, "localhost" is the container itself.
  const suggested = inDocker ? ownUrl.replace(/\/\/(localhost|127\.0\.0\.1)/, "//host.docker.internal") : ownUrl;
  const webhookUrl = url ?? suggested;

  const submit = async (e) => {
    e.preventDefault();
    if (hasKey) return onConnected({ appName: "Existing app", apiKey: apiKey.trim(), webhookUrl: null });
    setSaving(true);
    setError("");
    const reply = await airec("apps/register", { json: { app_name: appName, webhook_url: webhookUrl } });
    setSaving(false);
    if (!reply.ok) return setError(errorText(reply));
    onConnected({ appName, apiKey: reply.body.api_key, webhookUrl });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {hasKey ? (
        <>
          <Field
            label="API key"
            required
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            autoComplete="off"
          />
          <p className="text-sm text-slate-600">
            Webhooks only arrive here if that app was registered with this address:{" "}
            <code className="text-xs break-all">{ownUrl}</code>
          </p>
        </>
      ) : (
        <>
          <Field label="App name" required value={appName} onChange={(e) => setAppName(e.target.value)} />
          <Field
            label="Webhook address"
            type="url"
            required
            value={webhookUrl}
            onChange={(e) => setUrl(e.target.value)}
            hint="AiREC must be able to reach this address."
          />
          <label className="flex items-center gap-3 text-sm font-bold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={inDocker}
              onChange={(e) => {
                setInDocker(e.target.checked);
                setUrl(null);
              }}
              className="w-5 h-5 accent-cyan-800"
            />
            AiREC runs in Docker
          </label>
        </>
      )}
      {error && <Problem>{error}</Problem>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={saving} Icon={hasKey ? KeyRound : Plug}>
          {hasKey ? "Use this key" : "Register with AiREC"}
        </Button>
        <Button look="secondary" onClick={() => setHasKey(!hasKey)}>
          {hasKey ? "Register a new app" : "I have an API key"}
        </Button>
      </div>
    </form>
  );
}

export default function Connect({ connection, onChange }) {
  return (
    <Panel title="Connect">
      {connection ? (
        <div className="space-y-4 text-sm">
          <dl className="space-y-3">
            {[
              ["App", connection.appName],
              ["API key", `••••${connection.apiKey.slice(-4)}`],
              ["Webhook address", connection.webhookUrl || "Set when the app was registered"],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-slate-600">{label}</dt>
                <dd className="font-bold text-slate-900 break-all">{value}</dd>
              </div>
            ))}
          </dl>
          <Button look="secondary" onClick={() => onChange(null)}>
            Use another app
          </Button>
        </div>
      ) : (
        <ConnectForm onConnected={onChange} />
      )}
    </Panel>
  );
}
