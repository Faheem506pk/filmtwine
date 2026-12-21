import { NextResponse } from "next/server";
import { cleanChoices, pickFromChoices } from "@/lib/picker";
import { allow } from "@/lib/rate-limit";

export async function GET(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allow(`p:${ip}`, 30, 60_000)) return NextResponse.json({ error: "Please wait a moment and try again." }, { status: 429 });
  const q = new URL(req.url).searchParams;
  const choices = cleanChoices(Object.fromEntries(q.entries()));
  const exclude = (q.get("exclude") ?? "").split(",").filter((i) => /^\d{1,9}$/.test(i)).map(Number).slice(0, 80);
  try {
    const result = await pickFromChoices(choices, exclude);
    return NextResponse.json({ reply: result.reply, picks: result.picks }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not reach the movie database just now. Please try again." }, { status: 502 });
  }
}
