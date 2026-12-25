"use client";

import { useEffect, useState } from "react";
import { ArrowRight, KeyRound, Plug } from "lucide-react";
import { airec, errorText } from "@/lib/airec";
import { SHOP_COLORS } from "@/lib/kinds";
import { Button, Field, Panel, Problem } from "./ui";

function ColorPicker({ value, onChange }) {
  return (
    <fieldset>
      <legend className="text-sm font-bold text-slate-800 mb-2">Shop colour</legend>
      <div className="flex gap-2">
        {Object.entries(SHOP_COLORS).map(([name, color]) => (
          <button
            key={name}
            type="button"
            aria-label={name}
            aria-pressed={color === value}
            onClick={() => onChange(color)}
            style={{ background: color }}
            className={`w-10 h-10 rounded-full cursor-pointer transition-transform hover:scale-110 ${
              color === value ? "ring-3 ring-offset-2 ring-neutral-900" : ""
            }`}
          />
        ))}
      </div>
    </fieldset>
  );
}

function RegisterForm({ shop, onShop, onConnected }) {
  const [hasKey, setHasKey] = useState(false);
  const [address, setAddress] = useState({ docker: false, local: "", fromDocker: "" });
  const [typedUrl, setTypedUrl] = useState(null); // null until edited
  const [apiKey, setApiKey] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const webhookUrl = typedUrl ?? (address.docker ? address.fromDocker : address.local);

  useEffect(() => {
    fetch("/api/address")
      .then((res) => res.json())
      .then(setAddress)
      .catch(() => {}); // the field stays empty for the user to fill in
  }, []);

  const connect = async () => {
    if (!hasKey) {
      const reply = await airec("apps/register", { json: { app_name: shop.name.trim(), webhook_url: webhookUrl } });
      if (!reply.ok) throw new Error(errorText(reply));
      return onConnected({ apiKey: reply.body.api_key, webhookUrl });
    }
    const key = apiKey.trim();
    const reply = await airec("models", { apiKey: key });
    if (!reply.ok) throw new Error(errorText(reply));
    onConnected({ apiKey: key, webhookUrl: null });
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await connect();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <Field
        label="App name"
        required
        maxLength={40}
        value={shop.name}
        onChange={(e) => onShop({ ...shop, name: e.target.value })}
      />
      <ColorPicker value={shop.color} onChange={(color) => onShop({ ...shop, color })} />
      {hasKey ? (
        <Field
          label="API key"
          required
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          autoComplete="off"
          hint="Webhooks arrive here only if that app was registered with this app's webhook address."
        />
      ) : (
        <div className="space-y-3">
          <Field
            label="Webhook address"
            type="url"
            required
            value={webhookUrl}
            onChange={(e) => setTypedUrl(e.target.value)}
            hint="AiREC posts a copy of every result here."
          />
          <label className="flex items-center gap-3 text-sm font-bold text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={address.docker}
              onChange={(e) => {
                setAddress({ ...address, docker: e.target.checked });
                setTypedUrl(null);
              }}
              className="w-5 h-5 accent-cyan-800"
            />
            AiREC runs in Docker
          </label>
        </div>
      )}
      {error && <Problem>{error}</Problem>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={saving} Icon={hasKey ? KeyRound : Plug}>
          {hasKey ? "Connect" : "Register my app"}
        </Button>
        <Button look="secondary" onClick={() => setHasKey(!hasKey)}>
          {hasKey ? "Register a new app" : "I have an API key"}
        </Button>
      </div>
    </form>
  );
}

export default function RegisterStep({ connection, shop, onShop, onConnected, onDisconnect, onNext }) {
  if (!connection) {
    return (
      <Panel title="Register your app">
        <RegisterForm shop={shop} onShop={onShop} onConnected={onConnected} />
      </Panel>
    );
  }
  return (
    <Panel title={`${shop.name} is connected`}>
      <dl className="space-y-3 text-sm mb-6">
        <div>
          <dt className="text-slate-600">API key</dt>
          <dd className="font-bold text-slate-900">••••{connection.apiKey.slice(-4)}</dd>
        </div>
        <div>
          <dt className="text-slate-600">Webhook address</dt>
          <dd className="font-bold text-slate-900 break-all">
            {connection.webhookUrl || "Set when the app was registered"}
          </dd>
        </div>
      </dl>
      <div className="flex flex-wrap gap-2">
        <Button Icon={ArrowRight} onClick={onNext}>
          Choose a recommendation
        </Button>
        <Button look="secondary" onClick={onDisconnect}>
          Use another app
        </Button>
      </div>
    </Panel>
  );
}
