import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/** Landing page after Google sign-in: the auth service passes the token in the URL. */
export default function OAuthSuccess() {
  const navigate = useNavigate();
  const { login } = useAuth();

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("token");
    if (token) login(token);
    navigate(token ? "/app" : "/login?error=google_failed", { replace: true });
  }, [navigate, login]);

  return <p className="p-8 text-sm text-slate-600 font-third">Signing you in…</p>;
}
