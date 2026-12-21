"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, RotateCcw, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import Poster from "@/components/Poster";
import { cached, DAY } from "@/lib/cache";
import { buildPredicates, nextQuestion, ranking, weights, type Answer, type Predicate, type Row, type Step } from "@/lib/genie";
import { movieHref } from "@/lib/slug";

const ANSWERS: { value: Answer; label: string }[] = [
  { value: "yes", label: "Yes" }, { value: "probably", label: "Probably" }, { value: "unknown", label: "Don't know" },
  { value: "probably-not", label: "Probably not" }, { value: "no", label: "No" },
];

type Phase = "loading" | "unavailable" | "intro" | "asking" | "guess" | "won" | "gaveup";

export default function GeniePage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [phase, setPhase] = useState<Phase>("loading");
  const [steps, setSteps] = useState<Step[]>([]);
  const [rejected, setRejected] = useState<Set<number>>(new Set());
  const [question, setQuestion] = useState<Predicate | null>(null);
  const [lastGuessAt, setLastGuessAt] = useState(0);
  const loaded = useRef(false);

  useEffect(() => {
    if (loaded.current) return;
    loaded.current = true;
    (async () => {
      try {
        const meta = await fetch("/vibe/meta.json", { cache: "no-cache" });
        if (!meta.ok) return setPhase("unavailable");
        const { builtAt } = await meta.json();
        const { data } = await cached<Row[]>(`genie:movies:${builtAt}`, async () => {
          const res = await fetch("/vibe/movies.json");
          if (!res.ok) throw new Error("movies failed");
          return res.json();
        }, { ttl: 30 * DAY });
        setRows(data);
        setPhase("intro");
      } catch {
        setPhase("unavailable");
      }
    })();
  }, []);

  const preds = useMemo(() => (rows.length ? buildPredicates(rows) : []), [rows]);
  const w = useMemo(() => (rows.length ? weights(rows, steps, rejected) : new Float64Array(0)), [rows, steps, rejected]);
  const top = useMemo(() => (rows.length ? ranking(rows, w, 8) : []), [rows, w]);

  const decide = (nextSteps: Step[], nextRejected: Set<number>) => {
    const nw = weights(rows, nextSteps, nextRejected);
    const best = ranking(rows, nw, 1)[0];
    const asked = nextSteps.length;
    // Guess once one film clearly leads, or after enough questions. Then keep asking a few more before guessing again.
    const ready = asked >= 6 && asked - lastGuessAt >= 3 && (best.share >= 0.45 || asked >= 16);
    if (asked >= 30) return setPhase("gaveup");
    if (ready) return setPhase("guess");
    const q = nextQuestion(preds, nw, new Set(nextSteps.map((s) => s.predicate.id)));
    if (!q) return setPhase("gaveup");
    setQuestion(q);
    setPhase("asking");
  };

  const start = () => { setSteps([]); setRejected(new Set()); setLastGuessAt(0); decide([], new Set()); };
  const answer = (a: Answer) => {
    if (!question) return;
    const next = [...steps, { predicate: question, answer: a }];
    setSteps(next);
    decide(next, rejected);
  };
  const back = () => {
    const prev = steps.slice(0, -1);
    setSteps(prev);
    const q = steps[steps.length - 1]?.predicate;
    if (q) { setQuestion(q); setPhase("asking"); }
  };
  const wrong = () => {
    const best = top[0].row[0];
    const next = new Set(rejected).add(best);
    setRejected(next);
    setLastGuessAt(steps.length);
    if (next.size >= 3) return setPhase("gaveup");
    decide(steps, next);
  };

  const guess = top[0];
  const shell = "mx-auto max-w-2xl px-4 pb-16 pt-24 sm:px-6 md:pt-28";

  return (
    <div className={shell}>
      <div className="overflow-hidden rounded-3xl border bg-gradient-to-br from-[#1b1530] via-[#2a1b4d] to-[#3b2478] p-6 text-white sm:p-10">
        <p className="mb-2 inline-flex items-center gap-2 text-sm font-medium text-violet-200"><Wand2 className="h-4 w-4" /> Movie Genie</p>

        {phase === "loading" && <p className="py-10 text-lg">The genie is waking up...</p>}

        {phase === "unavailable" && (
          <div className="py-6"><h1 className="text-2xl font-bold">The genie is still asleep</h1><p className="mt-2 text-white/75">The movie list it needs is not ready yet. Please try again later.</p></div>
        )}

        {phase === "intro" && (
          <div>
            <h1 className="text-3xl font-bold sm:text-4xl">Think of a movie. I will guess it.</h1>
            <p className="mt-3 text-white/75">Pick any film, famous or not, and keep it in your mind. I will ask a few questions. Answer honestly, and if you are unsure, say so.</p>
            <Button size="lg" onClick={start} className="mt-8 h-12 bg-white px-8 text-base text-black hover:bg-white/90">I have one in mind</Button>
            <p className="mt-4 text-sm text-white/50">I know about {rows.length.toLocaleString()} movies.</p>
          </div>
        )}

        {phase === "asking" && question && (
          <div aria-live="polite">
            <p className="text-sm text-white/60">Question {steps.length + 1}</p>
            <h1 className="mt-2 min-h-[5.5rem] text-2xl font-bold leading-snug sm:text-3xl">{question.question}</h1>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
              {ANSWERS.map((a) => (
                <button key={a.value} type="button" onClick={() => answer(a.value)} className={`min-h-12 rounded-full border border-white/25 px-3 text-sm font-medium hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${a.value === "yes" ? "col-span-2 bg-white text-black hover:bg-white/90 sm:col-span-1" : ""}`}>{a.label}</button>
              ))}
            </div>
            <div className="mt-6 flex items-center justify-between text-sm text-white/60">
              <button type="button" onClick={back} disabled={!steps.length} className="inline-flex items-center gap-1 disabled:opacity-40"><ArrowLeft className="h-4 w-4" /> Back</button>
              <button type="button" onClick={() => setPhase("intro")} className="inline-flex items-center gap-1"><RotateCcw className="h-4 w-4" /> Start over</button>
            </div>
          </div>
        )}

        {phase === "guess" && guess && (
          <div aria-live="polite">
            <h1 className="text-2xl font-bold sm:text-3xl">Is it this one?</h1>
            <div className="mt-6 flex gap-5">
              <div className="relative aspect-[2/3] w-32 flex-shrink-0 overflow-hidden rounded-xl bg-white/10 sm:w-40"><Poster path={guess.row[3]} alt={guess.row[1]} sizes="160px" priority /></div>
              <div className="min-w-0"><p className="text-2xl font-bold">{guess.row[1]}</p><p className="mt-1 text-white/70">{guess.row[2] || ""}{guess.row[4] ? ` · rated ${guess.row[4]}` : ""}</p><p className="mt-3 text-sm text-white/70">{guess.row[6]}</p></div>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" onClick={() => setPhase("won")} className="h-12 bg-white px-8 text-base text-black hover:bg-white/90">Yes, that is it!</Button>
              <Button size="lg" variant="outline" onClick={wrong} className="h-12 border-white/30 bg-transparent px-8 text-base text-white hover:bg-white/10 hover:text-white">No, keep guessing</Button>
            </div>
          </div>
        )}

        {phase === "won" && guess && (
          <div>
            <h1 className="text-3xl font-bold">I knew it!</h1>
            <p className="mt-2 text-white/75">It took me {steps.length} question{steps.length === 1 ? "" : "s"} to find <strong>{guess.row[1]}</strong>.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-12 bg-white px-8 text-base text-black hover:bg-white/90"><Link href={movieHref({ id: guess.row[0], title: guess.row[1] })}>See {guess.row[1]}</Link></Button>
              <Button size="lg" variant="outline" onClick={() => setPhase("intro")} className="h-12 border-white/30 bg-transparent px-8 text-base text-white hover:bg-white/10 hover:text-white">Play again</Button>
            </div>
          </div>
        )}

        {phase === "gaveup" && (
          <div>
            <h1 className="text-3xl font-bold">You beat me this time.</h1>
            <p className="mt-2 text-white/75">I could not find it. These are the closest films I know:</p>
            <ul className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {top.slice(0, 6).map((t) => <li key={t.row[0]}><Link href={movieHref({ id: t.row[0], title: t.row[1] })} className="block rounded-lg bg-white/10 p-3 text-sm hover:bg-white/20"><span className="font-medium">{t.row[1]}</span><span className="block text-white/60">{t.row[2] || ""}</span></Link></li>)}
            </ul>
            <Button size="lg" variant="outline" onClick={() => setPhase("intro")} className="mt-8 h-12 border-white/30 bg-transparent px-8 text-base text-white hover:bg-white/10 hover:text-white">Try again</Button>
          </div>
        )}
      </div>
      <p className="mt-6 text-center text-sm text-muted-foreground">Looking for something to watch instead? <Link href="/ask" className="underline">Get suggestions</Link></p>
    </div>
  );
}
