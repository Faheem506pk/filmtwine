"use client";

import { createStore, get, set } from "idb-keyval";
import type { MovieSummary } from "./types";

// Search suggestions are cached in IndexedDB for a day, so repeating or extending a search shows results instantly.
const TTL = 24 * 60 * 60 * 1000;
let store: ReturnType<typeof createStore> | null = null;
const db = () => (store ??= createStore("cinematic-vistas-cache", "suggestions"));
const memory = new Map<string, MovieSummary[]>();

export async function getCachedSuggestions(q: string): Promise<MovieSummary[] | null> {
  if (memory.has(q)) return memory.get(q)!;
  try {
    const hit = await get<{ at: number; items: MovieSummary[] }>(q, db());
    if (hit && Date.now() - hit.at < TTL) {
      memory.set(q, hit.items);
      return hit.items;
    }
  } catch {
    /* IndexedDB unavailable */
  }
  return null;
}

export async function cacheSuggestions(q: string, items: MovieSummary[]) {
  memory.set(q, items);
  try {
    await set(q, { at: Date.now(), items }, db());
  } catch {
    /* ignore */
  }
}
