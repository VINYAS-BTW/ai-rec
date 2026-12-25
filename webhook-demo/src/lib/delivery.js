/** What AiREC sent: a copy of an API result, or word that a model finished training. */
export function deliveryKind({ body }) {
  if (Array.isArray(body?.recommendations)) return "recommendations";
  if (body?.event === "model_ready") return "model_ready";
  return "other";
}

export const KIND_LABELS = { recommendations: "Recommendations", model_ready: "Model ready", other: "Other payload" };

/** The API call whose result this webhook repeats, if there is one. */
export function matchingCall(delivery, calls) {
  if (deliveryKind(delivery) !== "recommendations") return null;
  const sent = JSON.stringify(delivery.body.recommendations);
  return (
    calls.find(
      (call) => call.ok && call.startedAt <= delivery.receivedAt && JSON.stringify(call.body.recommendations) === sent,
    ) || null
  );
}

export const itemName = (r) => String(r.value ?? r.title ?? r.item_title ?? r.item_id ?? "Unnamed item");
export const itemId = (r) => String(r.item_id ?? r.id ?? itemName(r));
