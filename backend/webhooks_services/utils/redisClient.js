import Redis from "ioredis";

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

// Redis is an optional cache: commands must fail at once while it is down, so callers can
// carry on without it. (The ioredis defaults queue commands until Redis is back.)
export const redis = new Redis(REDIS_URL, {
  enableOfflineQueue: false,
  maxRetriesPerRequest: 1,
  connectTimeout: 10000,
  retryStrategy: (times) => Math.min(times * 500, 30000),
});

// Log state changes only, not every reconnect attempt.
let available = null;

redis.on("ready", () => {
  if (available !== true) console.log("Redis connected");
  available = true;
});

redis.on("error", (err) => {
  if (available !== false) {
    console.warn("Redis unavailable, continuing without cache:", err.message || err.code);
  }
  available = false;
});
