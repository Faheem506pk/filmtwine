"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GENRES, LANGUAGES, SORTS } from "@/lib/genres";

const selectClass = "h-11 w-full rounded-md border border-input bg-background px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring";

// All filters live in the URL, so a filtered list can be shared, bookmarked and reached with the back button.
export default function MovieFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState(params.get("q") ?? "");

  const genres = (params.get("genre") ?? "").split(",").filter(Boolean).map(Number);
  const year = params.get("year") ?? "";
  const rating = params.get("rating") ?? "";
  const lang = params.get("lang") ?? "";
  const sort = params.get("sort") ?? "popularity.desc";
  const activeCount = genres.length + (year ? 1 : 0) + (rating ? 1 : 0) + (lang ? 1 : 0) + (sort !== "popularity.desc" ? 1 : 0);

  useEffect(() => setQ(params.get("q") ?? ""), [params]);

  const update = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) (v ? next.set(k, v) : next.delete(k));
    next.delete("page");
    start(() => router.push(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
  };

  const toggleGenre = (id: number) => {
    const set = new Set(genres);
    set.has(id) ? set.delete(id) : set.add(id);
    update({ genre: [...set].join(",") || null });
  };

  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: thisYear + 1 - 1950 }, (_, i) => thisYear + 1 - i);

  return (
    <section aria-label="Search and filter movies" className="space-y-4">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          update({ q: q.trim() || null });
        }}
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" name="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search movies..." aria-label="Search movies" className="h-12 pl-10 pr-10 text-base" />
          {q && (
            <button type="button" aria-label="Clear search" onClick={() => { setQ(""); update({ q: null }); }} className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center text-muted-foreground hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <Button type="submit" className="h-12 px-5">Search</Button>
        <Button type="button" variant="outline" className="h-12 gap-2 lg:hidden" aria-expanded={open} aria-controls="filter-panel" onClick={() => setOpen(!open)}>
          <SlidersHorizontal className="h-4 w-4" /> Filters{activeCount ? ` (${activeCount})` : ""}
        </Button>
      </form>

      <div id="filter-panel" className={cn("space-y-5 rounded-lg border bg-muted/20 p-4", !open && "max-lg:hidden")}>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Genre <span className="font-normal text-muted-foreground">(pick one or more)</span></legend>
          <div className="flex flex-wrap gap-2">
            {GENRES.map((g) => {
              const on = genres.includes(g.id);
              return (
                <button key={g.id} type="button" aria-pressed={on} onClick={() => toggleGenre(g.id)} className={cn("min-h-9 rounded-full border px-3.5 text-sm transition-colors", on ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted")}>
                  {g.name}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="space-y-1.5 text-sm font-medium">
            Sort by
            <select className={selectClass} value={sort} onChange={(e) => update({ sort: e.target.value === "popularity.desc" ? null : e.target.value })}>
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </label>
          <label className="space-y-1.5 text-sm font-medium">
            Release year
            <select className={selectClass} value={year} onChange={(e) => update({ year: e.target.value || null })}>
              <option value="">Any year</option>
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </label>
          <label className="space-y-1.5 text-sm font-medium">
            Minimum rating
            <select className={selectClass} value={rating} onChange={(e) => update({ rating: e.target.value || null })}>
              <option value="">Any rating</option>
              {[5, 6, 7, 8].map((r) => <option key={r} value={r}>{r}+ stars</option>)}
            </select>
          </label>
          <label className="space-y-1.5 text-sm font-medium">
            Language
            <select className={selectClass} value={lang} onChange={(e) => update({ lang: e.target.value || null })}>
              <option value="">Any language</option>
              {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
            </select>
          </label>
        </div>

        {(activeCount > 0 || params.get("q")) && (
          <Button type="button" variant="ghost" size="sm" onClick={() => { setQ(""); start(() => router.push(pathname, { scroll: false })); }}>
            <X className="mr-1 h-4 w-4" /> Clear all filters
          </Button>
        )}
      </div>
      <p className="sr-only" role="status" aria-live="polite">{pending ? "Updating results" : ""}</p>
    </section>
  );
}
