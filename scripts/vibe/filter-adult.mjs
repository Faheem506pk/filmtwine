// Removes adult-looking movies from an index that was already built, keeping the movie list and the vectors in step.
// Usage: node scripts/vibe/filter-adult.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { VIBE_DIM } from "../../src/lib/vibe-text.mjs";
import { looksAdult } from "../../src/lib/adult-filter.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.resolve(here, "../../public/vibe");
// The index keeps only the first sentence of each description, so the full text from the download is used when it is there.
const fullText = new Map();
const raw = path.join(here, ".cache/movies-raw.ndjson");
if (fs.existsSync(raw)) for (const l of fs.readFileSync(raw, "utf8").split("\n")) if (l) { const m = JSON.parse(l); fullText.set(m.id, m.overview); }
const movies = JSON.parse(fs.readFileSync(path.join(dir, "movies.json"), "utf8"));
const vectors = fs.readFileSync(path.join(dir, "vectors.bin"));
if (vectors.length !== movies.length * VIBE_DIM) throw new Error("movies.json and vectors.bin do not match");

const keepRows = [], keepVecs = [], dropped = [];
movies.forEach((m, i) => {
  if (looksAdult(m[1], fullText.get(m[0]) ?? m[6])) return dropped.push(`${m[1]} (${m[2]})`);
  keepRows.push(m);
  keepVecs.push(vectors.subarray(i * VIBE_DIM, (i + 1) * VIBE_DIM));
});
fs.writeFileSync(path.join(dir, "movies.json"), JSON.stringify(keepRows));
fs.writeFileSync(path.join(dir, "vectors.bin"), Buffer.concat(keepVecs));
const meta = JSON.parse(fs.readFileSync(path.join(dir, "meta.json"), "utf8"));
fs.writeFileSync(path.join(dir, "meta.json"), JSON.stringify({ ...meta, count: keepRows.length }));
console.log(`kept ${keepRows.length}, removed ${dropped.length}`);
console.log(dropped.slice(0, 40).join("\n"));
