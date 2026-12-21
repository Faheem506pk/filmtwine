// Step 2 of the vibe index: turn every movie into a list of 384 numbers with the same small model the browser uses,
// and save the result as static files in public/vibe. The model runs in several parallel workers inside one headless
// browser, so nothing heavy has to be installed. Takes about 15 to 30 minutes for 25,000 movies.
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { VIBE_DIM, VIBE_MODEL, vibeText } from "../../src/lib/vibe-text.mjs";
import { looksAdult } from "../../src/lib/adult-filter.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const raw = path.join(root, "scripts/vibe/.cache/movies-raw.ndjson");
const outDir = path.join(root, "public/vibe");
const MAX = Number(process.env.VIBE_COUNT || 25000);
const MIN_VOTES = Number(process.env.VIBE_MIN_VOTES || 100);
const WORKERS = Number(process.env.VIBE_WORKERS || 6);
const BATCH = 32;
const EDGE = process.env.EDGE_PATH || "/opt/microsoft/msedge/msedge";

const movies = fs.readFileSync(raw, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l))
  .filter((m) => m.vote_count >= MIN_VOTES && m.overview.length >= 40 && !looksAdult(m.title, m.overview))
  .sort((a, b) => b.vote_count - a.vote_count)
  .slice(0, MAX);
console.log(`${movies.length} movies to prepare`);
const texts = movies.map(vibeText);
const vectors = Buffer.alloc(movies.length * VIBE_DIM);
// Progress is saved as it goes, so a stopped or stalled run continues instead of starting over.
const partialBin = path.join(root, "scripts/vibe/.cache/partial.bin");
const partialJson = path.join(root, "scripts/vibe/.cache/partial.json");
const signature = movies.length + ":" + movies[0]?.id + ":" + movies[movies.length - 1]?.id;
const doneStarts = new Set();
if (fs.existsSync(partialBin) && fs.existsSync(partialJson)) {
  const saved = JSON.parse(fs.readFileSync(partialJson, "utf8"));
  if (saved.signature === signature) {
    fs.readFileSync(partialBin).copy(vectors);
    saved.done.forEach((s) => doneStarts.add(s));
    console.log(`resuming: ${doneStarts.size} batches already done`);
  }
}
let sinceSave = 0;
const save = () => { fs.writeFileSync(partialBin, vectors); fs.writeFileSync(partialJson, JSON.stringify({ signature, done: [...doneStarts] })); sinceSave = 0; };

const queue = [];
for (let i = 0; i < movies.length; i += BATCH) if (!doneStarts.has(i)) queue.push(i);
const inflight = new Map(); // start -> time handed out
let received = doneStarts.size * BATCH;
const started = Date.now();

const page = `<!doctype html><meta charset="utf-8"><title>vibe build</title><script type="module">
const N = ${WORKERS};
const src = \`
const O = "\${location.origin}";
import { pipeline, env } from "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.6/dist/transformers.min.js";
env.allowLocalModels = false;
const ex = await pipeline("feature-extraction", "${VIBE_MODEL}", { dtype: "q8" });
let batches = 0;
try {
while (true) {
  if (batches >= 40) { postMessage("recycle"); break; } // a fresh worker every ~1,300 movies keeps memory small
  const j = await (await fetch(O + "/job")).json();
  if (j.done) { postMessage("done"); break; }
  if (j.wait) { await new Promise((r) => setTimeout(r, 1000)); continue; }
  const out = (await ex(j.texts, { pooling: "mean", normalize: true })).tolist();
  const bytes = new Int8Array(out.length * ${VIBE_DIM});
  out.forEach((v, i) => v.forEach((x, k) => { bytes[i * ${VIBE_DIM} + k] = Math.max(-127, Math.min(127, Math.round(x * 127))); }));
  await fetch(O + "/result?start=" + j.start, { method: "POST", body: bytes });
  batches++;
}
} catch (e) { postMessage("error:" + e); }\`;
const url = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
function spawn() {
  const w = new Worker(url, { type: "module" });
  const again = (why) => { w.terminate(); fetch("/log?msg=" + encodeURIComponent(why)); setTimeout(spawn, 1500); };
  w.onmessage = (e) => { if (e.data === "recycle") again("recycled"); else if (String(e.data).startsWith("error")) again(String(e.data)); };
  w.onerror = (e) => again("worker error " + (e.message || ""));
}
for (let i = 0; i < N; i++) spawn();
</script>`;

let browser;
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x");
  if (u.pathname === "/") { res.setHeader("content-type", "text/html"); return res.end(page); }
  if (u.pathname === "/log") { console.log("worker:", u.searchParams.get("msg")); res.end("ok"); return; }
  if (u.pathname === "/job") {
    // A batch nobody answered in 3 minutes goes back in the line.
    for (const [s, t] of inflight) if (Date.now() - t > 180000) { inflight.delete(s); queue.unshift(s); }
    if (!queue.length) { res.setHeader("content-type", "application/json"); return res.end(JSON.stringify(inflight.size ? { wait: true } : { done: true })); }
    const start = queue.shift();
    inflight.set(start, Date.now());
    res.setHeader("content-type", "application/json");
    return res.end(JSON.stringify({ start, texts: texts.slice(start, start + BATCH) }));
  }
  if (u.pathname === "/result" && req.method === "POST") {
    const start = Number(u.searchParams.get("start"));
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => {
      const body = Buffer.concat(chunks);
      if (inflight.delete(start)) {
        body.copy(vectors, start * VIBE_DIM);
        doneStarts.add(start);
        if (++sinceSave >= 20) save();
        received += body.length / VIBE_DIM;
        if (Math.floor(received / 1000) !== Math.floor((received - body.length / VIBE_DIM) / 1000)) {
          const secs = (Date.now() - started) / 1000;
          console.log(`${Math.floor(received)}/${movies.length} (${Math.round(secs)}s, about ${Math.round((movies.length - received) / (received / secs) / 60)} min left)`);
        }
      }
      res.end("ok");
      if (!queue.length && !inflight.size) finish();
    });
    return;
  }
  res.statusCode = 404;
  res.end();
});

function finish() {
  fs.mkdirSync(outDir, { recursive: true });
  const short = (s) => { const first = s.split(/(?<=[.!?])\s/)[0]; return (first.length > 140 ? first.slice(0, 139) + "…" : first).trim(); };
  // [id, title, year, poster, rating, genre ids, short overview]
  fs.writeFileSync(path.join(outDir, "movies.json"), JSON.stringify(movies.map((m) => [m.id, m.title, Number(m.release_date.slice(0, 4)) || 0, m.poster_path, Math.round(m.vote_average * 10) / 10, m.genre_ids, short(m.overview)])));
  fs.writeFileSync(path.join(outDir, "vectors.bin"), vectors);
  fs.writeFileSync(path.join(outDir, "meta.json"), JSON.stringify({ count: movies.length, dim: VIBE_DIM, model: VIBE_MODEL, builtAt: new Date().toISOString(), source: "TMDB" }));
  console.log(`done: ${movies.length} movies in ${Math.round((Date.now() - started) / 60000)} min`);
  browser?.kill();
  server.close();
  process.exit(0);
}

server.listen(0, "127.0.0.1", () => {
  const port = server.address().port;
  browser = spawn(EDGE, ["--headless=new", "--no-sandbox", "--disable-gpu", "--user-data-dir=/tmp/vibe-build-profile", `http://127.0.0.1:${port}/`], { stdio: "ignore" });
  console.log(`started ${WORKERS} workers`);
});
