import { NextResponse } from "next/server";
import { allow } from "@/lib/rate-limit";
import { cleanIntent, suggest } from "@/lib/suggest";

const clip = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allow(`m:${ip}`, 20, 60_000) || !allow(`d:${ip}`, 400, 24 * 60 * 60_000)) {
    return NextResponse.json({ error: "You are asking a lot. Please wait a minute and try again." }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "That request was not understood." }, { status: 400 });
  }

  const message = clip(body.message, 500);
  if (message.length < 2) return NextResponse.json({ error: "Tell me what you feel like watching." }, { status: 400 });

  const taste = (Array.isArray(body.taste) ? body.taste : [])
    .slice(0, 3)
    .map((t: { id?: unknown; title?: unknown }) => ({ id: Number(t?.id), title: clip(t?.title, 80) }))
    .filter((t) => Number.isInteger(t.id) && t.id > 0 && t.title);
  const exclude = (Array.isArray(body.exclude) ? body.exclude : []).slice(0, 4000).filter((n): n is number => Number.isInteger(n));

  try {
    return NextResponse.json(await suggest(message, taste, exclude, cleanIntent(body.intent)), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Filmtwine could not reach the movie database just now. Please try again." }, { status: 502 });
  }
}
