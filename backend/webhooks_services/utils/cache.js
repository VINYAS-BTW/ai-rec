import crypto from "crypto";
import { redis } from "./redisClient.js";

function cacheKey(params) {
  return "rec:" + crypto.createHash("sha256").update(JSON.stringify(params)).digest("hex");
}

/** Returns the cached value for `params`, or runs `load` and caches its result for `ttl` seconds. */
export async function cacheGetOrSet(params, load, ttl = 60) {
  const key = cacheKey(params);

  const cached = await redis.get(key).catch(() => null);
  if (cached) return JSON.parse(cached);

  const fresh = await load();
  if (fresh) redis.set(key, JSON.stringify(fresh), "EX", ttl).catch(() => {});
  return fresh;
}
