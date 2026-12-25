import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { apps } from "../db/schema.js";

/** Requires a valid x-api-key header and attaches the registered app as req.registeredApp. */
export async function requireApiKey(req, res, next) {
  const apiKey = req.get("x-api-key");
  if (!apiKey) return res.status(401).json({ error: "Missing API key" });

  try {
    const [app] = await db.select().from(apps).where(eq(apps.api_key, apiKey)).limit(1);
    if (!app) return res.status(403).json({ error: "Invalid API key" });
    req.registeredApp = app;
    next();
  } catch (error) {
    console.error("API key check failed:", error.message);
    res.status(500).json({ error: "Failed to validate API key" });
  }
}
