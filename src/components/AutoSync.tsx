"use client";

import { useEffect } from "react";
import { DAY, cached, pruneCache } from "@/lib/cache";
import { refreshSaved, useLibrary, useSync } from "@/lib/stores";
import type { MovieSummary } from "@/lib/types";

export const SYNC_EVERY = DAY;

// Navigator.connection is not in every TypeScript lib, so it is read loosely.
const saveData = () => !!(navigator as unknown as { connection?: { saveData?: boolean } }).connection?.saveData;

export async function syncSaved(force = false) {
  const { watchlist, favorites } = useLibrary.getState();
  const { lastSyncAt, syncing, setSyncing, markSynced } = useSync.getState();
  const ids = [...new Set([...watchlist, ...favorites].map((m) => m.id))].slice(0, 40);
  if (!ids.length) return markSynced();
  if (syncing || !navigator.onLine) return;
  if (!force && (Date.now() - lastSyncAt < SYNC_EVERY || saveData())) return;

  setSyncing(true);
  try {
    const key = `saved:${ids.sort((a, b) => a - b).join(",")}`;
    const { data } = await cached<{ results: MovieSummary[] }>(
      key,
      async () => {
        const res = await fetch(`/api/movies?ids=${ids.join(",")}`);
        if (!res.ok) throw new Error("sync failed");
        return res.json();
      },
      { ttl: force ? 0 : SYNC_EVERY }
    );
    refreshSaved(data.results);
    markSynced();
  } catch {
    // Offline or the server is busy. The saved copy stays as it is and the next visit tries again.
    setSyncing(false);
  }
}

// Syncs only when it is due (24 hours) and only when the browser is idle, online and not on data saver.
export default function AutoSync() {
  const libraryReady = useLibrary((s) => s.hydrated);
  const syncReady = useSync((s) => s.hydrated);

  useEffect(() => {
    if (!libraryReady || !syncReady) return;
    const idle = (fn: () => void) => ("requestIdleCallback" in window ? window.requestIdleCallback(fn, { timeout: 5000 }) : setTimeout(fn, 1500));
    const run = () => idle(() => void syncSaved());
    run();
    idle(() => void pruneCache());
    const onVisible = () => document.visibilityState === "visible" && run();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", run);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", run);
    };
  }, [libraryReady, syncReady]);

  return null;
}
