import axios from "axios";

const FASTAPI_URL = (process.env.FASTAPI_URL || "http://localhost:8000").replace(/\/$/, "");
const TIMEOUT_MS = 30000;

/** Calls the ML backend as this service. */
export async function mlGet(path, params) {
  const headers = process.env.BACK2_INTERNAL_KEY ? { "X-Internal-Key": process.env.BACK2_INTERNAL_KEY } : {};
  const res = await axios.get(`${FASTAPI_URL}${path}`, { params, headers, timeout: TIMEOUT_MS });
  return res.data;
}

/** Turns a failed `mlGet` into a response for the customer. */
export function sendMlError(res, err, message) {
  const status = err.response?.status;
  const details = err.response?.data?.detail || err.message;
  console.error(`${message}:`, status ?? "-", details);

  if (status === 404) {
    return res.status(404).json({ error: "Project not found or not ready", details });
  }
  if (status === 401 || status === 403) {
    // Our own credentials were refused: a server misconfiguration, not the caller's API key.
    console.error("The ML backend rejected this service. BACK2_INTERNAL_KEY must match backend/back2/.env.");
    return res.status(502).json({ error: "Recommendation service is misconfigured" });
  }
  return res.status(status || 502).json({ error: message, details });
}
