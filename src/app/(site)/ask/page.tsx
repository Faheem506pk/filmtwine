"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import MovieCard from "@/components/MovieCard";
import HelpMeChooseButton from "@/components/HelpMeChooseButton";
import { cached } from "@/lib/cache";
import { vibeSearch } from "@/lib/vibe";
import { useLibrary } from "@/lib/stores";
import { toSummary, type Movie } from "@/lib/types";

interface Pick { movie: Movie; reason: string }
interface Answer { reply: string; picks: Pick[]; followUps: string[]; intent?: Record<string, unknown> }
interface Entry { question: string; answer?: Answer; error?: string }

const STARTERS = ["A cozy movie for a rainy night", "Mind-bending sci-fi like Inception", "Something short and funny for the family", "A tense thriller with a twist ending"];

export default function AskPage() {
  const [text, setText] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [busy, setBusy] = useState(false);
  const [personal, setPersonal] = useState(true);
  const [status, setStatus] = useState("");
  const busyRef = useRef(false);
  // Selectors must return stable values, otherwise zustand re-renders forever. Combine outside the selector.
  const favorites = useLibrary((s) => s.favorites);
  const watchlist = useLibrary((s) => s.watchlist);
  const saved = useMemo(() => [...favorites, ...watchlist], [favorites, watchlist]);
  // Movies already seen or hidden are never suggested again.
  const watched = useLibrary((s) => s.watched);
  const hidden = useLibrary((s) => s.hidden);
  const skipIds = useMemo(() => [...new Set([...favorites, ...watchlist, ...watched, ...hidden].map((m) => m.id))], [favorites, watchlist, watched, hidden]);
  const endRef = useRef<HTMLDivElement>(null);

  const ask = async (question: string) => {
    const q = question.trim();
    if (q.length < 2 || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setText("");
    const index = entries.length;
    setEntries((e) => [...e, { question: q }]);

    const shown = entries.flatMap((e) => e.answer?.picks.map((p) => p.movie.id) ?? []);
    try {
      const lastIntent = [...entries].reverse().find((e) => e.answer?.intent)?.answer?.intent;
      const body = {
        message: q,
        intent: lastIntent,
        taste: personal ? saved.slice(0, 3).map((m) => ({ id: m.id, title: m.title })) : [],
        exclude: [...skipIds, ...shown],
      };
      // The same question with the same saved movies gets the saved answer for 6 hours, with no request at all.
      const key = `ask:${q.toLowerCase()}|${lastIntent ? JSON.stringify(lastIntent).length : 0}|${body.taste.map((t) => t.id).join(",")}|${body.exclude.length}`;
      const { data } = await cached<Answer>(
        key,
        async () => {
          const res = await fetch("/api/suggest", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
          const json = await res.json();
          if (!res.ok) throw new Error(json.error || "Something went wrong.");
          return json as Answer;
        },
        { ttl: 6 * 60 * 60 * 1000 }
      );
      setEntries((all) => all.map((e, i) => (i === index ? { ...e, answer: data as Answer } : e)));
    } catch (err) {
      setEntries((all) => all.map((e, i) => (i === index ? { ...e, error: err instanceof Error ? err.message : "Something went wrong." } : e)));
    } finally {
      busyRef.current = false;
      setBusy(false);
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 50);
    }
  };

  // Vibe search runs a small model on this device. The question is never sent anywhere.
  const vibe = async (question: string) => {
    const q = question.trim();
    if (q.length < 3 || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setText("");
    const index = entries.length;
    setEntries((e) => [...e, { question: q }]);
    const shown = entries.flatMap((e) => e.answer?.picks.map((p) => p.movie.id) ?? []);
    try {
      const matches = await vibeSearch(q, [...skipIds, ...shown], setStatus);
      const answer: Answer = {
        reply: "Here are movies that match the feel of what you wrote. The matching ran on your device.",
        picks: matches.map((m) => ({ movie: m.movie, reason: `${Math.round(Math.max(0, m.score) * 100)}% match. ${m.movie.overview.split(/(?<=[.!?])\s/)[0].slice(0, 110)}` })),
        followUps: [],
      };
      setEntries((all) => all.map((e, i) => (i === index ? { ...e, answer } : e)));
    } catch {
      setEntries((all) => all.map((e, i) => (i === index ? { ...e, error: "Vibe search could not start. It needs an internet connection the first time. Please try again." } : e)));
    } finally {
      busyRef.current = false;
      setBusy(false);
      setStatus("");
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-24 sm:px-6 md:pt-28">
      <header className="mb-8">
        <p className="mb-2 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground"><Sparkles className="h-4 w-4" /> Filmtwine</p>
        <h1 className="text-3xl font-bold md:text-4xl">What do you feel like watching?</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">Describe a mood, a favorite film or a type of story. Filmtwine picks movies for you and tells you why.</p>
      </header>

      <form onSubmit={(e) => { e.preventDefault(); ask(text); }} className="mb-3 space-y-3">
        <label htmlFor="ask" className="sr-only">Describe what you want to watch</label>
        <textarea
          id="ask"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(text); } }}
          maxLength={500}
          rows={3}
          placeholder="For example: slow, clever sci-fi like Arrival, nothing too violent"
          className="w-full resize-none rounded-lg border border-input bg-background p-3 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex min-h-11 items-center gap-2 text-sm text-muted-foreground">
            <input type="checkbox" checked={personal} onChange={(e) => setPersonal(e.target.checked)} className="h-4 w-4" />
            Use my watchlist and favorites{saved.length ? ` (${saved.length})` : ""}
          </label>
          <div className="flex flex-wrap gap-2">
            <HelpMeChooseButton />
            <Button type="button" size="lg" variant="outline" disabled={busy || text.trim().length < 3} onClick={() => void vibe(text)} title="Matches the feel of your words using a small model that runs on your device">
              Match my vibe
            </Button>
            <Button type="submit" size="lg" disabled={busy || text.trim().length < 2} className="gap-2">
              <Sparkles className="h-4 w-4" /> {busy ? "Thinking..." : "Suggest movies"}
            </Button>
          </div>
        </div>
      </form>

      {entries.length === 0 && (
        <div className="mb-10 flex flex-wrap gap-2" aria-label="Ideas to try">
          {STARTERS.map((s) => <button key={s} type="button" onClick={() => ask(s)} disabled={busy} className="min-h-10 rounded-full border px-4 text-sm hover:bg-muted">{s}</button>)}
        </div>
      )}

      {status && <p role="status" className="mb-4 rounded-lg border bg-muted/40 p-3 text-sm">{status}</p>}

      <div className="mt-8 space-y-12" aria-live="polite">
        {entries.map((e, i) => (
          <section key={i} aria-label={`Answer to: ${e.question}`}>
            <p className="mb-3 rounded-lg bg-muted/50 px-4 py-2 text-sm"><span className="text-muted-foreground">You asked: </span>{e.question}</p>
            {!e.answer && !e.error && <div className="shimmer h-24 rounded-lg bg-muted/50" aria-busy="true" />}
            {e.error && <p className="rounded-lg border border-destructive/40 p-4 text-sm">{e.error}</p>}
            {e.answer && (
              <>
                <p className="mb-5 max-w-3xl text-lg">{e.answer.reply}</p>
                {e.answer.reply.startsWith("I did not catch") && <button type="button" onClick={() => void vibe(e.question)} disabled={busy} className="mb-5 min-h-10 rounded-full border px-4 text-sm hover:bg-muted">Try vibe search instead</button>}
                {e.answer.picks.length > 0 ? (
                  <ul className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-4 md:grid-cols-4 md:gap-x-6 xl:grid-cols-5">
                    {e.answer.picks.map((p) => (
                      <li key={p.movie.id} className="flex flex-col gap-2">
                        <MovieCard movie={toSummary(p.movie)} />
                        <p className="text-sm text-muted-foreground">{p.reason}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground">No matching movies this time. Try describing it a different way.</p>
                )}
                {i === entries.length - 1 && e.answer.followUps.length > 0 && (
                  <div className="mt-6 flex flex-wrap gap-2">
                    {e.answer.followUps.map((f) => <button key={f} type="button" onClick={() => ask(f)} disabled={busy} className="min-h-10 rounded-full border px-4 text-sm hover:bg-muted">{f}</button>)}
                  </div>
                )}
              </>
            )}
          </section>
        ))}
        <div ref={endRef} />
      </div>

      <p className="mt-12 text-xs text-muted-foreground">Filmtwine matches your words to genres, moods, years and similar films in the movie database. &quot;Match my vibe&quot; runs a small free model on your device, so your words stay with you. Your saved movies stay on your device and are only used to find similar films. <Link href="/movies" className="underline">Browse all movies</Link></p>
    </div>
  );
}
