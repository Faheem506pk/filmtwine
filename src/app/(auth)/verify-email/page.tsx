"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { MailCheck } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/button";
import { checkVerified, resendVerification, signOutUser, useAuth } from "@/lib/auth";
import { authError } from "@/lib/auth-errors";
import { safeNext } from "@/lib/safe-next";

function VerifyForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const { ready, user } = useAuth();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);

  useEffect(() => {
    if (ready && !user) router.replace(`/login?next=${encodeURIComponent(next)}`);
    if (ready && user?.verified) router.replace(next);
  }, [ready, user, next, router]);

  // Checks quietly every few seconds, so the page moves on by itself once the link in the email was opened.
  useEffect(() => {
    if (!user || user.verified) return;
    const id = setInterval(() => void checkVerified().catch(() => undefined), 5000);
    return () => clearInterval(id);
  }, [user]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const resend = async () => {
    if (lock.current || cooldown > 0) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await resendVerification();
      setMessage("We sent a new link. Check your inbox and spam folder.");
      setCooldown(30);
    } catch (e) {
      setError(authError(e));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  const check = async () => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      if (!(await checkVerified())) setMessage("");
      if (!useAuth.getState().user?.verified) setError("Your email is not confirmed yet. Open the link we sent you, then try again.");
    } catch (e) {
      setError(authError(e));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Check your email" subtitle="Open the link we sent to confirm your address. You can sign in right after." footer={<button type="button" onClick={async () => { await signOutUser(); router.replace("/login"); }} className="underline">Use a different account</button>}>
      <div className="mb-6 flex items-center gap-3 rounded-lg border bg-muted/40 p-4">
        <MailCheck className="h-6 w-6 flex-shrink-0 text-violet-600" />
        <p className="min-w-0 break-words text-sm">We sent a confirmation link to <strong>{user?.email ?? "your email"}</strong>.</p>
      </div>
      {message && <p role="status" className="mb-4 rounded-lg border p-3 text-sm">{message}</p>}
      {error && <p role="alert" className="mb-4 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm">{error}</p>}
      <div className="space-y-3">
        <Button size="lg" className="h-12 w-full text-base" onClick={check} disabled={busy}>I have confirmed my email</Button>
        <Button size="lg" variant="outline" className="h-12 w-full text-base" onClick={resend} disabled={busy || cooldown > 0}>{cooldown > 0 ? `Send again in ${cooldown}s` : "Send the link again"}</Button>
      </div>
      <p className="mt-6 text-center text-xs text-muted-foreground">Nothing arrived? Check your spam folder. <Link href="/contact" className="underline">Contact us</Link></p>
    </AuthShell>
  );
}

export default function VerifyEmailPage() {
  return <Suspense fallback={null}><VerifyForm /></Suspense>;
}
