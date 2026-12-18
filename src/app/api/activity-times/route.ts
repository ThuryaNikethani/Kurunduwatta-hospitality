import { NextResponse } from "next/server";
import { availableTimes } from "@/lib/activity-times";
import { validDay } from "@/lib/activity-hours";
import { rateLimit } from "@/lib/rate-limit";

// GET /api/activity-times?slug=kayaking&day=2026-12-20&units=2&minutes=30
// The start times still free for an activity on a day (the booking form's time picker).
// minutes: the chosen price option's length, if it has its own.
export async function GET(request: Request) {
  const limited = rateLimit(request, "activity-times", 120, 600);
  if (limited) return limited;
  const url = new URL(request.url);
  const slug = url.searchParams.get("slug") ?? "";
  const day = url.searchParams.get("day") ?? "";
  if (!slug || !validDay(day)) return NextResponse.json({ error: "Please choose a day." }, { status: 400 });
  const result = await availableTimes(slug, day, Number(url.searchParams.get("units") ?? 1), 0, url.searchParams.get("minutes"));
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
