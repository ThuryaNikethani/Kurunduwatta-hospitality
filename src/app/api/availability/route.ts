import { NextResponse } from "next/server";
import { validateSearch } from "@/lib/booking";
import { checkAvailability } from "@/lib/reservations";
import { rateLimit } from "@/lib/rate-limit";

// GET /api/availability?checkIn=YYYY-MM-DD&checkOut=YYYY-MM-DD&adults=2&children=0
export async function GET(request: Request) {
  const limited = rateLimit(request, "availability", 60, 60);
  if (limited) return limited;

  const { searchParams } = new URL(request.url);
  const search = {
    checkIn: searchParams.get("checkIn") ?? "",
    checkOut: searchParams.get("checkOut") ?? "",
    adults: Number(searchParams.get("adults") ?? 2),
    children: Number(searchParams.get("children") ?? 0),
  };

  const error = validateSearch(search);
  if (error) return NextResponse.json({ error }, { status: 400 });

  try {
    const results = await checkAvailability(search);
    return NextResponse.json({ results });
  } catch (error) {
    console.error("Availability check failed", error);
    return NextResponse.json({ error: "Couldn't check availability right now. Please try again or contact us." }, { status: 503 });
  }
}
