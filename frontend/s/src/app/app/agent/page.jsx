"use client";

import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { backend } from "@/api";
import RecommendationList from "@/components/RecommendationList";
import { Button, Card, ErrorNote, Field, Input, PageShell, Select } from "@/components/ui";
import { DOMAIN_GROUPS } from "@/domains";
import { AgentOrb } from "@/scenes";

const DOMAINS = Object.values(DOMAIN_GROUPS).flatMap((group) =>
  group.domains.map((d) => ({ id: d.id, label: `${group.label}: ${d.label}` })),
);
const labelFor = (id) => DOMAINS.find((d) => d.id === id)?.label || id;

function Reply({ data, isLast, onOption }) {
  const constraints = Object.entries(data.used_context || {});
  const recommendations = data.results?.[0]?.recommendations;
  if (data.status === "clarify") {
    return (
      <div className="space-y-3">
        <p>{data.question.prompt}</p>
        {isLast && (
          <div className="flex flex-wrap gap-2">
            {(data.question.options || []).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => onOption(data.question.key, option)}
                className="px-3 py-1.5 rounded-full text-xs font-bold border border-slate-300 bg-white hover:bg-cyan-50 cursor-pointer"
              >
                {data.question.key === "target_domain" ? labelFor(option) : option}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-500">
        {labelFor(data.target_domain)}
        {constraints.length > 0 && ` · ${constraints.map(([k, v]) => `${k}=${v}`).join(", ")}`}
      </p>
      {data.answer_text && <p className="whitespace-pre-wrap">{data.answer_text}</p>}
      {(recommendations?.length > 0 || !data.answer_text) && <RecommendationList items={recommendations} />}
    </div>
  );
}

export default function SuperAgent() {
  const [sessionId, setSessionId] = useState(null);
  const [domain, setDomain] = useState("");
  const [count, setCount] = useState(10);
  const [message, setMessage] = useState("");
  const [transcript, setTranscript] = useState([]); // { text } from the user, { data } from the agent
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const logRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [transcript]);

  const ask = async (text, targetDomain) => {
    setRunning(true);
    setError("");
    try {
      const data = await backend("/superagent/v1/chat", {
        method: "POST",
        json: {
          session_id: sessionId || undefined,
          message: text,
          target_domain: targetDomain || undefined,
          n: Number(count) || 10,
        },
      });
      setSessionId(data.session_id);
      setTranscript((t) => [...t, { data }]);
    } catch (err) {
      setError(err.message);
    } finally {
      setRunning(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    const text = message.trim();
    if (!text) return;
    setMessage("");
    setTranscript((t) => [...t, { text }]);
    ask(text, domain);
  };

  const onOption = (key, option) => {
    if (key === "target_domain") {
      setDomain(option);
      ask(transcript.findLast((m) => m.text).text, option);
    } else {
      setMessage((prev) => `${prev.trim()} ${option}=`.trim());
      inputRef.current?.focus();
    }
  };

  const clear = () => {
    setTranscript([]);
    setMessage("");
    setError("");
    setSessionId(null);
  };

  return (
    <PageShell
      narrow
      scene={
        <div className="hidden sm:block w-56 h-56 shrink-0">
          <AgentOrb thinking={running} className="h-full" />
        </div>
      }
      title="Ask for recommendations"
      description="Say what you need in plain words, or give exact constraints as column=value. The chat remembers earlier constraints until you change them or clear it."
    >
      <Card className="p-6 space-y-5">
        <div className="grid sm:grid-cols-[1fr_140px] gap-4">
          <Field label="Domain">
            <Select value={domain} onChange={(e) => setDomain(e.target.value)}>
              <option value="">Work it out from my message</option>
              {DOMAINS.map(({ id, label }) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Results">
            <Input type="number" min={1} max={50} value={count} onChange={(e) => setCount(e.target.value)} />
          </Field>
        </div>

        <div
          ref={logRef}
          role="log"
          className="rounded-2xl bg-slate-50 border border-slate-200 p-4 h-[420px] overflow-y-auto space-y-4 text-sm font-third text-slate-800"
        >
          {transcript.length === 0 && (
            <p className="text-slate-500">
              Try: <code>Recommend a carrier mode=road region=North</code>
            </p>
          )}
          {transcript.map((m, i) =>
            m.text ? (
              <p
                key={i}
                className="ml-auto w-fit max-w-[80%] px-4 py-2 rounded-2xl bg-slate-900 text-white break-words"
              >
                {m.text}
              </p>
            ) : (
              <Reply key={i} data={m.data} isLast={i === transcript.length - 1} onOption={onOption} />
            ),
          )}
          {running && <p className="text-slate-500">Thinking…</p>}
        </div>

        {error && <ErrorNote>{error}</ErrorNote>}

        <form onSubmit={submit} className="flex flex-wrap gap-2">
          <Input
            ref={inputRef}
            aria-label="Message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Type your request…"
            className="flex-1 min-w-[200px] !w-auto"
          />
          <Button type="submit" loading={running} Icon={Send}>
            Send
          </Button>
          <Button variant="secondary" disabled={running || !transcript.length} onClick={clear}>
            Clear
          </Button>
        </form>
      </Card>
    </PageShell>
  );
}
