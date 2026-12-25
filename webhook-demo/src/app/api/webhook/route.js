import { addDelivery, snapshot } from "@/lib/inbox";

const MAX_BYTES = 1_000_000;
const SLOW_MS = 12_000; // AiREC stops waiting after 10 seconds

export const dynamic = "force-dynamic";

/** "model_ready" webhooks include the app's API key; keep it off the screen. */
const mask = (key, value) => (key === "api_key" && typeof value === "string" ? `••••${value.slice(-4)}` : value);

/** The customer's webhook endpoint: AiREC posts here. */
export async function POST(request) {
  const raw = await request.text();
  if (raw.length > MAX_BYTES) return Response.json({ error: "Payload too large" }, { status: 413 });

  let body = raw;
  let valid = true;
  try {
    body = JSON.parse(raw, mask);
  } catch {
    valid = false;
  }

  const { mode } = snapshot();
  const answer = !valid ? 400 : mode === "error" ? 500 : 200;
  addDelivery({ body, valid, size: Buffer.byteLength(raw), answer: mode === "slow" && valid ? "slow" : answer });

  if (mode === "slow") await new Promise((resolve) => setTimeout(resolve, SLOW_MS));
  return Response.json({ received: answer === 200 }, { status: answer });
}
