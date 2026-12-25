import { pgSchema, serial, text, integer, timestamp, varchar, numeric } from "drizzle-orm/pg-core";

export const webhooksSchema = pgSchema("webhooks");

export const apps = webhooksSchema.table("apps", {
  id: serial("id").primaryKey(),
  app_name: text("app_name"),
  webhook_url: text("webhook_url"),
  api_key: text("api_key"),
  created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const usage = webhooksSchema.table("usage", {
  id: serial("id").primaryKey(),
  app_name: text("app_name").notNull().unique(),
  usage_count: integer("usage_count").default(0),
});

export const featureSummaries = webhooksSchema.table("feature_summaries", {
  subject_type: varchar("subject_type", { length: 32 }).notNull(),
  subject_id: varchar("subject_id", { length: 255 }).notNull(),
  schema_version: integer("schema_version").notNull().default(1),
  event_count: integer("event_count").notNull().default(0),
  click_count: integer("click_count").notNull().default(0),
  rating_count: integer("rating_count").notNull().default(0),
  skip_count: integer("skip_count").notNull().default(0),
  dwell_count: integer("dwell_count").notNull().default(0),
  served_count: integer("served_count").notNull().default(0),
  rating_sum: numeric("rating_sum", { precision: 12, scale: 2 }).notNull().default(0),
  dwell_sum_ms: integer("dwell_sum_ms").notNull().default(0),
  avg_rating: numeric("avg_rating", { precision: 12, scale: 2 }),
  last_event_at: timestamp("last_event_at", { withTimezone: true }).defaultNow().notNull(),
});

export const eventWindows = webhooksSchema.table("event_windows", {
  subject_type: varchar("subject_type", { length: 32 }).notNull(),
  subject_id: varchar("subject_id", { length: 255 }).notNull(),
  window_start: timestamp("window_start", { withTimezone: true }).notNull(),
  schema_version: integer("schema_version").notNull().default(1),
  event_count: integer("event_count").notNull().default(0),
  click_count: integer("click_count").notNull().default(0),
  rating_count: integer("rating_count").notNull().default(0),
  skip_count: integer("skip_count").notNull().default(0),
  dwell_count: integer("dwell_count").notNull().default(0),
  served_count: integer("served_count").notNull().default(0),
  rating_sum: numeric("rating_sum", { precision: 12, scale: 2 }).notNull().default(0),
  dwell_sum_ms: integer("dwell_sum_ms").notNull().default(0),
  anomaly_score: numeric("anomaly_score", { precision: 12, scale: 2 }),
  last_event_at: timestamp("last_event_at", { withTimezone: true }).defaultNow().notNull(),
});
