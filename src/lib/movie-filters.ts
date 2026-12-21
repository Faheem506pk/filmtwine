import { GENRES, LANGUAGES, SORTS } from "./genres";
import type { FilterParams } from "./tmdb";

export type SP = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

// Everything from the URL is checked here, so nothing odd ever reaches the TMDB request.
export function parseFilters(sp: SP): FilterParams {
  const genres = first(sp.genre).split(",").map(Number).filter((id) => GENRES.some((g) => g.id === id)).slice(0, 4);
  const year = Number(first(sp.year));
  const rating = Number(first(sp.rating));
  const lang = first(sp.lang);
  const sort = first(sp.sort);
  const page = Number(first(sp.page));
  return {
    q: first(sp.q).trim().slice(0, 80) || undefined,
    genres,
    year: Number.isInteger(year) && year >= 1900 && year <= new Date().getFullYear() + 2 ? year : undefined,
    minRating: [5, 6, 7, 8].includes(rating) ? rating : undefined,
    language: LANGUAGES.some((l) => l.code === lang) ? lang : undefined,
    sort: SORTS.some((s) => s.value === sort) ? sort : "popularity.desc",
    page: Number.isInteger(page) && page > 0 ? Math.min(page, 500) : 1,
  };
}

/** The filter part of the address, without the page, for the "load more" requests. */
export function filterQuery(f: FilterParams) {
  const u = new URLSearchParams();
  if (f.q) u.set("q", f.q);
  if (f.genres.length) u.set("genre", f.genres.join(","));
  if (f.year) u.set("year", String(f.year));
  if (f.minRating) u.set("rating", String(f.minRating));
  if (f.language) u.set("lang", f.language);
  if (f.sort !== "popularity.desc") u.set("sort", f.sort);
  return u.toString();
}
