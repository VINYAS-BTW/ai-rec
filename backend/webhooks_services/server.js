import "./loadEnv.js";
import express from "express";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import { initDb } from "./db/index.js";
import { connectProducer, disconnectProducer } from "./kafka/producer.js";
import { requireApiKey } from "./middlewares/apiKey.js";
import appRoutes from "./routes/apps.js";
import eventRoutes from "./routes/events/index.js";
import modelRoutes from "./routes/models.js";
import recommendRoutes from "./routes/recommend.js";
import webhookRoutes from "./routes/webhooks.js";

const app = express();
const PORT = process.env.PORT || 3001;

// Prevent process from exiting on unhandled errors (log instead)
process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason);
});
process.on("uncaughtException", (err) => {
  console.error("Uncaught Exception:", err);
});

// Explicit origins so browser gets a concrete Access-Control-Allow-Origin (avoids CORS errors)
const allowedOrigins = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:5174",
  "http://127.0.0.1:5174",
  ...(process.env.CORS_ORIGINS
    ? process.env.CORS_ORIGINS.split(",").map((o) => o.trim())
    : []),
];
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      return cb(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Api-Key", "X-Session-Id", "X-Correlation-Id"],
  }),
);
app.use(express.json());

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

function limiter(max) {
  return rateLimit({
    windowMs: RATE_LIMIT_WINDOW_MS,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many requests, please try again later." },
  });
}

// Dashboard calls come from one browser; recommend/feedback calls come from a customer's
// server, so all of its end users share one IP and need a much higher limit.
const dashboardLimit = parseInt(process.env.RATE_LIMIT_DASHBOARD || "120", 10);
const trafficLimit = parseInt(process.env.RATE_LIMIT_TRAFFIC || "1000", 10);

app.use("/api/webhooks", limiter(dashboardLimit), webhookRoutes);
app.use("/api/apps", limiter(dashboardLimit), appRoutes);
app.use("/api/models", limiter(trafficLimit), requireApiKey, modelRoutes);
app.use("/api/recommend", limiter(trafficLimit), requireApiKey, recommendRoutes);
app.use("/api/events", limiter(trafficLimit), requireApiKey, eventRoutes);

app.get("/", (req, res) => res.send("Webhook service running 🚀"));
app.get("/health", (req, res) => res.json({ ok: true, service: "webhooks" }));

// Keep server reference so process stays alive; start after DB is ready
let server;

async function startServer() {
  await initDb();
  await connectProducer();

  server = app.listen(PORT, () => {
    console.log(`Webhook service running at http://localhost:${PORT}`);
  });
}

async function gracefulShutdown(signal) {
  console.info(`[server] ${signal} — starting graceful shutdown`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectProducer();
  process.exit(0);
}

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

startServer().catch((err) => {
  console.error("Webhook service failed to start:", err.message);
  if (err.code) console.error("Code:", err.code);
  if (!process.env.DATABASE_URL) {
    console.error(
      "DATABASE_URL is not set. Create backend/webhooks_services/.env with DATABASE_URL=postgresql://...",
    );
  } else if (err.code === "ENOTFOUND" || err.message.includes("getaddrinfo")) {
    console.error(
      "Database host could not be resolved. Check network and that Neon/PostgreSQL is reachable.",
    );
  }
  process.exit(1);
});
