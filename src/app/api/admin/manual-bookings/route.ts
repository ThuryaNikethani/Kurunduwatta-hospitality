import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/admin-auth";
import { BookingError } from "@/lib/booking";
import { createBlock, createManualBooking, type BlockInput, type ManualBookingInput } from "@/lib/reservations";
import { logActivity } from "@/lib/staff";

type Body = ({ type: "booking" } & ManualBookingInput) | ({ type: "block" } & BlockInput);

// POST /api/admin/manual-bookings - staff add a phone / WhatsApp / walk-in booking,
// or block dates (maintenance, private use). Both are refused if the room is taken.
export async function POST(request: Request) {
  const admin = await getAdmin();
  if (!admin) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  let body: Body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    if (body.type === "booking") {
      const saved = await createManualBooking(body);
      await logActivity(admin.name, "Added booking", saved.reference, body.source);
      return NextResponse.json(saved, { status: 201 });
    }
    if (body.type === "block") {
      const saved = await createBlock(body);
      await logActivity(admin.name, "Blocked dates", saved.reference, body.reason);
      return NextResponse.json(saved, { status: 201 });
    }
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  } catch (error) {
    if (error instanceof BookingError) return NextResponse.json({ error: error.message }, { status: 409 });
    console.error("Manual booking failed", error);
    return NextResponse.json({ error: "Couldn't save. Please try again." }, { status: 500 });
  }
}
