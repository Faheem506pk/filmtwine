import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Calendar, Clock, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import JsonLd from "@/components/JsonLd";
import MovieRow from "@/components/MovieRow";
import Poster from "@/components/Poster";
import TrailerDialog from "@/components/TrailerDialog";
import WatchlistButton from "@/components/WatchlistButton";
import { formatCurrency, formatRuntime, isoDuration, truncate, yearOf } from "@/lib/format";
import { absoluteUrl, SITE_NAME } from "@/lib/site";
import { getMovie } from "@/lib/tmdb";
import { isAdultMovie } from "@/lib/adult-filter.mjs";
import { movieIdFrom, movieSlug } from "@/lib/slug";
import { toSummary, type MovieDetails } from "@/lib/types";

export const revalidate = 86400;

// No pages are built ahead of time. Each movie is generated on its first visit, then cached for a day.
export async function generateStaticParams() {
  return [];
}

type Params = { id: string };

async function load(id: string): Promise<MovieDetails | null> {
  // Only the digits are ever sent to TMDB, whatever words follow them in the address.
  const num = movieIdFrom(id);
  if (!num) return null;
  try {
    const movie = await getMovie(num);
    return isAdultMovie(movie) ? null : movie;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { id } = await params;
  const m = await load(id);
  if (!m) return { title: "Movie not found", robots: { index: false } };
  const year = yearOf(m.release_date);
  const title = `${m.title}${year ? ` (${year})` : ""}`;
  const description = truncate(m.overview || `Cast, trailer, rating and details for ${m.title}.`, 155);
  const image = m.backdrop_path ? `https://image.tmdb.org/t/p/w1280${m.backdrop_path}` : m.poster_path ? `https://image.tmdb.org/t/p/w780${m.poster_path}` : undefined;
  return {
    title,
    description,
    alternates: { canonical: `/movie/${movieSlug(m)}` },
    openGraph: { type: "video.movie", title: `${title} | ${SITE_NAME}`, description, url: absoluteUrl(`/movie/${movieSlug(m)}`), images: image ? [{ url: image, width: 1280, height: 720, alt: m.title }] : undefined },
    twitter: { card: "summary_large_image", title, description, images: image ? [image] : undefined },
  };
}

export default async function MoviePage({ params }: { params: Promise<Params> }) {
  const { id } = await params;
  const movie = await load(id);
  if (!movie) notFound();
  // An address without the title, or with an old title, goes to the one canonical address.
  if (id !== movieSlug(movie)) permanentRedirect(`/movie/${movieSlug(movie)}`);

  const videos = (movie.videos?.results ?? [])
    .filter((v) => v.site === "YouTube" && ["Trailer", "Teaser", "Clip"].includes(v.type))
    .sort((a, b) => Number(b.type === "Trailer") - Number(a.type === "Trailer") || Number(!!b.official) - Number(!!a.official));
  const trailer = videos.find((v) => v.type === "Trailer");
  const directors = movie.credits?.crew.filter((c) => c.job === "Director") ?? [];
  const cast = movie.credits?.cast.slice(0, 10) ?? [];
  const more = (movie.recommendations?.results?.length ? movie.recommendations.results : movie.similar?.results ?? []).filter((m) => m.poster_path).slice(0, 18);
  const year = yearOf(movie.release_date);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Movie",
        "@id": absoluteUrl(`/movie/${movieSlug(movie)}#movie`),
        url: absoluteUrl(`/movie/${movieSlug(movie)}`),
        name: movie.title,
        description: movie.overview || undefined,
        image: movie.poster_path ? `https://image.tmdb.org/t/p/w780${movie.poster_path}` : undefined,
        datePublished: movie.release_date || undefined,
        duration: movie.runtime > 0 ? isoDuration(movie.runtime) : undefined,
        genre: movie.genres.map((g) => g.name),
        director: directors.map((d) => ({ "@type": "Person", name: d.name })),
        actor: cast.map((c) => ({ "@type": "Person", name: c.name })),
        aggregateRating: movie.vote_count > 0 ? { "@type": "AggregateRating", ratingValue: Number(movie.vote_average.toFixed(1)), bestRating: 10, worstRating: 1, ratingCount: movie.vote_count } : undefined,
        trailer: trailer ? { "@type": "VideoObject", name: `${movie.title}: ${trailer.name}`, description: movie.overview || movie.title, thumbnailUrl: `https://img.youtube.com/vi/${trailer.key}/hqdefault.jpg`, uploadDate: trailer.published_at || movie.release_date || undefined, embedUrl: `https://www.youtube.com/embed/${trailer.key}` } : undefined,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: "Movies", item: absoluteUrl("/movies") },
          { "@type": "ListItem", position: 3, name: movie.title, item: absoluteUrl(`/movie/${movieSlug(movie)}`) },
        ],
      },
    ],
  };

  return (
    <>
      <JsonLd data={jsonLd} />
      <div className="relative h-[45svh] min-h-[280px] md:h-[65svh]">
        <div className="absolute inset-0 bg-muted/50">
          <Poster path={movie.backdrop_path} alt="" sizes="100vw" priority className="object-[50%_18%]" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-black/20" />
        </div>
        <nav aria-label="Breadcrumb" className="absolute left-0 top-16 z-10 px-4 sm:px-6 md:top-24 md:px-12">
          <Button asChild variant="ghost" size="sm" className="bg-background/80 text-foreground backdrop-blur hover:bg-background">
            <Link href="/movies">← Back to movies</Link>
          </Button>
        </nav>
      </div>

      <div className="relative z-10 -mt-24 px-4 sm:px-6 md:-mt-52 md:px-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,2.2fr)] md:gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,3fr)]">
          <div className="mx-auto hidden w-full max-w-sm md:block">
            <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-muted/50 shadow-lg">
              <Poster path={movie.poster_path} alt={`${movie.title} poster`} sizes="(min-width: 1024px) 25vw, 33vw" priority />
            </div>
          </div>

          <div className="animate-fade-in">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {movie.genres.map((g) => (
                <Link key={g.id} href={`/movies?genre=${g.id}`} className="inline-flex min-h-8 items-center rounded-full bg-muted/80 px-3 text-xs font-medium transition-colors hover:bg-muted">{g.name}</Link>
              ))}
            </div>

            <h1 className="mb-3 text-balance text-3xl font-bold md:text-4xl lg:text-5xl">{movie.title}</h1>
            {movie.tagline && <p className="mb-5 text-lg italic text-muted-foreground">&ldquo;{movie.tagline}&rdquo;</p>}

            <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-2">
              {movie.vote_count > 0 && (
                <div className="flex items-center">
                  <Star className="mr-1 h-5 w-5 fill-amber-400 text-amber-400" />
                  <span className="font-medium">{movie.vote_average.toFixed(1)}</span>
                  <span className="ml-1 text-muted-foreground">({movie.vote_count.toLocaleString()} votes)</span>
                </div>
              )}
              {movie.release_date && (
                <div className="flex items-center text-muted-foreground"><Calendar className="mr-1 h-4 w-4" /><time dateTime={movie.release_date}>{new Date(movie.release_date).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</time></div>
              )}
              {movie.runtime > 0 && <div className="flex items-center text-muted-foreground"><Clock className="mr-1 h-4 w-4" />{formatRuntime(movie.runtime)}</div>}
            </div>

            <div className="mb-8 flex flex-wrap gap-3">
              <TrailerDialog title={movie.title} videos={videos.slice(0, 6)} />
              <WatchlistButton movie={toSummary(movie)} kind="watchlist" variant="full" />
              <WatchlistButton movie={toSummary(movie)} kind="favorites" variant="full" />
              <WatchlistButton movie={toSummary(movie)} kind="watched" variant="full" />
              <WatchlistButton movie={toSummary(movie)} kind="hidden" variant="full" />
              {movie.homepage && <Button asChild variant="ghost" size="lg"><a href={movie.homepage} target="_blank" rel="noopener noreferrer">Official website</a></Button>}
            </div>

            <section className="mb-8" aria-labelledby="overview">
              <h2 id="overview" className="mb-3 text-xl font-bold">Overview</h2>
              <p className="max-w-3xl leading-relaxed text-muted-foreground">{movie.overview || "No overview available."}</p>
              {directors.length > 0 && <p className="mt-3 text-sm"><span className="text-muted-foreground">Directed by </span><span className="font-medium">{directors.map((d) => d.name).join(", ")}</span></p>}
            </section>

            <div className="grid grid-cols-1 gap-8 border-t py-6 lg:grid-cols-2">
              <section aria-labelledby="cast">
                <h2 id="cast" className="mb-4 text-xl font-bold">Cast</h2>
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  {cast.map((p) => (
                    <li key={p.id} className="flex items-center gap-3">
                      <div className="relative h-11 w-11 flex-shrink-0 overflow-hidden rounded-full bg-muted">
                        {p.profile_path ? <Poster path={p.profile_path} alt="" sizes="44px" /> : <span className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">{p.name.charAt(0)}</span>}
                      </div>
                      <div className="min-w-0"><div className="truncate font-medium">{p.name}</div><div className="truncate text-sm text-muted-foreground">{p.character}</div></div>
                    </li>
                  ))}
                </ul>
              </section>
              <section aria-labelledby="details">
                <h2 id="details" className="mb-4 text-xl font-bold">Details</h2>
                <dl className="space-y-3">
                  <div><dt className="text-sm text-muted-foreground">Status</dt><dd className="font-medium">{movie.status}</dd></div>
                  {movie.budget > 0 && <div><dt className="text-sm text-muted-foreground">Budget</dt><dd className="font-medium">{formatCurrency(movie.budget)}</dd></div>}
                  {movie.revenue > 0 && <div><dt className="text-sm text-muted-foreground">Revenue</dt><dd className="font-medium">{formatCurrency(movie.revenue)}</dd></div>}
                  {movie.production_companies.length > 0 && <div><dt className="text-sm text-muted-foreground">Production</dt><dd className="font-medium">{movie.production_companies.map((c) => c.name).join(", ")}</dd></div>}
                </dl>
              </section>
            </div>
          </div>
        </div>
      </div>

      <MovieRow id="similar" title="More like this" subtitle={`If you liked ${movie.title}`} movies={more} className="mt-6" />
    </>
  );
}
