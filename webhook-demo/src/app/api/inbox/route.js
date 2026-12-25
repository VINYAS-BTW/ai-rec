import { clearDeliveries, MODES, setMode, snapshot, subscribe } from "@/lib/inbox";

export const dynamic = "force-dynamic";

const KEEP_ALIVE_MS = 25_000;

/** Streams the inbox to the page: once on connect, then after every change. */
export function GET(request) {
  const encoder = new TextEncoder();
  let stop = () => {};
  const stream = new ReadableStream({
    start(controller) {
      const send = (state) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(state)}\n\n`));
      const unsubscribe = subscribe(send);
      const timer = setInterval(() => controller.enqueue(encoder.encode(": keep-alive\n\n")), KEEP_ALIVE_MS);
      stop = () => {
        unsubscribe();
        clearInterval(timer);
      };
      request.signal.addEventListener("abort", () => stop());
      send(snapshot());
    },
    cancel() {
      stop();
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform" },
  });
}

export async function PUT(request) {
  const { mode } = await request.json().catch(() => ({}));
  if (!MODES.includes(mode)) return Response.json({ error: "Unknown mode" }, { status: 400 });
  setMode(mode);
  return Response.json({ mode });
}

export function DELETE() {
  clearDeliveries();
  return new Response(null, { status: 204 });
}
