import { NextResponse } from "next/server";
import { searchSuggestions } from "@/lib/tmdb";
import { toSummary } from "@/lib/types";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 80) ?? "";
  if (q.length < 2) return NextResponse.json({ results: [] });
  try {
    const movies = await searchSuggestions(q);
    return NextResponse.json(
      { results: movies.map(toSummary) },
      { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } }
    );
  } catch {
    return NextResponse.json({ results: [], error: "Search is unavailable right now." }, { status: 502 });
  }
}
