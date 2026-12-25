"use client";

import { useEffect, useState } from "react";

/** This app's webhook inbox, live. `connected` is false while the page cannot reach its own server. */
export default function useInbox() {
  const [state, setState] = useState({ mode: "ok", deliveries: [], connected: false });
  useEffect(() => {
    const source = new EventSource("/api/inbox"); // reconnects by itself
    source.onmessage = (e) => setState({ ...JSON.parse(e.data), connected: true });
    source.onerror = () => setState((s) => ({ ...s, connected: false }));
    return () => source.close();
  }, []);
  return state;
}
