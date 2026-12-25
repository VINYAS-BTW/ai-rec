import express from "express";
import axios from "axios";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.js";
import { usage } from "../db/schema.js";
import { emitEvent } from "../kafka/producer.js";
import { cacheGetOrSet } from "../utils/cache.js";

const router = express.Router();

const FASTAPI_URL = (process.env.FASTAPI_URL || "http://localhost:8000").replace(/\/$/, "");
const FASTAPI_TIMEOUT_MS = 30000;
const WEBHOOK_TIMEOUT_MS = 10000;

const id = z.union([z.string(), z.number()]).nullish();
const recommendBodySchema = z.object({
  project_id: z.coerce.number().int().positive(),
  item_title: z.string().trim().min(1).nullish(),
  user_id: id,
  session_id: id,
  correlation_id: id,
});

async function fetchRecommendations({ project_id, item_title, user_id }) {
  const params = { n: 10 };
  if (item_title) params.item_title = item_title;
  if (user_id != null) params.user_id = user_id;
  const headers = process.env.BACK2_INTERNAL_KEY ? { "X-Internal-Key": process.env.BACK2_INTERNAL_KEY } : {};
  const res = await axios.get(`${FASTAPI_URL}/project/${project_id}/recommendations`, {
    params,
    headers,
    timeout: FASTAPI_TIMEOUT_MS,
  });
  return res.data;
}

function sendRecommendError(res, err) {
  const status = err.response?.status;
  const details = err.response?.data?.detail || err.message;
  console.error("Recommend failed:", status ?? "-", details);

  if (status === 404) {
    return res.status(404).json({ error: "Project not found or not ready", details });
  }
  if (status === 401 || status === 403) {
    // Our own credentials were refused: a server misconfiguration, not the caller's API key.
    console.error("The ML backend rejected this service. BACK2_INTERNAL_KEY must match backend/back2/.env.");
    return res.status(502).json({ error: "Recommendation service is misconfigured" });
  }
  return res.status(status || 502).json({ error: "Failed to get recommendations", details });
}

router.post("/", async (req, res) => {
  const parsed = recommendBodySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid request body", details: parsed.error.flatten() });
  }
  const { project_id, item_title, user_id, session_id, correlation_id } = parsed.data;
  const app = req.registeredApp;

  let data;
  try {
    data = await cacheGetOrSet({ project_id, item_title, user_id }, () =>
      fetchRecommendations({ project_id, item_title, user_id }),
    );
  } catch (err) {
    return sendRecommendError(res, err);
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
