import crypto from "crypto";
import { desc } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db/index.js";
import { apps, usage } from "../db/schema.js";

const registerAppSchema = z.object({
  app_name: z.string().trim().min(1),
  webhook_url: z.string().trim().pipe(z.url({ protocol: /^https?$/ })),
});

export const listApps = async (req, res) => {
  try {
    res.json(await db.select().from(apps).orderBy(desc(apps.created_at)));
  } catch (err) {
    console.error("listApps error:", err);
    res.status(500).json({ error: "Failed to load apps" });
  }
};

export const registerApp = async (req, res) => {
  try {
    const parsed = registerAppSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid request body", details: parsed.error.flatten() });
    }
    const { app_name, webhook_url } = parsed.data;
    const api_key = crypto.randomBytes(16).toString("hex");
    await db.insert(apps).values({ app_name, webhook_url, api_key });
    console.log("App registered:", app_name); // never log the key itself
    res.json({ success: true, message: "App registered successfully", app_name, webhook_url, api_key });
  } catch (err) {
    console.error("registerApp error:", err);
    res.status(500).json({ error: "Failed to register app" });
  }
};

export const getAppUsage = async (req, res) => {
  try {
    res.json(await db.select().from(usage));
  } catch (err) {
    console.error("getAppUsage error:", err);
    res.status(500).json({ error: "Failed to load app usage" });
  }
};
