"use client";

import { createStore, del, entries, get, set } from "idb-keyval";

// Client cache with "stale while revalidate": show saved data at once, refresh it in the background when it is older
// than the freshness window. Data lives in IndexedDB (survives restarts, works offline) with a memory layer on top.
export const HOUR = 60 * 60 * 1000;
export const DAY = 24 * HOUR;
const MAX_AGE = 7 * DAY; // anything older is removed

interface Entry<T> { at: number; data: T }

let db: ReturnType<typeof createStore> | null = null;
const store = () => (db ??= createStore("filmtwine-cache", "http"));
const memory = new Map<string, Entry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();

async function read<T>(key: string): Promise<Entry<T> | undefined> {
  const hit = memory.get(key) as Entry<T> | undefined;
  if (hit) return hit;
  try {
    const entry = await get<Entry<T>>(key, store());
    if (entry && Date.now() - entry.at < MAX_AGE) {
      memory.set(key, entry);
      return entry;
    }
  } catch {
    /* IndexedDB blocked: the memory layer still works */
  }
  return undefined;
}

async function write<T>(key: string, data: T) {
  const entry = { at: Date.now(), data };
  memory.set(key, entry);
  try {
    await set(key, entry, store());
  } catch {
    /* ignore */
  }
}

export interface CacheResult<T> { data: T; fromCache: boolean; stale: boolean }

interface Options<T> {
  /** How long saved data counts as fresh. Default 24 hours. */
  ttl?: number;
  /** Called with new data when a background refresh finishes. */
  onUpdate?: (data: T) => void;
}

/** One request per key at a time, however many callers ask. */
function dedupe<T>(key: string, run: () => Promise<T>): Promise<T> {
  const running = inflight.get(key) as Promise<T> | undefined;
  if (running) return running;
  const p = run().finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}

export async function cached<T>(key: string, fetcher: () => Promise<T>, { ttl = DAY, onUpdate }: Options<T> = {}): Promise<CacheResult<T>> {
  const hit = await read<T>(key);
  const age = hit ? Date.now() - hit.at : Infinity;

  if (hit && age < ttl) return { data: hit.data, fromCache: true, stale: false };

  const refresh = dedupe(key, async () => {
    const data = await fetcher();
    await write(key, data);
    return data;
  });

  if (hit) {
    // Stale: answer now from the cache and update quietly. Offline or failing requests keep the old data.
    refresh.then((fresh) => onUpdate?.(fresh)).catch(() => undefined);
    return { data: hit.data, fromCache: true, stale: true };
  }
  return { data: await refresh, fromCache: false, stale: false };
}

export async function forget(key: string) {
  memory.delete(key);
  try { await del(key, store()); } catch { /* ignore */ }
}

/** Removes entries past the maximum age. Run when the browser is idle. */
export async function pruneCache() {
  try {
    const now = Date.now();
    for (const [key, value] of await entries<string, Entry<unknown>>(store())) {
      if (now - (value?.at ?? 0) >= MAX_AGE) await del(key, store());
    }
  } catch {
    /* ignore */
  }
}
