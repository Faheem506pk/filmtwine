"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { toSummary, type Movie } from "@/lib/types";
import MovieCard from "./MovieCard";

interface Props {
  initial: Movie[];
  startPage: number;
  totalPages: number;
  /** The filters as an address query, for example "genre=35&sort=vote_average.desc". */
  query: string;
  emptyText: string;
}

// The first page arrives from the server (good for search engines). The following pages load as you scroll.
export default function InfiniteGrid({ initial, startPage, totalPages, query, emptyText }: Props) {
  const [movies, setMovies] = useState(initial);
  const [page, setPage] = useState(startPage);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const sentinel = useRef<HTMLDivElement>(null);
  const lock = useRef(false);
  const seen = useRef(new Set(initial.map((m) => m.id)));
  const done = page >= totalPages;

  const more = useCallback(async () => {
    if (lock.current || done) return;
    lock.current = true;
    setLoading(true);
    setError(false);
    try {
      const res = await fetch(`/api/browse?${query}${query ? "&" : ""}page=${page + 1}`);
      if (!res.ok) throw new Error("failed");
      const data = (await res.json()) as { results: Movie[]; page: number };
      const fresh = data.results.filter((m) => !seen.current.has(m.id));
      fresh.forEach((m) => seen.current.add(m.id));
      setMovies((all) => [...all, ...fresh]);
      setPage(data.page);
    } catch {
      setError(true);
    } finally {
      lock.current = false;
      setLoading(false);
    }
  }, [done, page, query]);

  useEffect(() => {
    const el = sentinel.current;
    if (!el || done || error) return;
    // Starts loading before the end is reached, so the list feels endless.
    const io = new IntersectionObserver((entries) => entries[0].isIntersecting && void more(), { rootMargin: "900px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [more, done, error, movies.length]);

  if (movies.length === 0) {
    return <div className="py-16 text-center"><h3 className="mb-2 text-xl font-medium">No movies found</h3><p className="text-muted-foreground">{emptyText}</p></div>;
  }

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 md:gap-6 xl:grid-cols-5 min-[1800px]:grid-cols-6 min-[2400px]:grid-cols-8">
        {movies.map((m, i) => <li key={m.id}><MovieCard movie={toSummary(m)} priority={i < 4} /></li>)}
        {loading && Array.from({ length: 6 }).map((_, i) => <li key={`s${i}`} aria-hidden="true"><div className="shimmer aspect-[2/3] rounded-lg bg-muted/50" /></li>)}
      </ul>
      <div ref={sentinel} className="h-px" />
      <div className="py-10 text-center text-sm text-muted-foreground" aria-live="polite">
        {error ? (
          <div className="space-y-3"><p>Could not load more movies.</p><Button variant="outline" onClick={() => void more()}>Try again</Button></div>
        ) : done ? (
          `That is all ${movies.length.toLocaleString()} movies for this search.`
        ) : loading ? (
          "Loading more..."
        ) : null}
      </div>
    </>
  );
}
