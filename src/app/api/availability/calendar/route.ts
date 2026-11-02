import { NextResponse } from "next/server";
import { stayResources } from "@/lib/inventory";
import { unavailableNights } from "@/lib/reservations";
import { countNights } from "@/lib/pricing";
import { rateLimit } from "@/lib/rate-limit";

const isoDate = /^\d{4}-\d{2}-\d{2}$/;

// GET /api/availability/calendar?stay=villa-double-suite&from=2026-10-01&to=2026-12-01
// Nights (YYYY-MM-DD) in [from, to) when the stay is fully booked. Up to ~13 months at a time.
export async function GET(request: Request) {
  const limited = rateLimit(request, "calendar", 120, 60);
  if (limited) return limited;

  const { searchParams } = new URL(request.url);
  const stay = searchParams.get("stay") ?? "";
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";

  if (!stayResources[stay]) return NextResponse.json({ error: "Unknown stay." }, { status: 400 });
  if (!isoDate.test(from) || !isoDate.test(to) || countNights(from, to) < 1 || countNights(from, to) > 400) {
    return NextResponse.json({ error: "Please give a valid date range." }, { status: 400 });
  }

  try {
    const unavailable = await unavailableNights(stay, from, to);
    return NextResponse.json({ unavailable }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Calendar availability failed", error);
    return NextResponse.json({ error: "Couldn't load availability." }, { status: 503 });
  }
}
