// Step 1 of the vibe index: download TMDB's free list of movie ids, then fetch the details of the most popular ones.
// Safe to stop and start again: it continues from what is already saved.
import fs from "node:fs";
import zlib from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isAdultMovie } from "../../src/lib/adult-filter.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const cache = path.join(root, "scripts/vibe/.cache");
fs.mkdirSync(cache, { recursive: true });

// Reads the key from .env without any extra package.
const env = Object.fromEntries(fs.readFileSync(path.join(root, ".env"), "utf8").split("\n").filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]));
const KEY = process.env.TMDB_API_KEY || env.TMDB_API_KEY || env.VITE_TMDB_API_KEY;
if (!KEY) throw new Error("TMDB_API_KEY is missing");

const TAKE = Number(process.env.VIBE_FETCH || 38000);
const CONCURRENCY = Number(process.env.VIBE_CONCURRENCY || 14);
const out = path.join(cache, "movies-raw.ndjson");

// 1. The id list
const idsFile = path.join(cache, "ids.json");
if (!fs.existsSync(idsFile)) {
  for (let back = 0; back < 4; back++) {
    const d = new Date(Date.now() - back * 86400000);
    const stamp = `${String(d.getUTCMonth() + 1).padStart(2, "0")}_${String(d.getUTCDate()).padStart(2, "0")}_${d.getUTCFullYear()}`;
    const res = await fetch(`https://files.tmdb.org/p/exports/movie_ids_${stamp}.json.gz`);
    if (!res.ok) continue;
    const lines = zlib.gunzipSync(Buffer.from(await res.arrayBuffer())).toString("utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
    const ids = lines.filter((m) => !m.adult && !m.video).sort((a, b) => b.popularity - a.popularity).slice(0, TAKE).map((m) => m.id);
    fs.writeFileSync(idsFile, JSON.stringify(ids));
    console.log(`id list ${stamp}: ${lines.length} movies, taking the ${ids.length} most popular`);
    break;
  }
}
const ids = JSON.parse(fs.readFileSync(idsFile, "utf8"));

// 2. Details, resuming from what is saved
const done = new Set();
if (fs.existsSync(out)) for (const l of fs.readFileSync(out, "utf8").split("\n")) if (l) done.add(JSON.parse(l).id);
const todo = ids.filter((id) => !done.has(id));
console.log(`already have ${done.size}, fetching ${todo.length}`);

const stream = fs.createWriteStream(out, { flags: "a" });
let next = 0, got = 0, skipped = 0, started = Date.now();

async function one(id) {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const res = await fetch(`https://api.themoviedb.org/3/movie/${id}?api_key=${KEY}`);
      if (res.status === 404) return null;
      if (res.status === 429) { await new Promise((r) => setTimeout(r, (Number(res.headers.get("retry-after")) || 2) * 1000)); continue; }
      if (!res.ok) throw new Error(String(res.status));
      return await res.json();
    } catch {
      await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
    }
  }
  return null;
}

await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
  while (next < todo.length) {
    const id = todo[next++];
    const m = await one(id);
    if (m && m.poster_path && m.overview && !isAdultMovie(m)) {
      stream.write(JSON.stringify({ id: m.id, title: m.title, release_date: m.release_date || "", poster_path: m.poster_path, vote_average: m.vote_average, vote_count: m.vote_count, genre_ids: (m.genres || []).map((g) => g.id), overview: m.overview }) + "\n");
      got++;
    } else skipped++;
    if ((got + skipped) % 1000 === 0) console.log(`${got + skipped}/${todo.length} (${Math.round((Date.now() - started) / 1000)}s)`);
  }
}));
stream.end();
console.log(`finished: ${got} kept, ${skipped} skipped`);
