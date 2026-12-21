"use client";

import { Suspense, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import GoogleButton from "@/components/auth/GoogleButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { registerEmail, type AuthUser } from "@/lib/auth";
import { authError } from "@/lib/auth-errors";
import { firebaseConfigured } from "@/lib/firebase";
import { safeNext } from "@/lib/safe-next";

function SignupForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);

  const done = (u: AuthUser) => router.replace(u.verified ? next : `/verify-email?next=${encodeURIComponent(next)}`);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lock.current) return;
    if (name.trim().length < 2) return setError("Please enter your name.");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("That email address does not look right.");
    if (password.length < 8) return setError("Your password needs at least 8 characters.");
    if (password !== confirm) return setError("The two passwords do not match.");
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      done(await registerEmail(name, email, password));
    } catch (err) {
      setError(authError(err));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  const field = "h-12 text-base";
  return (
    <AuthShell title="Create your account" subtitle="Free. Save movies and keep them on every device." footer={<>Already have an account? <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-medium text-foreground underline">Sign in</Link></>}>
      {!firebaseConfigured && <p className="mb-4 rounded-lg border p-3 text-sm">Sign-up is not switched on for this site yet.</p>}
      <GoogleButton onDone={done} onError={setError} />
      <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-wider text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <label className="block space-y-1.5 text-sm font-medium">Name<Input autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={field} /></label>
        <label className="block space-y-1.5 text-sm font-medium">Email<Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} placeholder="you@example.com" /></label>
        <label className="block space-y-1.5 text-sm font-medium">Password
          <span className="relative block">
            <Input type={show ? "text" : "password"} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={`${field} pr-12`} />
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center text-muted-foreground">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
          </span>
          <span className="block text-xs font-normal text-muted-foreground">At least 8 characters.</span>
        </label>
        <label className="block space-y-1.5 text-sm font-medium">Confirm password<Input type={show ? "text" : "password"} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={field} /></label>
        {error && <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm">{error}</p>}
        <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={busy}>{busy ? "Creating account..." : "Create account"}</Button>
        <p className="text-center text-xs text-muted-foreground">We will email you a link to confirm your address.</p>
      </form>
    </AuthShell>
  );
}

export default function SignupPage() {
  return <Suspense fallback={null}><SignupForm /></Suspense>;
}
