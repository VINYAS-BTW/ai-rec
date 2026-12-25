import express from "express";
import { z } from "zod";
import { mlGet, sendMlError } from "../utils/mlBackend.js";

const router = express.Router();

const MAX_CHOICES = 200;
const firstOf = (values) => values.slice(0, MAX_CHOICES);
const idSchema = z.coerce.number().int().positive();

const toFilter = ({ name, column_type, values, numeric_range }) =>
  column_type === "numeric"
    ? { name, type: "number", min: numeric_range.min, max: numeric_range.max }
    : { name, type: "choice", values: firstOf(values) };

/** What a request to this model can contain: `items`, `users` and `filters`, each capped at MAX_CHOICES values. */
async function loadInputs({ id, model_type }) {
  if (model_type === "collaborative") {
    const users = await mlGet(`/project/${id}/users`);
    return { items: [], users: firstOf(users).map((u) => u.id), filters: [] };
  }
  if (model_type === "content") {
    const { target_values } = await mlGet(`/project/${id}/target-values`);
    return { items: firstOf(target_values), users: [], filters: [] };
  }
  const { target_values, feature_columns } = await mlGet(`/project/${id}/context-options`);
  return { items: firstOf(target_values), users: [], filters: feature_columns.map(toFilter) };
}

router.get("/", async (req, res) => {
  try {
    res.json(await mlGet("/internal/models"));
  } catch (err) {
    sendMlError(res, err, "Failed to list models");
  }
});

router.get("/:id", async (req, res) => {
  const id = idSchema.safeParse(req.params.id);
  try {
    const model = id.success && (await mlGet("/internal/models")).find((m) => m.id === id.data);
    if (!model) return res.status(404).json({ error: "Model not found or not ready" });
    res.json({ ...model, ...(await loadInputs(model)) });
  } catch (err) {
    sendMlError(res, err, "Failed to load the model's options");
  }
});

export default router;
