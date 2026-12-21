import "server-only";
import type { Movie, MovieDetails, MovieResponse } from "./types";
import { isAdultMovie } from "./adult-filter.mjs";

// The key stays on the server. VITE_TMDB_API_KEY is still read so the existing Vercel setting keeps working.
const API_KEY = process.env.TMDB_API_KEY || process.env.VITE_TMDB_API_KEY;
const BASE_URL = "https://api.themoviedb.org/3";

export async function tmdb<T>(path: string, params: Record<string, string | number | undefined> = {}, revalidate = 3600): Promise<T> {
  if (!API_KEY) throw new Error("TMDB_API_KEY is not set");
  const url = new URL(`${BASE_URL}${path}`);
  url.searchParams.set("api_key", API_KEY);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  const res = await fetch(url, { next: { revalidate } });
  if (!res.ok) throw new Error(`TMDB ${res.status} for ${path}`);
  return res.json() as Promise<T>;
}

export type ListKind = "trending" | "now_playing" | "upcoming" | "top_rated" | "popular";

export function getList(kind: ListKind, page = 1) {
  const path = kind === "trending" ? "/trending/movie/week" : `/movie/${kind}`;
  return tmdb<MovieResponse>(path, { page, include_adult: "false" }).then((r) => ({ ...r, results: r.results.filter((m) => !isAdultMovie(m)) }));
}

export function getMovie(id: string) {
  return tmdb<MovieDetails>(`/movie/${id}`, { append_to_response: "credits,videos,similar,recommendations" }, 86400);
}

export interface FilterParams {
  q?: string;
  genres: number[];
  year?: number;
  minRating?: number;
  language?: string;
  sort: string;
  page: number;
}

export async function getFilteredMovies(f: FilterParams): Promise<MovieResponse> {
  const page = Math.min(Math.max(f.page, 1), 500);
  if (f.q) {
    // Search cannot combine with every filter on TMDB's side, so the extras are applied to the page we get back.
    const data = await tmdb<MovieResponse>("/search/movie", { query: f.q, page, year: f.year, include_adult: "false" });
    let results = data.results;
    if (f.genres.length) results = results.filter((m) => f.genres.every((g) => m.genre_ids.includes(g)));
    if (f.minRating) results = results.filter((m) => m.vote_average >= f.minRating!);
    if (f.language) results = results.filter((m) => m.original_language === f.language);
    const by = f.sort;
    if (by === "vote_average.desc") results = [...results].sort((a, b) => b.vote_average - a.vote_average);
    if (by === "primary_release_date.desc") results = [...results].sort((a, b) => (b.release_date || "").localeCompare(a.release_date || ""));
    if (by === "primary_release_date.asc") results = [...results].sort((a, b) => (a.release_date || "9").localeCompare(b.release_date || "9"));
    return { ...data, results: results.filter((m) => !isAdultMovie(m)) };
  }
  const clean = (r: MovieResponse) => ({ ...r, results: r.results.filter((m) => !isAdultMovie(m)) });
  return tmdb<MovieResponse>("/discover/movie", {
    page,
    include_adult: "false",
    sort_by: f.sort,
    with_genres: f.genres.join(","),
    primary_release_year: f.year,
    "vote_average.gte": f.minRating,
    // Rating sorts are meaningless without enough votes, and unreleased films have no votes at all.
    "vote_count.gte": f.sort === "vote_average.desc" ? 300 : f.minRating ? 50 : undefined,
    with_original_language: f.language,
  }).then(clean);
}

export async function searchSuggestions(q: string): Promise<Movie[]> {
  const data = await tmdb<MovieResponse>("/search/movie", { query: q, include_adult: "false" }, 3600);
  return data.results.filter((m) => !isAdultMovie(m)).slice(0, 6);
}

// Finds one real movie for a title the assistant named. Wrong or invented titles simply come back null.
export async function findMovie(title: string, year?: number): Promise<Movie | null> {
  const clean = title.trim().slice(0, 120);
  if (!clean) return null;
  const tryFind = async (y?: number) => {
    const data = await tmdb<MovieResponse>("/search/movie", { query: clean, year: y, include_adult: "false" }, 86400);
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
    const exact = data.results.find((m) => norm(m.title) === norm(clean));
    return exact ?? (data.results[0] && norm(data.results[0].title).includes(norm(clean).slice(0, 8)) ? data.results[0] : null);
  };
  return (await tryFind(year)) ?? (year ? await tryFind(undefined) : null);
}

// A broad pool for vibe search: popular and top rated films plus the most popular of each main genre, so every kind of
// feeling has something to match. It is fetched once a day and compared on the visitor's device.
export async function getVibePool(): Promise<Movie[]> {
  const genres = [35, 10751, 10749, 16, 18, 53, 27, 878, 12, 9648, 14, 80]; // comedy, family, romance, animation, drama, thriller, horror, sci-fi, adventure, mystery, fantasy, crime
  const jobs = [
    ...[1, 2].map((page) => tmdb<MovieResponse>("/movie/popular", { page, include_adult: "false" }, 86400)),
    ...[1, 2].map((page) => tmdb<MovieResponse>("/movie/top_rated", { page, include_adult: "false" }, 86400)),
    ...genres.map((g) => tmdb<MovieResponse>("/discover/movie", { with_genres: g, sort_by: "popularity.desc", "vote_count.gte": 800, include_adult: "false" }, 86400)),
  ];
  const seen = new Set<number>();
  return (await Promise.all(jobs.map((j) => j.then((r) => r.results).catch(() => [] as Movie[]))))
    .flat()
    .filter((m) => m.poster_path && m.overview && m.overview.length > 40 && !isAdultMovie(m) && !seen.has(m.id) && (seen.add(m.id), true))
    .slice(0, 260);
}
