import { NextResponse } from "next/server";
import { checkAvailability } from "@/lib/booking";

// GET /api/availability?checkIn=YYYY-MM-DD&checkOut=YYYY-MM-DD&guests=2
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const checkIn = searchParams.get("checkIn");
  const checkOut = searchParams.get("checkOut");
  const guests = Number(searchParams.get("guests") ?? 2);

  if (!checkIn || !checkOut) {
    return NextResponse.json({ error: "checkIn and checkOut are required" }, { status: 400 });
  }

  const results = await checkAvailability({ checkIn, checkOut, guests });
  return NextResponse.json({ results });
}
