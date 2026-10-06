import { NextResponse } from "next/server";
import { checkAvailability, validateSearch } from "@/lib/booking";

// GET /api/availability?checkIn=YYYY-MM-DD&checkOut=YYYY-MM-DD&adults=2&children=0
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const search = {
    checkIn: searchParams.get("checkIn") ?? "",
    checkOut: searchParams.get("checkOut") ?? "",
    adults: Number(searchParams.get("adults") ?? 2),
    children: Number(searchParams.get("children") ?? 0),
  };

  const error = validateSearch(search);
  if (error) return NextResponse.json({ error }, { status: 400 });

  const results = await checkAvailability(search);
  return NextResponse.json({ results });
}
