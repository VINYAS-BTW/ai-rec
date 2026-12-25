import { useCallback, useEffect, useMemo, useState } from "react";
import { backend, webhooks } from "../api";

/** Projects, registered apps and request counts. A service that is down leaves its list empty. */
export default function useWorkspaceSummary() {
  const [state, setState] = useState({ projects: [], apps: [], usage: [], loading: true, error: "" });

  const reload = useCallback(async () => {
    const results = await Promise.allSettled([
      backend("/projects/"),
      webhooks("/apps"),
      webhooks("/apps/usage"),
    ]);
    const [projects, apps, usage] = results.map((r) => (r.status === "fulfilled" ? r.value : []));
    const failed = [
      results[0].status === "rejected" && "projects",
      (results[1].status === "rejected" || results[2].status === "rejected") && "apps and usage",
    ].filter(Boolean);
    setState({
      projects,
      apps,
      usage,
      loading: false,
      error: failed.length ? `Could not load ${failed.join(" or ")}.` : "",
    });
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const totalRequests = useMemo(
    () => state.usage.reduce((sum, u) => sum + (Number(u.usage_count) || 0), 0),
    [state.usage],
  );

  return { ...state, totalRequests, reload };
}
