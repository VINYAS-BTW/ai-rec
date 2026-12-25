/** Calls AiREC through this app's own server. Resolves to { ok, status, body, startedAt, finishedAt }. */
export async function airec(path, { apiKey, json } = {}) {
  try {
    const res = await fetch(`/api/airec/${path}`, {
      method: json ? "POST" : "GET",
      headers: { ...(json && { "Content-Type": "application/json" }), ...(apiKey && { "x-api-key": apiKey }) },
      body: json && JSON.stringify(json),
    });
    return await res.json();
  } catch {
    const now = Date.now();
    const error = "This test app's server is not running.";
    return { ok: false, status: 0, body: { error }, startedAt: now, finishedAt: now };
  }
}

export function errorText({ status, body }) {
  const details = typeof body?.details === "string" ? ` ${body.details}` : "";
  return `${status ? `${status}: ` : ""}${body?.error || "Request failed."}${details}`;
}
