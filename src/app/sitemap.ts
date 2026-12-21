import type { MetadataRoute } from "next";
import { getList, type ListKind } from "@/lib/tmdb";
import { GENRES } from "@/lib/genres";
import { absoluteUrl } from "@/lib/site";
import { movieHref } from "@/lib/slug";

export const revalidate = 86400;

// Built from live TMDB lists, so new releases appear without a deploy.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const fixed: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl("/movies"), lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: absoluteUrl("/ask"), changeFrequency: "monthly", priority: 0.6 },
    { url: absoluteUrl("/genie"), changeFrequency: "monthly", priority: 0.5 },
    { url: absoluteUrl("/about"), changeFrequency: "yearly", priority: 0.3 },
    { url: absoluteUrl("/contact"), changeFrequency: "yearly", priority: 0.3 },
    ...GENRES.map((g) => ({ url: absoluteUrl(`/movies?genre=${g.id}`), lastModified: now, changeFrequency: "daily" as const, priority: 0.7 })),
  ];

  const jobs: [ListKind, number][] = [["trending", 1], ["now_playing", 1], ["now_playing", 2], ["upcoming", 1], ["upcoming", 2], ["top_rated", 1], ["top_rated", 2], ["top_rated", 3], ["popular", 1], ["popular", 2], ["popular", 3]];
  const lists = await Promise.all(jobs.map(([kind, page]) => getList(kind, page).catch(() => null)));
  const seen = new Set<number>();
  const movies: MetadataRoute.Sitemap = [];
  for (const list of lists) {
    for (const m of list?.results ?? []) {
      if (seen.has(m.id)) continue;
      seen.add(m.id);
      movies.push({ url: absoluteUrl(movieHref(m)), lastModified: now, changeFrequency: "weekly", priority: 0.6 });
    }
  }
  return [...fixed, ...movies];
}
