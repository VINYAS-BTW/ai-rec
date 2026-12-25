// Service URLs. The VITE_* values are baked in at build time.
export const API_BACKEND =
  import.meta.env.VITE_ML_API_URL || import.meta.env.VITE_API_BACKEND || "http://localhost:8000";
export const API_WEBHOOK = import.meta.env.VITE_WEBHOOK_API_URL || "http://localhost:3001";
export const API_AUTH = import.meta.env.VITE_AUTH_API_URL || "http://localhost:8080";

/** Fired on window when the ML backend rejects the stored token; AuthContext signs the user out. */
export const SESSION_EXPIRED_EVENT = "airec:session-expired";

function errorMessage(data, status) {
  if (Array.isArray(data?.detail)) {
    return data.detail.map((d) => `${d.loc?.at(-1) ?? "request"}: ${d.msg}`).join("; ");
  }
  return data?.detail || data?.message || data?.error || `Request failed (${status})`;
}

async function request(url, { method = "GET", json, form, headers } = {}) {
  let res;
  try {
    res = await fetch(url, {
      method,
      headers: json === undefined ? headers : { ...headers, "Content-Type": "application/json" },
      body: json === undefined ? form : JSON.stringify(json),
    });
  } catch {
    throw new Error("Could not reach the server. Check that the service is running.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const error = new Error(errorMessage(data, res.status));
    error.status = res.status;
    throw error;
  }
  return data;
}

/** Call the ML backend as the signed-in user. */
export async function backend(path, options) {
  const token = localStorage.getItem("token");
  try {
    return await request(`${API_BACKEND}${path}`, {
      ...options,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
  } catch (error) {
    if (error.status === 401) window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    throw error;
  }
}

export const webhooks = (path, options) => request(`${API_WEBHOOK}/api${path}`, options);
export const auth = (path, options) => request(`${API_AUTH}/auth${path}`, options);
