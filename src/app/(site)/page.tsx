import type { Metadata } from "next";
import Hero from "@/components/Hero";
import MovieRow from "@/components/MovieRow";
import JsonLd from "@/components/JsonLd";
import { getList } from "@/lib/tmdb";
import { absoluteUrl } from "@/lib/site";
import type { Movie, MovieResponse } from "@/lib/types";
import { movieHref } from "@/lib/slug";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: { absolute: "Filmtwine | Movie Suggestions, Trailers and Ratings" },
  alternates: { canonical: "/" },
};

const empty: MovieResponse = { page: 1, results: [], total_pages: 0, total_results: 0 };
const safe = (p: Promise<MovieResponse>) => p.catch(() => empty);

export default async function HomePage() {
  const [trending, nowPlaying, topRated, upcoming] = await Promise.all([
    safe(getList("trending")),
    safe(getList("now_playing")),
    safe(getList("top_rated")),
    safe(getList("upcoming")),
  ]);

  const heroPool = [...nowPlaying.results, ...trending.results].filter((m) => m.backdrop_path && m.vote_average >= 6.5);
  const hero: Movie | undefined = heroPool[0] ?? nowPlaying.results[0] ?? trending.results[0];
  const nothing = !hero;

  const carousel = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Trending movies this week",
    itemListElement: trending.results.slice(0, 10).map((m, i) => ({ "@type": "ListItem", position: i + 1, url: absoluteUrl(movieHref(m)) })),
  };

  if (nothing) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-4 pt-20 text-center">
        <div className="max-w-lg">
          <h1 className="mb-4 text-3xl font-bold">Movies are taking a break</h1>
          <p className="text-muted-foreground">We could not reach the movie database just now. Please refresh in a minute.</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <JsonLd data={carousel} />
      <Hero movie={hero} />
      <MovieRow id="trending" title="Trending This Week" subtitle="The most popular movies right now" movies={trending.results} />
      <MovieRow id="now-playing" title="Now Playing" subtitle="In theaters now" movies={nowPlaying.results} className="bg-muted/30" />
      <MovieRow id="top-rated" title="Top Rated" subtitle="Movies that stood the test of time" movies={topRated.results} />
      <MovieRow id="upcoming" title="Coming Soon" subtitle="Movies to look forward to" movies={upcoming.results} className="bg-muted/30" />
    </>
  );
}
