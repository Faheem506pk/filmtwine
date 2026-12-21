"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { authError } from "@/lib/auth-errors";
import { signInGoogle, type AuthUser } from "@/lib/auth";

export default function GoogleButton({ onDone, onError }: { onDone: (u: AuthUser) => void; onError: (m: string) => void }) {
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const click = async () => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      onDone(await signInGoogle());
    } catch (e) {
      onError(authError(e));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  return (
    <Button type="button" variant="outline" className="h-12 w-full gap-3 text-base" disabled={busy} onClick={click}>
      <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>
      {busy ? "Opening Google..." : "Continue with Google"}
    </Button>
  );
}
