"use client";

import { createStore, get, set } from "idb-keyval";
import { cached, DAY } from "./cache";
import { genreName } from "./genres";
import type { Movie } from "./types";

// Vibe search: the question never leaves the device. A small model runs in a web worker, movie descriptions are turned
// into number lists (cached in IndexedDB, so they are computed once), and the closest feel wins.

let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, { resolve: (m: Record<string, unknown>) => void; reject: (e: Error) => void; onProgress?: (percent: number) => void }>();

function getWorker() {
  if (worker) return worker;
  worker = new Worker(new URL("../workers/vibe.worker.ts", import.meta.url), { type: "module" });
  worker.onmessage = (e: MessageEvent<Record<string, unknown>>) => {
    const m = e.data;
    const p = pending.get(m.id as number);
    if (!p) return;
    if (m.type === "progress") {
      const info = m.p as { status?: string; progress?: number };
      if (info?.status === "progress" && typeof info.progress === "number") p.onProgress?.(Math.round(info.progress));
      return;
    }
    pending.delete(m.id as number);
    if (m.type === "error") p.reject(new Error(String(m.message)));
    else p.resolve(m);
  };
  worker.onerror = () => { pending.forEach((p) => p.reject(new Error("worker failed"))); pending.clear(); worker = null; };
  return worker;
}

function call(type: "load" | "embed", texts?: string[], onProgress?: (percent: number) => void) {
  return new Promise<Record<string, unknown>>((resolve, reject) => {
    const id = ++seq;
    pending.set(id, { resolve, reject, onProgress });
    getWorker().postMessage({ id, type, texts });
  });
}

const store = () => createStore("filmtwine-vibe", "vectors");
// Plot summaries say what happens, not how a film feels. These short phrases add the usual feel of each genre, so a
// request like "a warm hug on a cold night" can reach comforting films.
const FEEL: Record<number, string> = {
  35: "funny, light, cheerful, feel-good", 10751: "warm, gentle, heartwarming, cozy, family", 10749: "romantic, tender, warm, emotional",
  16: "colorful, playful, imaginative", 18: "emotional, serious, moving", 53: "tense, suspenseful, edge of your seat", 27: "scary, dark, frightening, creepy",
  878: "futuristic, mind-bending, big ideas", 12: "exciting, epic, adventurous", 9648: "puzzling, mysterious, twisty", 14: "magical, dreamlike, wonder",
  80: "gritty, dark, tense", 28: "fast, loud, intense", 99: "real, informative", 36: "serious, grand, historical", 10402: "musical, uplifting", 10752: "grim, intense, heavy", 37: "dusty, rugged, slow-burning",
};
const textOf = (m: Movie) =>
  `${m.title}. Feels ${[...new Set(m.genre_ids.map((g) => FEEL[g]).filter(Boolean))].join(", ")}. ${m.genre_ids.map((g) => genreName(g)).filter(Boolean).join(", ")}. ${m.overview}`.slice(0, 700);

export interface VibeMatch { movie: Movie; score: number }

export async function vibeSearch(query: string, exclude: number[], onStatus: (s: string) => void): Promise<VibeMatch[]> {
  onStatus("Loading the vibe model. The first time it downloads about 25 MB, then it is saved on your device.");
  await call("load", undefined, (p) => onStatus(`Downloading the vibe model, one time only: ${p}%`));

  onStatus("Getting movies to compare...");
  const { data } = await cached<{ results: Movie[] }>("vibe:pool", async () => {
    const res = await fetch("/api/vibe");
    if (!res.ok) throw new Error("pool failed");
    return res.json();
  }, { ttl: DAY });
  const pool = data.results;

  // Descriptions that were already turned into numbers on an earlier visit are read back, not computed again.
  const vectors = new Map<number, number[]>();
  const missing: Movie[] = [];
  for (const m of pool) {
    const v = await get<number[]>(`v2:${m.id}`, store()).catch(() => undefined);
    if (v) vectors.set(m.id, v);
    else missing.push(m);
  }
  for (let i = 0; i < missing.length; i += 24) {
    onStatus(`Learning the movies on your device: ${Math.min(i + 24, missing.length)} of ${missing.length}`);
    const batch = missing.slice(i, i + 24);
    const out = (await call("embed", batch.map(textOf))).vectors as number[][];
    batch.forEach((m, j) => {
      vectors.set(m.id, out[j]);
      void set(`v2:${m.id}`, out[j], store()).catch(() => undefined);
    });
  }

  onStatus("Matching the feel...");
  const q = ((await call("embed", [query])).vectors as number[][])[0];
  const skip = new Set(exclude);
  return pool
    .filter((m) => !skip.has(m.id) && vectors.has(m.id))
    .map((movie) => ({ movie, score: vectors.get(movie.id)!.reduce((sum, x, i) => sum + x * q[i], 0) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
}
