import { NextResponse } from "next/server";
import { parseFilters } from "@/lib/movie-filters";
import { allow } from "@/lib/rate-limit";
import { getFilteredMovies } from "@/lib/tmdb";

// The next page of the movie list, for infinite scroll. Same checks as the page itself.
export async function GET(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allow(`b2:${ip}`, 90, 60_000)) return NextResponse.json({ error: "Please slow down a little." }, { status: 429 });
  const f = parseFilters(Object.fromEntries(new URL(req.url).searchParams.entries()));
  try {
    const data = await getFilteredMovies(f);
    return NextResponse.json({ results: data.results, page: data.page, totalPages: Math.min(data.total_pages, 500) }, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
  } catch {
    return NextResponse.json({ error: "Could not load more movies." }, { status: 502 });
  }
}
