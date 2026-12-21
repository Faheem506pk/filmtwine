"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Wand2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cached } from "@/lib/cache";
import { GENRES } from "@/lib/genres";
import { ERA_OPTIONS, LENGTH_OPTIONS, MOOD_OPTIONS, PICKER_LANGUAGES, RATING_OPTIONS, WHO_OPTIONS, type PickerChoices } from "@/lib/picker-options";
import { useLibrary, useUi } from "@/lib/stores";
import { toSummary, type Movie } from "@/lib/types";
import MovieCard from "./MovieCard";

// A guided pop-up instead of a chat: pick from lists of options, press the button, get movies.
function Group({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-semibold">{title}{hint && <span className="ml-2 font-normal text-muted-foreground">{hint}</span>}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cn("min-h-10 rounded-full border px-4 text-sm transition-colors", on ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}>
      {children}
    </button>
  );
}

interface Pick { movie: Movie; reason: string }

export default function MoviePicker() {
  const { pickerOpen, setPickerOpen } = useUi();
  const pathname = usePathname();
  const favorites = useLibrary((s) => s.favorites);
  const watchlist = useLibrary((s) => s.watchlist);
  const watched = useLibrary((s) => s.watched);
  const hidden = useLibrary((s) => s.hidden);
  // Everything the person saved, watched or hid is left out of the suggestions.
  const saved = useMemo(() => [...new Set([...favorites, ...watchlist, ...watched, ...hidden].map((m) => m.id))], [favorites, watchlist, watched, hidden]);

  const [c, setC] = useState<PickerChoices>({ genres: [] });
  const [picks, setPicks] = useState<Pick[] | null>(null);
  const [reply, setReply] = useState("");
  const [shown, setShown] = useState<number[]>([]);
  const [page, setPage] = useState(0);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);

  useEffect(() => setPickerOpen(false), [pathname, setPickerOpen]);

  const pickOne = (k: keyof Omit<PickerChoices, "genres">, v: string) => setC((p) => ({ ...p, [k]: p[k] === v ? undefined : v }));
  const toggleGenre = (id: number) => setC((p) => ({ ...p, genres: p.genres.includes(id) ? p.genres.filter((g) => g !== id) : p.genres.length < 2 ? [...p.genres, id] : p.genres }));
  const chosen = (c.mood ? 1 : 0) + (c.who ? 1 : 0) + c.genres.length + (c.era ? 1 : 0) + (c.length ? 1 : 0) + (c.rating ? 1 : 0) + (c.lang ? 1 : 0);

  const search = async (more: boolean) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    const nextPage = more ? page + 1 : 0;
    const exclude = [...new Set([...saved, ...(more ? shown : [])])].slice(0, 4000);
    const body = { ...c, genres: c.genres.join(","), exclude, page: nextPage };
    try {
      // The same choices, page and exclusions give the same answer for 6 hours without a request.
      const key = `pick:${JSON.stringify({ ...c, nextPage, n: exclude.length })}`;
      const { data } = await cached<{ reply: string; picks: Pick[]; page: number }>(key, async () => {
        const res = await fetch("/api/pick", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Something went wrong.");
        return json;
      }, { ttl: 6 * 60 * 60 * 1000 });
      // "Show me more" adds to the list; the first search starts it fresh.
      setPicks((old) => (more && old ? [...old, ...data.picks] : data.picks));
      setReply(data.reply);
      setPage(data.page);
      setDone(more && data.picks.length === 0);
      setShown((s) => (more ? [...s, ...data.picks.map((p) => p.movie.id)] : data.picks.map((p) => p.movie.id)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  return (
    <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
      <DialogContent className="flex max-h-[92dvh] w-[calc(100vw-1rem)] max-w-3xl flex-col gap-0 overflow-hidden p-0">
        <div className="border-b px-5 py-4 sm:px-6">
          <DialogTitle className="flex items-center gap-2 text-xl"><Wand2 className="h-5 w-5" /> Help me choose</DialogTitle>
          <DialogDescription>{picks ? reply : "Pick anything that fits. Skip what you do not care about."}</DialogDescription>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {picks ? (
            picks.length === 0 ? <p className="py-10 text-center text-muted-foreground">No movies match all of that. Try removing one option.</p> : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {picks.map((p) => (
                  <li key={p.movie.id} className="flex flex-col gap-1.5">
                    <MovieCard movie={toSummary(p.movie)} sizes="(min-width: 768px) 20vw, 45vw" />
                    <p className="text-xs text-muted-foreground">{p.reason}</p>
                    <div className="flex gap-1.5">
                      <button type="button" onClick={() => { useLibrary.getState().toggleWatched(toSummary(p.movie)); setPicks((all) => all?.filter((x) => x.movie.id !== p.movie.id) ?? null); }} className="min-h-8 rounded-full border px-3 text-xs hover:bg-muted">Seen it</button>
                      <button type="button" onClick={() => { useLibrary.getState().toggleHidden(toSummary(p.movie)); setPicks((all) => all?.filter((x) => x.movie.id !== p.movie.id) ?? null); }} className="min-h-8 rounded-full border px-3 text-xs hover:bg-muted">Not for me</button>
                    </div>
                  </li>
                ))}
              </ul>
            )
          ) : (
            <div className="space-y-6">
              <Group title="What mood are you in?">{MOOD_OPTIONS.map((o) => <Chip key={o.value} on={c.mood === o.value} onClick={() => pickOne("mood", o.value)}>{o.label}</Chip>)}</Group>
              <Group title="Who is watching?">{WHO_OPTIONS.map((o) => <Chip key={o.value} on={c.who === o.value} onClick={() => pickOne("who", o.value)}>{o.label}</Chip>)}</Group>
              <Group title="Genre" hint="pick up to two">{GENRES.map((g) => <Chip key={g.id} on={c.genres.includes(g.id)} onClick={() => toggleGenre(g.id)}>{g.name}</Chip>)}</Group>
              <Group title="Which era?">{ERA_OPTIONS.map((o) => <Chip key={o.value} on={c.era === o.value} onClick={() => pickOne("era", o.value)}>{o.label}</Chip>)}</Group>
              <Group title="How long?">{LENGTH_OPTIONS.map((o) => <Chip key={o.value} on={c.length === o.value} onClick={() => pickOne("length", o.value)}>{o.label}</Chip>)}</Group>
              <Group title="Minimum rating">{RATING_OPTIONS.map((o) => <Chip key={o.value} on={c.rating === o.value} onClick={() => pickOne("rating", o.value)}>{o.label}</Chip>)}</Group>
              <Group title="Language">{PICKER_LANGUAGES.map((o) => <Chip key={o.value} on={c.lang === o.value} onClick={() => pickOne("lang", o.value)}>{o.label}</Chip>)}</Group>
            </div>
          )}
          {error && <p role="alert" className="mt-4 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm">{error}</p>}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-background px-5 py-4 sm:px-6">
          {picks ? (
            <>
              <Button variant="ghost" onClick={() => { setPicks(null); setShown([]); setPage(0); setDone(false); }}>Change options</Button>
              <Button disabled={busy || done} onClick={() => void search(true)}>{busy ? "Finding..." : done ? "That is everything" : "Show me more"}</Button>
            </>
          ) : (
            <>
              <Button variant="ghost" disabled={!chosen} onClick={() => setC({ genres: [] })}>Reset{chosen ? ` (${chosen})` : ""}</Button>
              <Button size="lg" disabled={busy} onClick={() => void search(false)}>{busy ? "Finding movies..." : chosen ? "Show movies" : "Surprise me"}</Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
