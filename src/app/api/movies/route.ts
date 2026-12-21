import { NextResponse } from "next/server";
import { allow } from "@/lib/rate-limit";
import { tmdb } from "@/lib/tmdb";
import { toSummary, type Movie } from "@/lib/types";

// Fresh details for the movies a visitor saved. One call returns up to 40 movies, and the answer is cached for a day.
export async function GET(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allow(`b:${ip}`, 30, 60_000)) return NextResponse.json({ results: [] }, { status: 429 });

  const ids = [...new Set((new URL(req.url).searchParams.get("ids") ?? "").split(",").filter((i) => /^\d{1,9}$/.test(i)))].slice(0, 40);
  if (!ids.length) return NextResponse.json({ results: [] });

  const movies = await Promise.all(ids.map((id) => tmdb<Movie>(`/movie/${id}`, {}, 86400).catch(() => null)));
  return NextResponse.json(
    { results: movies.filter((m): m is Movie => !!m).map(toSummary) },
    { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } }
  );
}
