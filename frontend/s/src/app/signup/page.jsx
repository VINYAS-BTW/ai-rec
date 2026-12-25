"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { toast } from "react-toastify";
import { auth } from "@/api";
import AuthCard from "@/components/AuthCard";
import { Button, ErrorNote, Field, Input } from "@/components/ui";
import { useGuard } from "@/context/AuthContext";

export default function Signup() {
  useGuard({ signedIn: false, redirectTo: "/app" });
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await auth("/signup", { method: "POST", json: { name, email, password } });
      toast.success("Account created. Sign in to continue.");
      router.replace("/login");
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <AuthCard title="Create your account" switchText="Already have an account?" switchTo="/login" switchLabel="Sign in">
      <form onSubmit={submit} className="space-y-5">
        <Field label="Name">
          <Input required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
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
        <Field label="Password" hint="At least 6 characters">
          <Input
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        {error && <ErrorNote>{error}</ErrorNote>}
        <Button type="submit" loading={loading} Icon={UserPlus} className="w-full">
          Sign up
        </Button>
      </form>
    </AuthCard>
  );
}
