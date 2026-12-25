"use client";

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { SESSION_EXPIRED_EVENT } from "@/api";

const AuthContext = createContext(null);
const TOKEN_CHANGED = "airec:token-changed";

function subscribe(onChange) {
  window.addEventListener(TOKEN_CHANGED, onChange);
  window.addEventListener("storage", onChange); // signed in or out in another tab
  return () => {
    window.removeEventListener(TOKEN_CHANGED, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function storeToken(token) {
  if (token) localStorage.setItem("token", token);
  else localStorage.removeItem("token");
  window.dispatchEvent(new Event(TOKEN_CHANGED));
}

const login = (token) => storeToken(token);
const logout = () => storeToken(null);

/** The signed-in user from the token, or null when it is missing, unreadable or expired. */
function readUser(token) {
  if (!token) return null;
  try {
    const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const { name, email, exp } = JSON.parse(new TextDecoder().decode(bytes));
    if (exp && exp * 1000 <= Date.now()) return null;
    return { name: name || email?.split("@")[0] || "", email };
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  // undefined while the prerendered page has not reached the browser yet
  const token = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem("token"),
    () => undefined,
  );

  useEffect(() => {
    const onExpired = () => {
      logout();
      toast.info("Your session has expired. Please sign in again.", { toastId: "session-expired" });
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, []);

  const value = useMemo(() => {
    const user = readUser(token);
    return { ready: token !== undefined, user, isAuthenticated: user !== null, login, logout };
  }, [token]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

/** Sends the visitor to `redirectTo` unless they are signed in (or signed out). True when the page may show. */
export function useGuard({ signedIn, redirectTo }) {
  const { ready, isAuthenticated } = useAuth();
  const router = useRouter();
  const allowed = isAuthenticated === signedIn;
  useEffect(() => {
    if (ready && !allowed) router.replace(redirectTo);
  }, [ready, allowed, router, redirectTo]);
  return ready && allowed;
}
