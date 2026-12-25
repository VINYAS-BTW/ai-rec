import { useState } from "react";
import { LogIn } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { auth } from "../api";
import AuthCard from "../components/AuthCard";
import { Button, ErrorNote, Field, Input } from "../components/ui";
import { useAuth } from "../context/AuthContext";

/** Values of ?error= set by the auth service when Google sign-in does not complete. */
const GOOGLE_ERRORS = {
  google_unavailable: "Google sign-in is not set up on this server. Use your email and password.",
  google_failed: "Google sign-in did not complete. Please try again.",
};

export default function Login() {
  const { login } = useAuth();
  const [params] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(GOOGLE_ERRORS[params.get("error")] || "");

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { jwttoken } = await auth("/login", { method: "POST", json: { email, password } });
      login(jwttoken); // App then redirects to /app
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <AuthCard switchText="Don't have an account?" switchTo="/signup" switchLabel="Sign up">
      <form onSubmit={submit} className="space-y-5">
        <Field label="Email">
          <Input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </Field>
        <Field label="Password">
          <Input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        {error && <ErrorNote>{error}</ErrorNote>}
        <Button type="submit" loading={loading} Icon={LogIn} className="w-full">
          Sign in
        </Button>
      </form>
    </AuthCard>
  );
}
