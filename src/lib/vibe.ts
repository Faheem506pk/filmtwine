"use client";

import { createStore, get, set } from "idb-keyval";
import { cached, DAY } from "./cache";
import { VIBE_DIM, vibeText } from "./vibe-text.mjs";
import type { Movie } from "./types";

// Vibe search: the question never leaves the device. A small model runs in a web worker and turns the question into
// numbers. Movies were turned into numbers ahead of time (public/vibe), so a search only compares one list of numbers
// with the saved ones. If that prepared index is missing, a small live pool is learned on the device instead.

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

export interface VibeMatch { movie: Movie; score: number }

// ---- The prepared index: about 25,000 movies, found once and saved on the device ----
interface Index { movies: (string | number | number[])[][]; vectors: ArrayBuffer }

async function loadIndex(onStatus: (s: string) => void): Promise<Index | null> {
  let builtAt = "";
  try {
    const res = await fetch("/vibe/meta.json", { cache: "no-cache" });
    if (!res.ok) return null;
    builtAt = (await res.json()).builtAt;
  } catch {
    return null;
  }
  onStatus("Getting the movie index. The first time it is about 15 MB, then it is saved on your device.");
  const { data } = await cached<Index>(`vibe:index:${builtAt}`, async () => {
    const [m, v] = await Promise.all([fetch("/vibe/movies.json"), fetch("/vibe/vectors.bin")]);
    if (!m.ok || !v.ok) throw new Error("index failed");
    return { movies: await m.json(), vectors: await v.arrayBuffer() };
  }, { ttl: 30 * DAY });
  return data;
}

const fromRow = (r: Index["movies"][number]): Movie => ({
  id: r[0] as number, title: r[1] as string, release_date: r[2] ? `${r[2]}-01-01` : "", poster_path: r[3] as string, backdrop_path: null,
  vote_average: r[4] as number, vote_count: 0, genre_ids: r[5] as number[], overview: r[6] as string, popularity: 0,
});

function rankIndex(index: Index, q: number[], skip: Set<number>): VibeMatch[] {
  const vecs = new Int8Array(index.vectors);
  const scored: { i: number; s: number }[] = [];
  const n = index.movies.length;
  for (let i = 0; i < n; i++) {
    if (skip.has(index.movies[i][0] as number)) continue;
    let sum = 0;
    const base = i * VIBE_DIM;
    for (let k = 0; k < VIBE_DIM; k++) sum += vecs[base + k] * q[k];
    scored.push({ i, s: sum / 127 });
  }
  // Among the 150 closest feels, prefer films people know and rate well. The index is sorted by votes, so the position
  // is a fair measure of fame. Without this, a lesser-known film that happens to use the right words can win.
  const closest = scored.sort((a, b) => b.s - a.s).slice(0, 150);
  const lift = (i: number, rating: number) => 0.06 * (1 - Math.min(i, 6000) / 6000) + 0.012 * Math.max(-2, Math.min(2.5, rating - 6.5));
  return closest
    .map(({ i, s }) => ({ i, s, final: s + lift(i, index.movies[i][4] as number) }))
    .sort((a, b) => b.final - a.final)
    .slice(0, 8)
    .map(({ i, s }) => ({ movie: fromRow(index.movies[i]), score: s }));
}

// ---- Fallback: a small live pool learned on the device, used only if the prepared index is not published ----
async function livePool(q: number[], skip: Set<number>, onStatus: (s: string) => void): Promise<VibeMatch[]> {
  onStatus("Getting movies to compare...");
  const { data } = await cached<{ results: Movie[] }>("vibe:pool", async () => {
    const res = await fetch("/api/vibe");
    if (!res.ok) throw new Error("pool failed");
    return res.json();
  }, { ttl: DAY });
  const vectors = new Map<number, number[]>();
  const missing: Movie[] = [];
  for (const m of data.results) {
    const v = await get<number[]>(`v2:${m.id}`, store()).catch(() => undefined);
    if (v) vectors.set(m.id, v);
    else missing.push(m);
  }
  for (let i = 0; i < missing.length; i += 24) {
    onStatus(`Learning the movies on your device: ${Math.min(i + 24, missing.length)} of ${missing.length}`);
    const batch = missing.slice(i, i + 24);
    const out = (await call("embed", batch.map(vibeText))).vectors as number[][];
    batch.forEach((m, j) => { vectors.set(m.id, out[j]); void set(`v2:${m.id}`, out[j], store()).catch(() => undefined); });
  }
  return data.results
    .filter((m) => !skip.has(m.id) && vectors.has(m.id))
    .map((movie) => ({ movie, score: vectors.get(movie.id)!.reduce((sum, x, i) => sum + x * q[i], 0) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
}

export async function vibeSearch(query: string, exclude: number[], onStatus: (s: string) => void): Promise<VibeMatch[]> {
  onStatus("Loading the vibe model. The first time it downloads about 25 MB, then it is saved on your device.");
  await call("load", undefined, (p) => onStatus(`Downloading the vibe model, one time only: ${p}%`));
  const index = await loadIndex(onStatus);
  onStatus("Matching the feel...");
  const q = ((await call("embed", [query])).vectors as number[][])[0];
  const skip = new Set(exclude);
  return index ? rankIndex(index, q, skip) : livePool(q, skip, onStatus);
}
