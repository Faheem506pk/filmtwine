"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import GoogleButton from "@/components/auth/GoogleButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signInEmail, useAuth, type AuthUser } from "@/lib/auth";
import { authError } from "@/lib/auth-errors";
import { firebaseConfigured } from "@/lib/firebase";
import { safeNext } from "@/lib/safe-next";

function LoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const { ready, user } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);

  const finish = (u: AuthUser) => router.replace(u.verified ? next : `/verify-email?next=${encodeURIComponent(next)}`);

  useEffect(() => {
    if (ready && user?.verified) router.replace(next);
  }, [ready, user, next, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lock.current) return;
    if (!email.trim() || !password) return setError("Enter your email and password.");
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      finish(await signInEmail(email, password));
    } catch (err) {
      setError(authError(err));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to see your saved movies on any device." footer={<>New to Filmtwine? <Link href={`/signup?next=${encodeURIComponent(next)}`} className="font-medium text-foreground underline">Create an account</Link></>}>
      {!firebaseConfigured && <p className="mb-4 rounded-lg border p-3 text-sm">Sign-in is not switched on for this site yet.</p>}
      <GoogleButton onDone={finish} onError={setError} />
      <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-wider text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <label className="block space-y-1.5 text-sm font-medium">Email
          <Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 text-base" placeholder="you@example.com" />
        </label>
        <label className="block space-y-1.5 text-sm font-medium">
          <span className="flex items-center justify-between">Password <Link href="/forgot-password" className="text-xs font-normal text-muted-foreground underline">Forgot password?</Link></span>
          <span className="relative block">
            <Input type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 pr-12 text-base" />
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center text-muted-foreground">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
          </span>
        </label>
        {error && <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm">{error}</p>}
        <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={busy}>{busy ? "Signing in..." : "Sign in"}</Button>
      </form>
    </AuthShell>
  );
}

export default function LoginPage() {
  return <Suspense fallback={null}><LoginForm /></Suspense>;
}
