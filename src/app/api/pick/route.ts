import { NextResponse } from "next/server";
import { cleanChoices, pickFromChoices } from "@/lib/picker";
import { allow } from "@/lib/rate-limit";

// POST, because the list of movies to leave out (seen, hidden, already shown) can be long.
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allow(`p:${ip}`, 40, 60_000)) return NextResponse.json({ error: "Please wait a moment and try again." }, { status: 429 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "That request was not understood." }, { status: 400 });
  }
  const str = (v: unknown) => (typeof v === "string" ? v : Array.isArray(v) ? v.join(",") : undefined);
  const choices = cleanChoices({ mood: str(body.mood), who: str(body.who), era: str(body.era), length: str(body.length), rating: str(body.rating), lang: str(body.lang), genres: str(body.genres) });
  const exclude = (Array.isArray(body.exclude) ? body.exclude : []).filter((n): n is number => Number.isInteger(n)).slice(0, 4000);
  const page = Number.isInteger(body.page) ? Math.min(Math.max(body.page as number, 0), 120) : 0;

  try {
    // A deep page can be mostly films the person already saw, so keep going a few pages until there is something new.
    let result = await pickFromChoices(choices, exclude, page);
    let used = page;
    for (let extra = 1; result.picks.length < 4 && extra <= 3; extra++) {
      used = page + extra;
      result = await pickFromChoices(choices, exclude, used);
    }
    return NextResponse.json({ reply: result.reply, picks: result.picks, page: used }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not reach the movie database just now. Please try again." }, { status: 502 });
  }
}
