import type { Metadata } from "next";
import { Suspense } from "react";
import MovieFilters from "@/components/MovieFilters";
import Pagination from "@/components/Pagination";
import JsonLd from "@/components/JsonLd";
import { genreName } from "@/lib/genres";
import InfiniteGrid from "@/components/InfiniteGrid";
import { filterQuery, parseFilters, type SP } from "@/lib/movie-filters";
import { getFilteredMovies, type FilterParams } from "@/lib/tmdb";
import { absoluteUrl } from "@/lib/site";
import { movieHref } from "@/lib/slug";

const titleFor = (f: FilterParams) => {
  if (f.q) return `Results for "${f.q}"`;
  if (f.genres.length) return `${f.genres.map((g) => genreName(g)).join(" & ")} Movies`;
  return "Explore Movies";
};

export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }): Promise<Metadata> {
  const f = parseFilters(await searchParams);
  const plainGenre = f.genres.length === 1 && !f.q && !f.year && !f.minRating && !f.language && f.sort === "popularity.desc" && f.page === 1;
  const plain = !f.q && !f.genres.length && !f.year && !f.minRating && !f.language && f.sort === "popularity.desc";
  const indexable = plain || plainGenre;
  const canonical = plainGenre ? `/movies?genre=${f.genres[0]}` : "/movies";
  return {
    title: titleFor(f),
    description: plainGenre
      ? `Browse popular ${genreName(f.genres[0])} movies. See ratings, trailers and cast, and save films to your watchlist.`
      : "Search and filter movies by genre, year, rating and language. Watch trailers and save films to your watchlist.",
    alternates: { canonical },
    // Endless filter combinations would only create duplicate pages, so only the plain list and single genres are indexed.
    robots: indexable ? { index: true, follow: true } : { index: false, follow: true },
  };
}

async function Results({ f }: { f: FilterParams }) {
  let data;
  try {
    data = await getFilteredMovies(f);
  } catch {
    return (
      <div className="py-16 text-center">
        <h2 className="mb-2 text-xl font-medium">Could not load movies</h2>
        <p className="text-muted-foreground">The movie database did not answer. Please try again in a moment.</p>
      </div>
    );
  }
  const qs = (p: number) => {
    const u = new URLSearchParams();
    if (f.q) u.set("q", f.q);
    if (f.genres.length) u.set("genre", f.genres.join(","));
    if (f.year) u.set("year", String(f.year));
    if (f.minRating) u.set("rating", String(f.minRating));
    if (f.language) u.set("lang", f.language);
    if (f.sort !== "popularity.desc") u.set("sort", f.sort);
    if (p > 1) u.set("page", String(p));
    return `/movies${u.size ? `?${u}` : ""}`;
  };
  const list = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: titleFor(f),
    itemListElement: data.results.slice(0, 20).map((m, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(movieHref(m)) })),
  };
  return (
    <>
      <JsonLd data={list} />
      <p className="mb-4 text-sm text-muted-foreground" aria-live="polite">
        {data.total_results.toLocaleString()} movies{f.q ? ` match your search` : ""}
      </p>
      <InfiniteGrid
        key={filterQuery(f)}
        initial={data.results}
        startPage={data.page}
        totalPages={Math.min(data.total_pages, 500)}
        query={filterQuery(f)}
        emptyText={f.q ? "No movies match this search. Try a different title or remove a filter." : "No movies match these filters. Try removing one."}
      />
      {/* Numbered links stay for browsers without JavaScript; everyone else just keeps scrolling. */}
      <noscript><Pagination page={data.page} totalPages={data.total_pages} hrefFor={qs} /></noscript>
    </>
  );
}

function Skeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 md:gap-6 xl:grid-cols-5 min-[1800px]:grid-cols-6 min-[2400px]:grid-cols-8" aria-busy="true" aria-label="Loading movies">
      {Array.from({ length: 10 }).map((_, i) => <div key={i} className="shimmer aspect-[2/3] rounded-lg bg-muted/50" />)}
    </div>
  );
}

export default async function MoviesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const f = parseFilters(await searchParams);
  return (
    <div className="px-4 pb-12 pt-24 sm:px-6 md:px-12 md:pt-28">
      <div className="mx-auto mb-8 max-w-5xl space-y-6">
        <h1 className="text-3xl font-bold md:text-4xl">{titleFor(f)}</h1>
        <Suspense fallback={null}>
          <MovieFilters />
        </Suspense>
      </div>
      <Suspense key={JSON.stringify(f)} fallback={<Skeleton />}>
        <Results f={f} />
      </Suspense>
    </div>
  );
}
