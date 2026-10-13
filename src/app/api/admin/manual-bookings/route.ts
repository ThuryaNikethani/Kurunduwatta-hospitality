import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { BookingError } from "@/lib/booking";
import { createBlock, createManualBooking, type BlockInput, type ManualBookingInput } from "@/lib/reservations";

type Body = ({ type: "booking" } & ManualBookingInput) | ({ type: "block" } & BlockInput);

// POST /api/admin/manual-bookings - staff add a phone / WhatsApp / walk-in booking,
// or block dates (maintenance, private use). Both are refused if the room is taken.
export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  let body: Body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    if (body.type === "booking") return NextResponse.json(await createManualBooking(body), { status: 201 });
    if (body.type === "block") return NextResponse.json(await createBlock(body), { status: 201 });
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  } catch (error) {
    if (error instanceof BookingError) return NextResponse.json({ error: error.message }, { status: 409 });
    console.error("Manual booking failed", error);
    return NextResponse.json({ error: "Couldn't save. Please try again." }, { status: 500 });
  }
}
