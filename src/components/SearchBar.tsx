"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cacheSuggestions, getCachedSuggestions } from "@/lib/suggest-cache";
import { yearOf } from "@/lib/format";
import type { MovieSummary } from "@/lib/types";

export default function SearchBar({ onClose }: { onClose?: () => void }) {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<MovieSummary[]>([]);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => input.current?.focus(), []);

  useEffect(() => {
    const q = query.trim().toLowerCase();
    setActive(-1);
    if (q.length < 2) {
      setItems([]);
      setFailed(false);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      // IndexedDB first, so a repeated search is instant and never touches the network.
      const cached = await getCachedSuggestions(q);
      if (cancelled) return;
      if (cached) {
        setItems(cached);
        setFailed(false);
        return;
      }
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
        if (!res.ok) throw new Error("search failed");
        const data = (await res.json()) as { results: MovieSummary[] };
        if (cancelled) return;
        setItems(data.results);
        setFailed(false);
        cacheSuggestions(q, data.results);
      } catch {
        if (!cancelled) setFailed(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const go = (path: string) => {
    router.push(path);
    onClose?.();
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (active >= 0 && items[active]) return go(`/movie/${items[active].id}`);
    if (query.trim()) go(`/movies?q=${encodeURIComponent(query.trim())}`);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" && items.length) {
      e.preventDefault();
      setActive((a) => (a + 1) % items.length);
    } else if (e.key === "ArrowUp" && items.length) {
      e.preventDefault();
      setActive((a) => (a <= 0 ? items.length - 1 : a - 1));
    } else if (e.key === "Escape") {
      onClose?.();
    }
  };

  const open = items.length > 0 || failed || (loading && query.trim().length >= 2);

  return (
    <div className="relative">
      <form onSubmit={submit} role="search" className="flex w-full items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={input}
            type="search"
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
            placeholder="Search for movies..."
            autoComplete="off"
            className="h-12 border-0 bg-muted/50 pl-10 pr-4 text-base focus-visible:ring-1"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
          />
        </div>
        <Button type="submit" className="h-12 px-5">Search</Button>
        {onClose && (
          <Button type="button" variant="ghost" size="icon" className="h-12 w-12" onClick={onClose} aria-label="Close search">
            <X className="h-5 w-5" />
          </Button>
        )}
      </form>

      {open && (
        <ul id={listId} role="listbox" aria-label="Movie suggestions" className="absolute inset-x-0 top-full z-50 mt-2 max-h-[60vh] overflow-y-auto rounded-lg border bg-background p-1 shadow-xl">
          {loading && items.length === 0 && <li className="px-3 py-3 text-sm text-muted-foreground">Searching…</li>}
          {failed && items.length === 0 && <li className="px-3 py-3 text-sm text-muted-foreground">Suggestions are unavailable. Press Enter to search anyway.</li>}
          {items.map((m, i) => (
            <li key={m.id} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
              <button type="button" onMouseEnter={() => setActive(i)} onClick={() => go(`/movie/${m.id}`)} className={`flex w-full items-center gap-3 rounded-md px-2 py-2 text-left ${i === active ? "bg-muted" : "hover:bg-muted/60"}`}>
                <span className="relative h-14 w-10 flex-shrink-0 overflow-hidden rounded bg-muted">
                  <Image src={m.poster_path || "/placeholder.svg"} alt="" fill sizes="40px" className="object-cover" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{m.title}</span>
                  <span className="block text-xs text-muted-foreground">{yearOf(m.release_date) || "Year unknown"}{m.vote_average > 0 ? ` · ★ ${m.vote_average.toFixed(1)}` : ""}</span>
                </span>
              </button>
            </li>
          ))}
          {items.length > 0 && (
            <li>
              <button type="button" onClick={() => go(`/movies?q=${encodeURIComponent(query.trim())}`)} className="w-full rounded-md px-3 py-2 text-left text-sm text-muted-foreground hover:bg-muted/60">
                See all results for “{query.trim()}”
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
