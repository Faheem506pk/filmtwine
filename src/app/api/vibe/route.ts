import { NextResponse } from "next/server";
import { allow } from "@/lib/rate-limit";
import { getVibePool } from "@/lib/tmdb";

// The pool of movies the vibe search compares against. No question is sent here: the matching happens in the browser.
export async function GET(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allow(`v:${ip}`, 20, 60_000)) return NextResponse.json({ results: [] }, { status: 429 });
  const results = await getVibePool();
  return NextResponse.json({ results }, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
}
