"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import AuthShell from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { sendReset } from "@/lib/auth";
import { authError } from "@/lib/auth-errors";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lock.current) return;
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("That email address does not look right.");
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await sendReset(email);
      setSent(true);
    } catch (err) {
      // An unknown address looks the same as a known one, so nobody can use this form to find out who has an account.
      const code = (err as { code?: string })?.code;
      if (code === "auth/user-not-found") setSent(true);
      else setError(authError(err));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Forgot your password?" subtitle="Enter your email and we will send you a link to choose a new one." footer={<Link href="/login" className="font-medium text-foreground underline">Back to sign in</Link>}>
      {sent ? (
        <div role="status" className="rounded-lg border bg-muted/40 p-4 text-sm">
          If an account exists for <strong>{email.trim()}</strong>, a reset link is on its way. Check your inbox and your spam folder.
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <label className="block space-y-1.5 text-sm font-medium">Email<Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="h-12 text-base" placeholder="you@example.com" /></label>
          {error && <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm">{error}</p>}
          <Button type="submit" size="lg" className="h-12 w-full text-base" disabled={busy}>{busy ? "Sending..." : "Send reset link"}</Button>
        </form>
      )}
    </AuthShell>
  );
}
