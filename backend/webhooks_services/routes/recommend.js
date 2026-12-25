import express from "express";
import axios from "axios";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.js";
import { usage } from "../db/schema.js";
import { emitEvent } from "../kafka/producer.js";
import { cacheGetOrSet } from "../utils/cache.js";
import { mlGet, sendMlError } from "../utils/mlBackend.js";

const router = express.Router();

const WEBHOOK_TIMEOUT_MS = 10000;

const MAX_RESULTS = 50;
const RESERVED = ["item_title", "user_id", "n"]; // sent to the ML backend next to the filters

const id = z.union([z.string(), z.number()]).nullish();
const recommendBodySchema = z.object({
  project_id: z.coerce.number().int().positive(),
  item_title: z.string().trim().min(1).nullish(),
  user_id: id,
  filters: z
    .record(z.string(), z.union([z.string(), z.number()]))
    .refine((filters) => !RESERVED.some((name) => name in filters), `Filters cannot be named ${RESERVED.join(", ")}`)
    .optional(),
  n: z.number().int().min(1).max(MAX_RESULTS).default(10),
  session_id: id,
  correlation_id: id,
});

function fetchRecommendations({ project_id, item_title, user_id, filters, n }) {
  const params = { ...filters, n };
  if (item_title) params.item_title = item_title;
  if (user_id != null) params.user_id = user_id;
  return mlGet(`/project/${project_id}/recommendations`, params);
}

router.post("/", async (req, res) => {
  const parsed = recommendBodySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid request body", details: parsed.error.flatten() });
  }
  const { project_id, item_title, user_id, filters, n, session_id, correlation_id } = parsed.data;
  const query = { project_id, item_title, user_id, filters, n };
  const app = req.registeredApp;

  let data;
  try {
    data = await cacheGetOrSet(query, () => fetchRecommendations(query));
  } catch (err) {
    return sendMlError(res, err, "Failed to get recommendations");
  }

  const recommendations = data.recommendations || [];
  const payload = { success: true, app_name: app.app_name, model_type: data.model_type, recommendations };
  res.json(payload);

  // Bookkeeping after the response: none of it may fail the caller's request.
  db.insert(usage)
    .values({ app_name: app.app_name, usage_count: 1 })
    .onConflictDoUpdate({ target: usage.app_name, set: { usage_count: sql`${usage.usage_count} + 1` } })
    .catch((err) => console.error("Usage update failed:", err.message));

  emitEvent({
    event_type: "recommendation_served",
    api_route: req.originalUrl,
    project_id,
    user_id,
    app_name: app.app_name,
    _raw_api_key: app.api_key,
    session_id: session_id ?? req.get("x-session-id"),
    correlation_id: correlation_id ?? req.get("x-correlation-id"),
    recommendation_count: recommendations.length,
    recommendations_preview: recommendations.slice(0, 5).map((r) => ({
      item_id: r.item_id ?? null,
      title: r.title ?? r.value ?? null,
      score: r.score ?? null,
    })),
  });

  if (app.webhook_url) {
    axios
      .post(app.webhook_url, payload, { timeout: WEBHOOK_TIMEOUT_MS })
      .catch((err) => console.warn(`Webhook push to ${app.app_name} failed: ${err.message}`));
  }
});

export default router;
