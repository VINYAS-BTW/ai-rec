export const dynamic = "force-dynamic";

const AIREC_URL = (process.env.AIREC_WEBHOOK_URL || "http://localhost:3001").replace(/\/$/, "");
const TIMEOUT_MS = 35_000;

/** The only AiREC calls a customer's app makes. */
const POST_PATHS = new Set([
  "apps/register",
  "recommend",
  "events/click",
  "events/skip",
  "events/rating",
  "events/dwell",
]);

const MODEL_PATH = /^models(\/\d+)?$/;

/** Calls AiREC as a customer's server would, and reports what came back with server-side timing. */
async function call(path, init) {
  const startedAt = Date.now();
  try {
    const res = await fetch(`${AIREC_URL}${path}`, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
    const text = await res.text();
    let body = text;
    try {
      body = JSON.parse(text);
    } catch {
      // keep the text
    }
    return Response.json({ ok: res.ok, status: res.status, body, startedAt, finishedAt: Date.now() });
  } catch (error) {
    const reason = error.name === "TimeoutError" ? "did not answer in time" : "could not be reached";
    return Response.json({
      ok: false,
      status: 0,
      body: { error: `AiREC at ${AIREC_URL} ${reason}.` },
      startedAt,
      finishedAt: Date.now(),
    });
  }
}

const withKey = (request) => {
  const apiKey = request.headers.get("x-api-key");
  return apiKey ? { "x-api-key": apiKey } : {};
};

export async function GET(request, { params }) {
  const path = (await params).path.join("/");
  if (path === "health") return call("/health");
  if (!MODEL_PATH.test(path)) return Response.json({ error: "Not found" }, { status: 404 });
  return call(`/api/${path}`, { headers: withKey(request) });
}

export async function POST(request, { params }) {
  const path = (await params).path.join("/");
  if (!POST_PATHS.has(path)) return Response.json({ error: "Not found" }, { status: 404 });
  return call(`/api/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...withKey(request) },
    body: await request.text(),
  });
}
