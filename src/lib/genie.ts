// The movie genie: it asks yes or no questions and narrows down the movie someone is thinking of.
// Every movie has a weight. Famous films start with more weight, and each answer shrinks the weight of films that
// do not fit it. The best next question is the one that splits the remaining weight closest to half and half.
import { GENRES } from "./genres";

export type Row = [number, string, number, string, number, number[], string]; // id, title, year, poster, rating, genres, overview
export type Answer = "yes" | "probably" | "unknown" | "probably-not" | "no";

export interface Predicate { id: string; question: string; test: Uint8Array }

const STOP = new Set(("about after again against also because before being between both could down during each from have having here into just more most other over same should some such than that their them then there these they this those through under until very were what when where which while will with would your after another around become becomes becoming began begin first found hers himself herself itself make makes many must never only once once onto other ourselves really since still takes their theirs through toward while whose without years year life world new old two three one").split(" "));

const genreWording: Record<string, string> = {
  Animation: "an animated movie", "Science Fiction": "a science fiction movie", Documentary: "a documentary", Music: "a movie about music", History: "a historical movie", War: "a war movie",
};

export function buildPredicates(rows: Row[]): Predicate[] {
  const n = rows.length;
  const make = (id: string, question: string, f: (r: Row, rank: number) => boolean): Predicate => {
    const test = new Uint8Array(n);
    for (let i = 0; i < n; i++) test[i] = f(rows[i], i) ? 1 : 0;
    return { id, question, test };
  };
  const list: Predicate[] = [];

  for (const g of GENRES) list.push(make(`g${g.id}`, `Is it ${genreWording[g.name] ?? `a ${g.name.toLowerCase()} movie`}?`, (r) => r[5].includes(g.id)));
  for (const y of [1970, 1980, 1990, 2000, 2005, 2010, 2015, 2020]) list.push(make(`y${y}`, `Was it released before ${y}?`, (r) => r[2] > 0 && r[2] < y));
  list.push(make("y2023", "Was it released in the last few years (2023 or later)?", (r) => r[2] >= 2023));
  for (const v of [6.5, 7, 7.5, 8]) list.push(make(`r${v}`, `Do viewers rate it ${v} out of 10 or higher?`, (r) => r[4] >= v));
  // Rows are sorted by votes, so the position is a fair measure of how famous a film is.
  list.push(make("f300", "Is it one of the most famous movies of all time?", (_r, i) => i < 300));
  list.push(make("f1500", "Is it a well-known movie that most people have heard of?", (_r, i) => i < 1500));
  list.push(make("f6000", "Is it a fairly popular movie, not a hidden gem?", (_r, i) => i < 6000));
  list.push(make("tThe", 'Does the title start with "The"?', (r) => /^the\s/i.test(r[1])));
  list.push(make("tSeries", "Does the title have a number or a colon in it, like a sequel or a series?", (r) => /[:\d]/.test(r[1])));
  list.push(make("tOne", "Is the title a single word?", (r) => !/\s/.test(r[1].trim())));
  list.push(make("tLong", "Is the title four words or longer?", (r) => r[1].trim().split(/\s+/).length >= 4));

  // Words from the plot summaries that split the films well.
  const df = new Map<string, number>();
  for (const r of rows) for (const w of new Set(r[6].toLowerCase().match(/[a-z]{4,}/g) ?? [])) if (!STOP.has(w)) df.set(w, (df.get(w) ?? 0) + 1);
  const words = [...df.entries()].filter(([, c]) => c >= n * 0.008 && c <= n * 0.2).sort((a, b) => b[1] - a[1]).slice(0, 90).map(([w]) => w);
  for (const w of words) list.push(make(`w${w}`, `Does the story involve "${w}"?`, (r) => new RegExp(`\\b${w}`, "i").test(r[6])));
  return list;
}

const FACTOR: Record<Answer, [number, number]> = {
  // [weight kept when the film fits the question, weight kept when it does not]. Never close to 0, because players sometimes answer wrongly. A wrong answer then costs the right film some weight but does not rule it out.
  yes: [1, 0.1], probably: [1, 0.4], unknown: [1, 1], "probably-not": [0.4, 1], no: [0.1, 1],
};

export interface Step { predicate: Predicate; answer: Answer }

export function weights(rows: Row[], steps: Step[], rejected: Set<number>): Float64Array {
  const w = new Float64Array(rows.length);
  for (let i = 0; i < rows.length; i++) {
    let x = 1 / Math.pow(i + 250, 0.85); // famous films are likelier to be the one in mind
    for (const s of steps) x *= FACTOR[s.answer][s.predicate.test[i] ? 0 : 1];
    w[i] = rejected.has(rows[i][0]) ? 0 : x;
  }
  return w;
}

export function nextQuestion(preds: Predicate[], w: Float64Array, asked: Set<string>): Predicate | null {
  let total = 0;
  for (let i = 0; i < w.length; i++) total += w[i];
  if (total <= 0) return null;
  const scored: { p: Predicate; gap: number }[] = [];
  for (const p of preds) {
    if (asked.has(p.id)) continue;
    let yes = 0;
    for (let i = 0; i < w.length; i++) if (p.test[i]) yes += w[i];
    scored.push({ p, gap: Math.abs(yes / total - 0.5) });
  }
  scored.sort((a, b) => a.gap - b.gap);
  const top = scored.slice(0, 3); // a little variety, so a game never repeats exactly
  return top.length ? top[Math.floor(Math.random() * top.length)].p : null;
}

export function ranking(rows: Row[], w: Float64Array, count = 8) {
  let total = 0;
  for (let i = 0; i < w.length; i++) total += w[i];
  const order = Array.from(w.keys()).sort((a, b) => w[b] - w[a]).slice(0, count);
  return order.map((i) => ({ row: rows[i], share: total ? w[i] / total : 0 }));
}
